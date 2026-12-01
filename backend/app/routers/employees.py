from datetime import datetime, date
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc, func
from app.database import get_db
from app.models import Employee, Role, User, Task, ServiceApplication
from app.schemas import EmployeeCreate, EmployeeUpdate, TaskCreate
from app.auth import get_current_user, require_roles, require_staff_user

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
            "role": emp.user.role.name if emp.user and emp.user.role else "Employee",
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

    count = db.query(Employee).count() + 1
    code = f"EMP-{count:03d}"

    emp = Employee(
        employee_code=code,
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
    return emp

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
def create_task(task_in: TaskCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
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
