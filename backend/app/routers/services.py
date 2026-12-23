from datetime import datetime, date
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, desc, func
from app.database import get_db
from app.models import (
    ServiceCategory, ServiceApplication, ApplicationStatusHistory,
    Customer, Employee, Document, Notification, User, Role
)
from app.schemas import (
    ServiceCategoryCreate, ServiceCategoryResponse,
    ServiceApplicationCreate, ServiceApplicationUpdate, ServiceApplicationResponse
)
from app.auth import get_current_user, require_roles, require_staff_user
from app.config import APP_BASE_URL
from app.services.email_service import send_event_email

router = APIRouter(prefix="/api/services", tags=["Service Management"])

# ----------------- SERVICE CATEGORIES -----------------
@router.get("/categories")
def get_categories(db: Session = Depends(get_db)):
    app_counts = dict(
        db.query(ServiceApplication.service_category_id, func.count(ServiceApplication.id))
        .group_by(ServiceApplication.service_category_id).all()
    )
    cats = db.query(ServiceCategory).order_by(ServiceCategory.id.asc()).all()
    results = []
    for c in cats:
        results.append({
            "id": c.id,
            "name": c.name,
            "code": c.code,
            "description": c.description,
            "base_fee": c.base_fee,
            "default_turnaround_days": c.default_turnaround_days,
            "is_active": c.is_active,
            "applications_count": app_counts.get(c.id, 0)
        })
    return results

@router.post("/categories")
def create_category(cat_in: ServiceCategoryCreate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))):
    existing = db.query(ServiceCategory).filter(ServiceCategory.name == cat_in.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Service category already exists")
    cat = ServiceCategory(**cat_in.dict())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat

@router.put("/categories/{cat_id}")
def update_category(cat_id: int, cat_in: ServiceCategoryCreate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))):
    cat = db.query(ServiceCategory).filter(ServiceCategory.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Service category not found")
    for k, v in cat_in.dict().items():
        setattr(cat, k, v)
    cat.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(cat)
    return cat

# ----------------- SERVICE APPLICATIONS -----------------
@router.get("/applications")
def get_applications(
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    status_filter: Optional[str] = None,  # "all", "pending", "completed", or specific status
    priority: Optional[str] = None,
    assigned_to_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff_user)
):
    query = db.query(ServiceApplication).options(
        joinedload(ServiceApplication.customer),
        joinedload(ServiceApplication.category),
        joinedload(ServiceApplication.assigned_to)
    )
    if current_user.role and current_user.role.name == "Consultant":
        emp_id = current_user.employee.id if current_user.employee else -1
        query = query.filter(ServiceApplication.assigned_to_id == emp_id)

    if search:
        search_pattern = f"%{search}%"
        query = query.join(Customer).filter(
            or_(
                ServiceApplication.application_number.ilike(search_pattern),
                ServiceApplication.service_name.ilike(search_pattern),
                Customer.company_name.ilike(search_pattern),
                Customer.contact_person.ilike(search_pattern)
            )
        )
    if category_id:
        query = query.filter(ServiceApplication.service_category_id == category_id)
    if priority and priority != "All":
        query = query.filter(ServiceApplication.priority == priority)
    if assigned_to_id:
        query = query.filter(ServiceApplication.assigned_to_id == assigned_to_id)

    # Status tab handling
    if status_filter == "pending":
        query = query.filter(ServiceApplication.status.notin_(["Completed", "Cancelled", "Rejected"]))
    elif status_filter == "completed":
        query = query.filter(ServiceApplication.status == "Completed")
    elif status_filter and status_filter != "all" and status_filter != "All":
        query = query.filter(ServiceApplication.status == status_filter)

    # Bulk query document counts in 1 single query instead of N lazy queries
    doc_counts = dict(
        db.query(Document.application_id, func.count(Document.id))
        .filter(Document.application_id != None)
        .group_by(Document.application_id).all()
    )

    applications = query.order_by(desc(ServiceApplication.created_at)).all()
    results = []
    for a in applications:
        results.append({
            "id": a.id,
            "application_number": a.application_number,
            "customer_id": a.customer_id,
            "customer_name": a.customer.contact_person if a.customer else "-",
            "customer_company": a.customer.company_name if a.customer else "-",
            "service_category_id": a.service_category_id,
            "category_name": a.category.name if a.category else "-",
            "service_name": a.service_name,
            "description": a.description,
            "assigned_to_id": a.assigned_to_id,
            "assigned_to_name": a.assigned_to.full_name if a.assigned_to else "Unassigned",
            "submission_date": a.submission_date.isoformat() if a.submission_date else None,
            "expected_completion_date": a.expected_completion_date.isoformat() if a.expected_completion_date else None,
            "actual_completion_date": a.actual_completion_date.isoformat() if a.actual_completion_date else None,
            "priority": a.priority,
            "status": a.status,
            "government_fees": a.government_fees,
            "professional_fees": a.professional_fees,
            "notes": a.notes,
            "documents_count": doc_counts.get(a.id, 0),
            "created_at": a.created_at.isoformat()
        })
    return results

