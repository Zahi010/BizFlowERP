import secrets
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, Role, PasswordResetToken
from app.schemas import LoginRequest, Token, UserResponse
from app.auth import verify_password, create_access_token, get_current_user, get_password_hash
from app.config import ENABLE_DEMO_SWITCHING
from app.services.email_service import send_event_email

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/login", response_model=Token)
def login(credentials: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == credentials.email).first()
    if user and user.is_locked:
        raise HTTPException(
            status_code=423,
            detail="Account locked after 3 failed login attempts. Please reset your password using Forgot Password.",
        )
    if not user or not verify_password(credentials.password, user.hashed_password):
        if user:
            user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
            if user.failed_login_attempts >= 3:
                user.is_locked = True
                db.commit()
                raise HTTPException(
                    status_code=423,
                    detail="Account locked after 3 failed login attempts. Please reset your password using Forgot Password.",
                )
            db.commit()
            remaining = 3 - user.failed_login_attempts
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Incorrect credentials. {remaining} more failed attempt(s) will lock your account.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        if user.role and user.role.name == "Client":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your access to the customer portal has been revoked. Please contact admin for more details.",
            )
        raise HTTPException(status_code=400, detail="User account is inactive")
    
    if user.failed_login_attempts:
        user.failed_login_attempts = 0
        db.commit()
    access_token = create_access_token(data={"sub": str(user.id), "email": user.email, "role": user.role.name if user.role else "Consultant"})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.get("/demo-users")
def get_demo_users(db: Session = Depends(get_db)):
    """Returns demo users for instant 1-click role testing in development environments only"""
    if not ENABLE_DEMO_SWITCHING:
        return []
    users = db.query(User).all()
    demo_list = []
    for u in users:
        demo_list.append({
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role.name if u.role else "Consultant",
            "department": u.employee.department if u.employee else (u.customer.company_name if u.customer else "General Management")
        })
    return demo_list

@router.post("/switch-demo/{user_id}", response_model=Token)
def switch_demo_user(user_id: int, db: Session = Depends(get_db)):
    if not ENABLE_DEMO_SWITCHING:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo user switching is disabled in production environments for security."
        )
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Demo user not found")
    if user.failed_login_attempts:
        user.failed_login_attempts = 0
        db.commit()
    access_token = create_access_token(data={"sub": str(user.id), "email": user.email, "role": user.role.name if user.role else "Consultant"})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


@router.post("/forgot-password")
def forgot_password(payload: dict, db: Session = Depends(get_db)):
    email = (payload.get("email") or "").strip().lower()
    if not email or "@" not in email:
        raise HTTPException(status_code=400, detail="Valid email is required.")

    user = db.query(User).filter(User.email.ilike(email), User.is_active == True).first()
    if user:
        code = f"{secrets.randbelow(1000000):06d}"
        token = PasswordResetToken(
            user_id=user.id,
            code_hash=get_password_hash(code),
            expires_at=datetime.utcnow() + timedelta(minutes=5),
            used=False,
        )
        db.add(token)
        db.commit()
        send_event_email(
            db=db,
            event_type="password_reset",
            recipient_email=user.email,
            subject="BizFlow ERP - Password Reset Code (Valid for 5 Minutes)",
            headline="Password Reset Verification Code",
            body_html=(
                f"<p>Hello {user.full_name},</p>"
                f"<p>Use this 6-digit code to reset your BizFlow ERP password. "
                f"It expires in <strong>5 minutes</strong>:</p>"
                f"<div style='font-size:28px;font-weight:800;letter-spacing:6px;color:#1d4ed8;margin:16px 0;'>{code}</div>"
                f"<p>If you did not request this, you can safely ignore this email.</p>"
            ),
        )

    return {"message": "If an active account exists for this email, a 6-digit reset code has been sent."}


@router.post("/reset-password")
def reset_password(payload: dict, db: Session = Depends(get_db)):
    email = (payload.get("email") or "").strip().lower()
    code = (payload.get("code") or "").strip()
    new_password = (payload.get("new_password") or "").strip()

    if not email or not code or not new_password:
        raise HTTPException(status_code=400, detail="Email, reset code, and new password are required.")
    if len(new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")

    user = db.query(User).filter(User.email.ilike(email), User.is_active == True).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired reset code.")

    token = (
        db.query(PasswordResetToken)
        .filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used == False,
            PasswordResetToken.expires_at >= datetime.utcnow(),
        )
        .order_by(desc(PasswordResetToken.id))
        .first()
    )
    if not token or not verify_password(code, token.code_hash):
        raise HTTPException(status_code=400, detail="Invalid or expired reset code.")

    user.hashed_password = get_password_hash(new_password)
    user.is_locked = False
    user.failed_login_attempts = 0
    token.used = True
    db.commit()
    send_event_email(
        db=db,
        event_type="password_reset",
        recipient_email=user.email,
        subject="Your BizFlow ERP Password Was Reset",
        headline="Password Reset Successful",
        body_html=(
            f"<p>Hello {user.full_name},</p>"
            f"<p>Your BizFlow ERP password has been reset successfully. "
            f"If you did not make this change, please contact your administrator immediately.</p>"
        ),
    )
    return {"message": "Password reset successfully. You can now sign in."}
