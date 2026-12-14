from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import CompanySetting, User, EmailPreference, EmailLog
from app.schemas import CompanySettingUpdate, CompanySettingResponse
from app.auth import get_current_user, require_roles, require_staff_user
from app.services.email_service import ensure_email_preferences, send_event_email
from sqlalchemy import desc

router = APIRouter(prefix="/api/settings", tags=["Settings"], dependencies=[Depends(require_staff_user)])

@router.get("/company")
def get_company_setting(db: Session = Depends(get_db)):
    setting = db.query(CompanySetting).first()
    if not setting:
        setting = CompanySetting()
        db.add(setting)
        db.commit()
        db.refresh(setting)
    return setting

@router.put("/company")
def update_company_setting(
    setting_in: CompanySettingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))
):
    setting = db.query(CompanySetting).first()
    if not setting:
        setting = CompanySetting()
        db.add(setting)
    
    update_data = setting_in.dict(exclude_unset=True)
    for k, v in update_data.items():
        setattr(setting, k, v)
    setting.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(setting)
    return setting


@router.get("/email-preferences")
def get_email_preferences(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))
):
    return ensure_email_preferences(db)


@router.put("/email-preferences")
def update_email_preferences(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))
):
    prefs = ensure_email_preferences(db)
    updates = payload.get("preferences") or {}
    for p in prefs:
        if p.event_type in updates:
            p.is_enabled = bool(updates[p.event_type])
            p.updated_at = datetime.utcnow()
    db.commit()
    return ensure_email_preferences(db)


@router.get("/email-logs")
def get_email_logs(
    limit: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))
):
    return db.query(EmailLog).order_by(desc(EmailLog.created_at)).limit(min(limit, 100)).all()


@router.post("/test-email")
def send_test_email(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))
):
    to_email = (payload.get("to_email") or "").strip()
    if not to_email or "@" not in to_email:
        raise HTTPException(status_code=400, detail="Valid recipient email is required.")

    log = send_event_email(
        db=db,
        event_type="test_email",
        recipient_email=to_email,
        subject="BizFlow ERP - SMTP Test Email",
        headline="SMTP Configuration Verified",
        body_html=(
            f"<p>Hello,</p>"
            f"<p>This is a test email sent from <strong>BizFlow ERP</strong> by {current_user.full_name} "
            f"to verify Gmail SMTP connectivity.</p>"
        ),
    )
    if not log:
        raise HTTPException(status_code=500, detail="Email sending is disabled or failed to initialize.")
    if log.status != "sent":
        raise HTTPException(status_code=500, detail=log.error_message or "Failed to send test email.")
    return {"message": f"Test email sent successfully to {to_email}", "log_id": log.id}