@router.get("/applications/{app_id}")
def get_application_details(app_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    a = db.query(ServiceApplication).filter(ServiceApplication.id == app_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Service Application not found")

    history = [
        {
            "id": h.id,
            "from_status": h.from_status,
            "to_status": h.to_status,
            "changed_by_name": h.changed_by_name,
            "comments": h.comments,
            "created_at": h.created_at.isoformat()
        } for h in a.status_history
    ]

    documents = [
        {
            "id": d.id,
            "document_code": d.document_code,
            "title": d.title,
            "category": d.category,
            "file_name": d.file_name,
            "file_size": d.file_size,
            "verification_status": d.verification_status,
            "expiry_date": d.expiry_date.isoformat() if d.expiry_date else None,
            "created_at": d.created_at.isoformat()
        } for d in a.documents
    ]

    invoices = [
        {
            "id": inv.id,
            "invoice_number": inv.invoice_number,
            "grand_total": inv.grand_total,
            "status": inv.status,
            "balance_due": inv.balance_due
        } for inv in a.invoices
    ]

    return {
        "id": a.id,
        "application_number": a.application_number,
        "customer": {
            "id": a.customer.id,
            "company_name": a.customer.company_name,
            "contact_person": a.customer.contact_person,
            "email": a.customer.email,
            "phone": a.customer.phone
        } if a.customer else None,
        "service_category": {
            "id": a.category.id,
            "name": a.category.name,
            "code": a.category.code
        } if a.category else None,
        "service_name": a.service_name,
        "description": a.description,
        "assigned_to": {
            "id": a.assigned_to.id,
            "name": a.assigned_to.full_name,
            "designation": a.assigned_to.designation
        } if a.assigned_to else None,
        "submission_date": a.submission_date.isoformat() if a.submission_date else None,
        "expected_completion_date": a.expected_completion_date.isoformat() if a.expected_completion_date else None,
        "actual_completion_date": a.actual_completion_date.isoformat() if a.actual_completion_date else None,
        "priority": a.priority,
        "status": a.status,
        "government_fees": a.government_fees,
        "professional_fees": a.professional_fees,
        "notes": a.notes,
        "status_history": history,
        "documents": documents,
        "invoices": invoices,
        "created_at": a.created_at.isoformat()
    }

@router.post("/applications")
def create_application(app_in: ServiceApplicationCreate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Manager", "Consultant"]))):
    year = date.today().year
    
    # Safely determine the next sequential application number
    last_app = db.query(ServiceApplication).filter(
        ServiceApplication.application_number.like(f"APP-{year}-%")
    ).order_by(desc(ServiceApplication.id)).first()

    next_num = 1
    if last_app and last_app.application_number:
        try:
            parts = last_app.application_number.split("-")
            next_num = int(parts[-1]) + 1
        except Exception:
            next_num = db.query(ServiceApplication).count() + 1
    else:
        next_num = db.query(ServiceApplication).count() + 1

    app_number = f"APP-{year}-{next_num:04d}"
    while db.query(ServiceApplication).filter(ServiceApplication.application_number == app_number).first():
        next_num += 1
        app_number = f"APP-{year}-{next_num:04d}"

    assigned_to_id = app_in.assigned_to_id
    if current_user.role and current_user.role.name == "Consultant":
        assigned_to_id = current_user.employee.id if current_user.employee else None

    app_obj = ServiceApplication(
        application_number=app_number,
        customer_id=app_in.customer_id,
        service_category_id=app_in.service_category_id,
        service_name=app_in.service_name,
        description=app_in.description,
        assigned_to_id=assigned_to_id,
        submission_date=app_in.submission_date or date.today(),
        expected_completion_date=app_in.expected_completion_date,
        priority=app_in.priority,
        status=app_in.status,
        government_fees=app_in.government_fees,
        professional_fees=app_in.professional_fees,
        notes=app_in.notes
    )
    db.add(app_obj)
    db.flush()

    # Initial Status History entry
    history = ApplicationStatusHistory(
        application_id=app_obj.id,
        from_status=None,
        to_status=app_obj.status,
        changed_by_name=current_user.full_name,
        comments="Application created and initiated."
    )
    db.add(history)

    # Notify assigned employee
    if app_obj.assigned_to and app_obj.assigned_to.user_id:
        notif = Notification(
            user_id=app_obj.assigned_to.user_id,
            title="Service Application Assigned",
            message=f"You have been assigned application {app_obj.application_number} for {app_obj.service_name}.",
            type="Application",
            link_url=f"/services/applications/{app_obj.id}"
        )
        db.add(notif)

    db.commit()
    db.refresh(app_obj)

    # Email: New service application -> Administrator
    admins = db.query(User).join(Role).filter(Role.name.in_(["Super Admin", "Administrator"]), User.is_active == True).all()
    for admin in admins:
        if admin.email:
            send_event_email(
                db=db,
                event_type="new_application",
                recipient_email=admin.email,
                subject=f"New Service Application: {app_obj.application_number}",
                headline="New Service Application Created",
                body_html=(
                    f"<p>Hello {admin.full_name},</p>"
                    f"<p>A new service application has been created:</p>"
                    f"<ul><li><strong>Application #:</strong> {app_obj.application_number}</li>"
                    f"<li><strong>Service:</strong> {app_obj.service_name}</li>"
                    f"<li><strong>Status:</strong> {app_obj.status}</li></ul>"
                ),
                cta_text="View Application",
                cta_url=f"{APP_BASE_URL}/",
                idempotency_key=f"new_application:{app_obj.id}:{admin.id}",
            )

    # Email: Case assigned -> Consultant
    if app_obj.assigned_to and app_obj.assigned_to.email:
        send_event_email(
            db=db,
            event_type="case_assigned",
            recipient_email=app_obj.assigned_to.email,
            subject=f"Case Assigned: {app_obj.application_number}",
            headline="Service Application Assigned to You",
            body_html=(
                f"<p>Hello {app_obj.assigned_to.full_name},</p>"
                f"<p>You have been assigned a new service application:</p>"
                f"<ul><li><strong>Application #:</strong> {app_obj.application_number}</li>"
                f"<li><strong>Service:</strong> {app_obj.service_name}</li></ul>"
            ),
            cta_text="Open Case in BizFlow",
            cta_url=f"{APP_BASE_URL}/",
            idempotency_key=f"case_assigned:{app_obj.id}:{app_obj.assigned_to_id}",
        )

    return app_obj

@router.put("/applications/{app_id}")
def update_application(app_id: int, app_in: ServiceApplicationUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Manager", "Consultant"]))):
    app_obj = db.query(ServiceApplication).filter(ServiceApplication.id == app_id).first()
    if not app_obj:
        raise HTTPException(status_code=404, detail="Service application not found")

    old_status = app_obj.status
    old_assigned_to_id = app_obj.assigned_to_id
    update_data = app_in.dict(exclude_unset=True)
    status_comment = update_data.pop("status_comment", None)

    for field, val in update_data.items():
        setattr(app_obj, field, val)

    # If status changed, log to history and notify
    if "status" in update_data and update_data["status"] != old_status:
        new_status = update_data["status"]
        if new_status == "Completed":
            app_obj.actual_completion_date = date.today()

        history = ApplicationStatusHistory(
            application_id=app_obj.id,
            from_status=old_status,
            to_status=new_status,
            changed_by_name=current_user.full_name,
            comments=status_comment or f"Status changed from {old_status} to {new_status}."
        )
        db.add(history)

        # Notify assigned employee
        if app_obj.assigned_to and app_obj.assigned_to.user_id:
            notif = Notification(
                user_id=app_obj.assigned_to.user_id,
                title=f"Application Status Updated: {new_status}",
                message=f"Application {app_obj.application_number} updated to {new_status}. {status_comment or ''}",
                type="Application",
                link_url=f"/services/applications/{app_obj.id}"
            )
            db.add(notif)

    app_obj.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(app_obj)

    if app_obj.status != old_status and app_obj.customer and app_obj.customer.email:
        send_event_email(
            db=db,
            event_type="application_status",
            recipient_email=app_obj.customer.email,
            subject=f"Application {app_obj.application_number} Status: {app_obj.status}",
            headline="Service Application Status Updated",
            body_html=(
                f"<p>Hello {app_obj.customer.contact_person},</p>"
                f"<p>Your service application <strong>{app_obj.application_number}</strong> ({app_obj.service_name}) "
                f"has been updated from <strong>{old_status}</strong> to <strong>{app_obj.status}</strong>.</p>"
            ),
            cta_text="View in Client Portal",
            cta_url=f"{APP_BASE_URL}/",
            idempotency_key=f"app_status:{app_obj.id}:{app_obj.status}",
        )

    if app_obj.assigned_to_id and app_obj.assigned_to_id != old_assigned_to_id and app_obj.assigned_to and app_obj.assigned_to.email:
        send_event_email(
            db=db,
            event_type="case_assigned",
            recipient_email=app_obj.assigned_to.email,
            subject=f"Case Assigned: {app_obj.application_number}",
            headline="Service Application Assigned to You",
            body_html=(
                f"<p>Hello {app_obj.assigned_to.full_name},</p>"
                f"<p>Service application <strong>{app_obj.application_number}</strong> ({app_obj.service_name}) has been assigned to you.</p>"
            ),
            cta_text="Open Case in BizFlow",
            cta_url=f"{APP_BASE_URL}/",
            idempotency_key=f"case_assigned:{app_obj.id}:{app_obj.assigned_to_id}",
        )

    return app_obj

@router.delete("/applications/{app_id}")
def delete_application(app_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))):
    app_obj = db.query(ServiceApplication).filter(ServiceApplication.id == app_id).first()
    if not app_obj:
        raise HTTPException(status_code=404, detail="Service application not found")
    db.delete(app_obj)
    db.commit()
    return {"message": "Service application deleted successfully"}
