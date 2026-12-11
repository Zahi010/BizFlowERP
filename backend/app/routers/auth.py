from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, Role
from app.schemas import LoginRequest, Token, UserResponse
from app.auth import verify_password, create_access_token, get_current_user
from app.config import ENABLE_DEMO_SWITCHING

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/login", response_model=Token)
def login(credentials: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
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
    access_token = create_access_token(data={"sub": str(user.id), "email": user.email, "role": user.role.name if user.role else "Consultant"})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }
