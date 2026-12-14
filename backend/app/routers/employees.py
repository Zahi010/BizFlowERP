from datetime import datetime, date
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc, func
from app.database import get_db
from app.models import Employee, Role, User, Task, ServiceApplication, Lead
from app.schemas import EmployeeCreate, EmployeeUpdate, TaskCreate
from app.auth import get_current_user, require_roles, require_staff_user, get_password_hash
from app.config import APP_BASE_URL
from app.services.email_service import send_event_email

router = APIRouter(prefix="/api/employees", tags=["Employee Management"], dependencies=[Depends(require_staff_user)])

@router.get("")
def get_employees(
    department: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Employee)
    if department and department != "All":
        query = query.filter(Employee.department == department)
    if status and status != "All":
        query = query.filter(Employee.status == status)

    # Pre-aggregate active applications and tasks in 2 single queries instead of 2 * N lazy queries
    app_counts = dict(
        db.query(ServiceApplication.assigned_to_id, func.count(ServiceApplication.id))
        .filter(ServiceApplication.status.notin_(["Completed", "Cancelled", "Rejected"]))
        .group_by(ServiceApplication.assigned_to_id).all()
    )
    task_counts = dict(
        db.query(Task.assigned_to_id, func.count(Task.id))
        .group_by(Task.assigned_to_id).all()
    )

    query = query.options(
        joinedload(Employee.user).joinedload(User.role)
    )
    employees = query.order_by(Employee.employee_code.asc()).all()
    results = []
    for emp in employees:
        results.append({
            "id": emp.id,
            "employee_code": emp.employee_code,
            "user_id": emp.user_id,
            "first_name": emp.first_name,
            "last_name": emp.last_name,
            "full_name": emp.full_name,
            "email": emp.email,
            "phone": emp.phone,
            "department": emp.department,
            "designation": emp.designation,
            "joining_date": emp.joining_date.isoformat() if emp.joining_date else None,
            "status": emp.status,
            "role": emp.user.role.name if emp.user and emp.user.role else "Consultant",
            "active_applications_count": app_counts.get(emp.id, 0),
            "assigned_tasks_count": task_counts.get(emp.id, 0)
        })
    return results

@router.get("/roles")
def get_roles(db: Session = Depends(get_db)):
    roles = db.query(Role).all()
    return [{"id": r.id, "name": r.name, "description": r.description} for r in roles]

