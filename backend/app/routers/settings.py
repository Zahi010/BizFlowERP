from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import CompanySetting, User
from app.schemas import CompanySettingUpdate, CompanySettingResponse
from app.auth import get_current_user, require_roles, require_staff_user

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