@router.post("")
def create_employee(emp_in: EmployeeCreate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))):
    existing = db.query(Employee).filter(Employee.email == emp_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Employee with this email already exists")

    user_id = emp_in.user_id
    if not user_id:
        existing_user = db.query(User).filter(User.email == emp_in.email).first()
        if existing_user:
            raise HTTPException(status_code=400, detail="User account with this email already exists")

        role_id = emp_in.role_id
        if not role_id:
            default_role = db.query(Role).filter(Role.name == "Consultant").first()
            role_id = default_role.id if default_role else None

        new_user = User(
            email=emp_in.email,
            hashed_password=get_password_hash(emp_in.password or "admin123"),
            full_name=f"{emp_in.first_name} {emp_in.last_name}".strip(),
            phone=emp_in.phone,
            role_id=role_id,
            is_active=True
        )
        db.add(new_user)
        db.flush()
        user_id = new_user.id

    count = db.query(Employee).count() + 1
    code = f"EMP-{count:03d}"

    emp = Employee(
        employee_code=code,
        user_id=user_id,
        first_name=emp_in.first_name,
        last_name=emp_in.last_name,
        email=emp_in.email,
        phone=emp_in.phone,
        department=emp_in.department,
        designation=emp_in.designation,
        joining_date=emp_in.joining_date or date.today(),
        status=emp_in.status
    )
    db.add(emp)
    db.commit()
    db.refresh(emp)
    if emp.email:
        send_event_email(
            db=db,
            event_type="staff_created",
            recipient_email=emp.email,
            subject="Welcome to BizFlow ERP - Your Staff Account is Ready",
            headline="Welcome to BizFlow ERP",
            body_html=(
                f"<p>Hello {emp.full_name},</p>"
                f"<p>Your staff account has been created in BizFlow ERP.</p>"
                f"<ul><li><strong>Email:</strong> {emp.email}</li>"
                f"<li><strong>Department:</strong> {emp.department or 'General'}</li>"
                f"<li><strong>Designation:</strong> {emp.designation or 'Staff'}</li></ul>"
            ),
            cta_text="Sign In to BizFlow ERP",
            cta_url=f"{APP_BASE_URL}/",
            idempotency_key=f"staff_created:{emp.id}",
        )
    return emp

@router.post("/{emp_id}/toggle-freeze")
def toggle_freeze_employee(emp_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))):
    emp = db.query(Employee).filter(Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    if emp.user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot freeze your own account")

    is_currently_frozen = (emp.status == "Frozen" or (emp.user and not emp.user.is_active))
    new_active = is_currently_frozen
    emp.status = "Active" if new_active else "Frozen"
    if emp.user:
        emp.user.is_active = new_active
    emp.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(emp)
    return {"message": f"Staff member {'activated' if new_active else 'frozen'}", "status": emp.status}

@router.delete("/{emp_id}")
def delete_employee(emp_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))):
    emp = db.query(Employee).filter(Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    if emp.user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own account")

    # Detach foreign key references before deleting
    db.query(Lead).filter(Lead.assigned_to_id == emp.id).update({"assigned_to_id": None})
    db.query(ServiceApplication).filter(ServiceApplication.assigned_to_id == emp.id).update({"assigned_to_id": None})
    db.query(Task).filter(Task.assigned_to_id == emp.id).update({"assigned_to_id": None})

    linked_user = emp.user
    db.delete(emp)
    db.flush()
    if linked_user:
        db.delete(linked_user)
    db.commit()
    return {"message": "Staff member deleted successfully"}

@router.put("/{emp_id}")
def update_employee(emp_id: int, emp_in: EmployeeUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))):
    emp = db.query(Employee).filter(Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    update_data = emp_in.dict(exclude_unset=True)
    for field, val in update_data.items():
        setattr(emp, field, val)
    emp.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(emp)
    return emp

@router.post("/{emp_id}/toggle-freeze")
def toggle_freeze_employee(emp_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))):
    emp = db.query(Employee).filter(Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    if emp.user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot freeze your own account")

    is_currently_frozen = (emp.status == "Frozen" or (emp.user and not emp.user.is_active))
    new_active = is_currently_frozen
    emp.status = "Active" if new_active else "Frozen"
    if emp.user:
        emp.user.is_active = new_active
    emp.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(emp)
    return {"message": f"Staff member {'activated' if new_active else 'frozen'}", "status": emp.status}

@router.delete("/{emp_id}")
def delete_employee(emp_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))):
    emp = db.query(Employee).filter(Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    if emp.user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own account")

    # Detach foreign key references before deleting
    db.query(Lead).filter(Lead.assigned_to_id == emp.id).update({"assigned_to_id": None})
    db.query(ServiceApplication).filter(ServiceApplication.assigned_to_id == emp.id).update({"assigned_to_id": None})
    db.query(Task).filter(Task.assigned_to_id == emp.id).update({"assigned_to_id": None})

    linked_user = emp.user
    db.delete(emp)
    db.flush()
    if linked_user:
        db.delete(linked_user)
    db.commit()
    return {"message": "Staff member deleted successfully"}

# ----------------- TASKS -----------------
@router.get("/tasks")
def get_tasks(
    status: Optional[str] = None,
    assigned_to_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Task)
    if status and status != "All":
        query = query.filter(Task.status == status)
    if assigned_to_id:
        query = query.filter(Task.assigned_to_id == assigned_to_id)

    tasks = query.order_by(Task.due_date.asc()).all()
    results = []
    for t in tasks:
        results.append({
            "id": t.id,
            "title": t.title,
            "description": t.description,
            "priority": t.priority,
            "status": t.status,
            "due_date": t.due_date.isoformat() if t.due_date else None,
            "assigned_to_id": t.assigned_to_id,
            "assigned_to_name": t.assigned_to.full_name if t.assigned_to else "Unassigned",
            "related_application_id": t.related_application_id,
            "created_at": t.created_at.isoformat()
        })
    return results

@router.post("/tasks")
def create_task(task_in: TaskCreate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Manager", "Consultant"]))):
    task = Task(**task_in.dict())
    db.add(task)
    db.commit()
    db.refresh(task)
    return task

@router.put("/tasks/{task_id}/toggle-status")
def toggle_task_status(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if task.status == "Completed":
        task.status = "Pending"
    else:
        task.status = "Completed"
    
    task.updated_at = datetime.utcnow()
    db.commit()
    return {"message": "Task status updated", "status": task.status}
