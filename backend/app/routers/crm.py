from datetime import datetime, date
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, desc, func
from app.database import get_db
from app.models import Customer, Lead, FollowUp, Employee, ServiceApplication, Invoice, Payment, Document, Quotation, User, Notification, Role
from app.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse,
    LeadCreate, LeadUpdate, LeadResponse,
    FollowUpCreate, FollowUpUpdate, FollowUpResponse
)
from app.auth import get_current_user, require_roles, require_staff_user, get_password_hash
from app.config import APP_BASE_URL
from app.services.email_service import send_event_email

router = APIRouter(prefix="/api/crm", tags=["CRM"], dependencies=[Depends(require_staff_user)])

# ----------------- LEADS -----------------
@router.get("/leads")
def get_leads(
    search: Optional[str] = None,
    status: Optional[str] = None,
    assigned_to_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Lead).options(joinedload(Lead.assigned_to))
    if current_user.role and current_user.role.name == "Consultant":
        emp_id = current_user.employee.id if current_user.employee else -1
        query = query.filter(Lead.assigned_to_id == emp_id)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Lead.contact_name.ilike(search_filter),
                Lead.company_name.ilike(search_filter),
                Lead.email.ilike(search_filter),
                Lead.phone.ilike(search_filter),
                Lead.lead_code.ilike(search_filter)
            )
        )
    if status and status != "All":
        query = query.filter(Lead.status == status)
    if assigned_to_id:
        query = query.filter(Lead.assigned_to_id == assigned_to_id)

    leads = query.order_by(desc(Lead.created_at)).all()
    results = []
    for l in leads:
        results.append({
            "id": l.id,
            "lead_code": l.lead_code,
            "contact_name": l.contact_name,
            "company_name": l.company_name,
            "email": l.email,
            "phone": l.phone,
            "service_interest": l.service_interest,
            "source": l.source,
            "estimated_value": l.estimated_value,
            "status": l.status,
            "assigned_to_id": l.assigned_to_id,
            "assigned_to_name": l.assigned_to.full_name if l.assigned_to else "Unassigned",
            "follow_up_date": l.follow_up_date.isoformat() if l.follow_up_date else None,
            "notes": l.notes,
            "converted_customer_id": l.converted_customer_id,
            "created_at": l.created_at.isoformat()
        })
    return results

@router.post("/leads")
def create_lead(lead_in: LeadCreate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(['Super Admin','Administrator','Manager','Consultant']))):
    count = db.query(Lead).count() + 1
    lead_code = f"LEAD-{count:04d}"
    lead = Lead(
        lead_code=lead_code,
        contact_name=lead_in.contact_name,
        company_name=lead_in.company_name,
        email=lead_in.email,
        phone=lead_in.phone,
        service_interest=lead_in.service_interest,
        source=lead_in.source,
        estimated_value=lead_in.estimated_value,
        status=lead_in.status,
        assigned_to_id=lead_in.assigned_to_id,
        follow_up_date=lead_in.follow_up_date,
        notes=lead_in.notes
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)

    # Notify assigned employee if user associated
    if lead.assigned_to and lead.assigned_to.user_id:
        notif = Notification(
            user_id=lead.assigned_to.user_id,
            title="New Lead Assigned",
            message=f"You have been assigned new lead {lead.contact_name} ({lead.company_name or 'Individual'}) for {lead.service_interest}.",
            type="Lead",
            link_url=f"/crm/leads"
        )
        db.add(notif)
        db.commit()
    if lead.assigned_to and lead.assigned_to.email:
        send_event_email(
            db=db,
            event_type="lead_assigned",
            recipient_email=lead.assigned_to.email,
            subject=f"New Lead Assigned: {lead.contact_name}",
            headline="New Lead Assigned to You",
            body_html=(
                f"<p>Hello {lead.assigned_to.full_name},</p>"
                f"<p>You have been assigned a new lead:</p>"
                f"<ul><li><strong>Contact:</strong> {lead.contact_name}</li>"
                f"<li><strong>Company:</strong> {lead.company_name or 'Individual'}</li>"
                f"<li><strong>Service Interest:</strong> {lead.service_interest or 'General'}</li></ul>"
            ),
            cta_text="View Leads in BizFlow",
            cta_url=f"{APP_BASE_URL}/",
            idempotency_key=f"lead_assigned:{lead.id}:{lead.assigned_to_id}",
        )

    return lead

@router.put("/leads/{lead_id}")
def update_lead(lead_id: int, lead_in: LeadUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(['Super Admin','Administrator','Manager','Consultant']))):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    old_assigned_to_id = lead.assigned_to_id
    update_data = lead_in.dict(exclude_unset=True)
    for field, val in update_data.items():
        setattr(lead, field, val)
    lead.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(lead)
    if lead.assigned_to_id and lead.assigned_to_id != old_assigned_to_id and lead.assigned_to and lead.assigned_to.email:
        send_event_email(
            db=db,
            event_type="lead_assigned",
            recipient_email=lead.assigned_to.email,
            subject=f"Lead Assigned: {lead.contact_name}",
            headline="Lead Assigned to You",
            body_html=(
                f"<p>Hello {lead.assigned_to.full_name},</p>"
                f"<p>A lead has been assigned to you:</p>"
                f"<ul><li><strong>Contact:</strong> {lead.contact_name}</li>"
                f"<li><strong>Company:</strong> {lead.company_name or 'Individual'}</li></ul>"
            ),
            cta_text="View Leads in BizFlow",
            cta_url=f"{APP_BASE_URL}/",
            idempotency_key=f"lead_assigned:{lead.id}:{lead.assigned_to_id}",
        )
    db.refresh(lead)
    return lead

@router.delete("/leads/{lead_id}")
def delete_lead(lead_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_roles(['Super Admin','Administrator','Manager','Consultant']))):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    db.delete(lead)
    db.commit()
    return {"message": "Lead deleted successfully"}

@router.post("/leads/{lead_id}/convert")
def convert_lead_to_customer(lead_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_roles(['Super Admin','Administrator','Manager','Consultant']))):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    if lead.status == "Converted" and lead.converted_customer_id:
        raise HTTPException(status_code=400, detail="Lead already converted to a customer")

    count = db.query(Customer).count() + 1
    customer_code = f"CUST-{count:04d}"
    
    company_name = lead.company_name if lead.company_name else f"{lead.contact_name} Enterprises"
    customer = Customer(
        customer_code=customer_code,
        company_name=company_name,
        contact_person=lead.contact_name,
        email=lead.email,
        phone=lead.phone,
        customer_type="Corporate" if lead.company_name else "Individual",
        status="Active",
        notes=f"Converted from Lead {lead.lead_code}. Service interest: {lead.service_interest}. Notes: {lead.notes or ''}"
    )
    db.add(customer)
    db.flush()

    lead.status = "Converted"
    lead.converted_customer_id = customer.id
    lead.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(customer)

    return {
        "message": "Lead converted to customer successfully",
        "customer": {
            "id": customer.id,
            "customer_code": customer.customer_code,
            "company_name": customer.company_name
        }
    }

# ----------------- CUSTOMERS -----------------
@router.get("/customers")
def get_customers(
    search: Optional[str] = None,
    customer_type: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Customer)
    if current_user.role and current_user.role.name == "Consultant":
        emp_id = current_user.employee.id if current_user.employee else -1
        app_cust_ids = db.query(ServiceApplication.customer_id).filter(ServiceApplication.assigned_to_id == emp_id)
        lead_cust_ids = db.query(Lead.converted_customer_id).filter(Lead.assigned_to_id == emp_id, Lead.converted_customer_id.isnot(None))
        query = query.filter(or_(Customer.id.in_(app_cust_ids), Customer.id.in_(lead_cust_ids)))
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Customer.company_name.ilike(search_filter),
                Customer.contact_person.ilike(search_filter),
                Customer.email.ilike(search_filter),
                Customer.phone.ilike(search_filter),
                Customer.customer_code.ilike(search_filter),
                Customer.gstin.ilike(search_filter)
            )
        )
    if customer_type and customer_type != "All":
        query = query.filter(Customer.customer_type == customer_type)
    if status and status != "All":
        query = query.filter(Customer.status == status)

    # Bulk query application and invoice counts in 2 single queries instead of 2 * N lazy queries
    app_counts = dict(
        db.query(ServiceApplication.customer_id, func.count(ServiceApplication.id))
        .group_by(ServiceApplication.customer_id).all()
    )
    inv_counts = dict(
        db.query(Invoice.customer_id, func.count(Invoice.id))
        .group_by(Invoice.customer_id).all()
    )

    customers = query.order_by(desc(Customer.created_at)).all()
    results = []
    for c in customers:
        results.append({
            "id": c.id,
            "customer_code": c.customer_code,
            "company_name": c.company_name,
            "contact_person": c.contact_person,
            "email": c.email,
            "phone": c.phone,
            "alt_phone": c.alt_phone,
            "address": c.address,
            "city": c.city,
            "state": c.state,
            "pincode": c.pincode,
            "customer_type": c.customer_type,
            "pan_number": c.pan_number,
            "gstin": c.gstin,
            "status": c.status,
            "notes": c.notes,
            "applications_count": app_counts.get(c.id, 0),
            "invoices_count": inv_counts.get(c.id, 0),
            "created_at": c.created_at.isoformat()
        })
    return results

@router.get("/customers/{customer_id}")
def get_customer_details(customer_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")

    applications = [
        {
            "id": a.id,
            "application_number": a.application_number,
            "service_name": a.service_name,
            "status": a.status,
            "priority": a.priority,
            "submission_date": a.submission_date.isoformat() if a.submission_date else None,
            "expected_completion_date": a.expected_completion_date.isoformat() if a.expected_completion_date else None,
            "assigned_to": a.assigned_to.full_name if a.assigned_to else "Unassigned"
        } for a in c.applications
    ]

    documents = [
        {
            "id": d.id,
            "document_code": d.document_code,
            "title": d.title,
            "category": d.category,
            "file_name": d.file_name,
            "verification_status": d.verification_status,
            "expiry_date": d.expiry_date.isoformat() if d.expiry_date else None,
            "created_at": d.created_at.isoformat()
        } for d in c.documents
    ]

    invoices = [
        {
            "id": inv.id,
            "invoice_number": inv.invoice_number,
            "invoice_date": inv.invoice_date.isoformat() if inv.invoice_date else None,
            "due_date": inv.due_date.isoformat() if inv.due_date else None,
            "grand_total": inv.grand_total,
            "paid_amount": inv.paid_amount,
            "balance_due": inv.balance_due,
            "status": inv.status
        } for inv in c.invoices
    ]

    payments = [
        {
            "id": p.id,
            "payment_number": p.payment_number,
            "amount": p.amount,
            "payment_date": p.payment_date.isoformat() if p.payment_date else None,
            "payment_method": p.payment_method,
            "transaction_reference": p.transaction_reference,
            "invoice_number": p.invoice.invoice_number if p.invoice else "-"
        } for p in c.payments
    ]

    return {
        "customer": {
            "id": c.id,
            "customer_code": c.customer_code,
            "company_name": c.company_name,
            "contact_person": c.contact_person,
            "email": c.email,
            "phone": c.phone,
            "alt_phone": c.alt_phone,
            "address": c.address,
            "city": c.city,
            "state": c.state,
            "pincode": c.pincode,
            "customer_type": c.customer_type,
            "pan_number": c.pan_number,
            "gstin": c.gstin,
            "status": c.status,
            "notes": c.notes,
            "has_portal_access": db.query(User.id).filter(User.customer_id == c.id, User.is_active == True).first() is not None,
            "portal_access_status": (
                "active"
                if db.query(User.id).filter(User.customer_id == c.id, User.is_active == True).first() is not None
                else ("revoked" if db.query(User.id).filter(User.customer_id == c.id).first() is not None else "none")
            ),
            "created_at": c.created_at.isoformat()
        },
        "applications": applications,
        "documents": documents,
        "invoices": invoices,
        "payments": payments
    }

@router.post("/customers")
def create_customer(c_in: CustomerCreate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(['Super Admin','Administrator','Manager','Consultant']))):
    count = db.query(Customer).count() + 1
    customer_code = f"CUST-{count:04d}"
    customer = Customer(
        customer_code=customer_code,
        **c_in.dict()
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return customer

@router.put("/customers/{customer_id}")
def update_customer(customer_id: int, c_in: CustomerUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(['Super Admin','Administrator','Manager','Consultant']))):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    update_data = c_in.dict(exclude_unset=True)
    for field, val in update_data.items():
        setattr(c, field, val)
    c.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(c)
    return c

@router.delete("/customers/{customer_id}")
def delete_customer(
    customer_id: int,
    force: bool = Query(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))
):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")

    # Enterprise safeguard: prevent deleting accounts with active cases or outstanding receivables
    if not force:
        active_apps = [a for a in c.applications if a.status not in ["Completed", "Cancelled", "Rejected"]]
        unpaid_invoices = [inv for inv in c.invoices if inv.balance_due > 0]
        if active_apps or unpaid_invoices:
            issues = []
            if active_apps:
                issues.append(f"{len(active_apps)} active service application(s)")
            if unpaid_invoices:
                issues.append(f"{len(unpaid_invoices)} unpaid invoice(s)")
            raise HTTPException(
                status_code=400,
                detail=f"Cannot delete client with {' and '.join(issues)}. Please resolve or close them first."
            )

    db.delete(c)
    db.commit()
    return {"message": "Customer deleted successfully"}

@router.post("/customers/{customer_id}/portal-access")
def create_customer_portal_access(
    customer_id: int,
    payload: Optional[dict] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))
):
    cust = db.query(Customer).filter(Customer.id == customer_id).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")

    raw_password = (payload or {}).get("password") or "client123"
    existing_cust_user = db.query(User).filter(User.customer_id == cust.id).first()
    if existing_cust_user:
        if existing_cust_user.is_active:
            raise HTTPException(status_code=400, detail=f"Portal access already exists for {existing_cust_user.email}")
        existing_cust_user.is_active = True
        existing_cust_user.hashed_password = get_password_hash(raw_password)
        db.commit()
        send_event_email(
            db=db,
            event_type="portal_invite",
            recipient_email=existing_cust_user.email,
            subject="Your Client Portal Access Has Been Restored",
            headline="Welcome Back to the Client Portal",
            body_html=(
                f"<p>Hello {cust.contact_person},</p>"
                f"<p>Your Client Portal access for <strong>{cust.company_name}</strong> has been activated.</p>"
                f"<p><strong>Login Email:</strong> {existing_cust_user.email}</p>"
            ),
            cta_text="Open Client Portal",
            cta_url=f"{APP_BASE_URL}/",
        )
        return {
            "message": f"Client Portal access restored for {cust.company_name}",
            "email": existing_cust_user.email,
            "password": raw_password
        }

    existing_email = db.query(User).filter(User.email == cust.email).first()
    if existing_email:
        raise HTTPException(status_code=400, detail=f"A user account with email {cust.email} already exists")

    client_role = db.query(Role).filter(Role.name == "Client").first()
    if not client_role:
        raise HTTPException(status_code=500, detail="Client role not configured")

    portal_user = User(
        email=cust.email,
        hashed_password=get_password_hash(raw_password),
        full_name=cust.contact_person,
        phone=cust.phone,
        role_id=client_role.id,
        customer_id=cust.id,
        is_active=True
    )
    db.add(portal_user)
    db.commit()
    send_event_email(
        db=db,
        event_type="portal_invite",
        recipient_email=portal_user.email,
        subject="You Are Invited to the BizFlow Client Portal",
        headline="Client Portal Access Created",
        body_html=(
            f"<p>Hello {cust.contact_person},</p>"
            f"<p>Your Client Portal account for <strong>{cust.company_name}</strong> is ready.</p>"
            f"<p><strong>Login Email:</strong> {portal_user.email}</p>"
            f"<p>Please sign in and change your password from the top-right menu.</p>"
        ),
        cta_text="Sign In to Client Portal",
        cta_url=f"{APP_BASE_URL}/",
        idempotency_key=f"portal_invite:{cust.id}:{portal_user.id}",
    )
    return {
        "message": f"Client Portal access created for {cust.company_name}",
        "email": portal_user.email,
        "password": raw_password
    }

@router.delete("/customers/{customer_id}/portal-access")
def revoke_customer_portal_access(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))
):
    portal_user = db.query(User).filter(User.customer_id == customer_id, User.is_active == True).first()
    if not portal_user:
        raise HTTPException(status_code=404, detail="No active portal access found for this customer")
    portal_user.is_active = False
    db.commit()
    send_event_email(
        db=db,
        event_type="portal_revoked",
        recipient_email=portal_user.email,
        subject="Client Portal Access Revoked",
        headline="Your Client Portal Access Has Been Revoked",
        body_html=(
            f"<p>Hello {portal_user.full_name},</p>"
            f"<p>Your access to the Client Portal has been revoked by an administrator. "
            f"Please contact support if you believe this is an error.</p>"
        ),
    )
    return {"message": "Client Portal access revoked"}


@router.post("/customers/{customer_id}/portal-access/restore")
def restore_customer_portal_access(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))
):
    portal_user = db.query(User).filter(User.customer_id == customer_id).first()
    if not portal_user:
        raise HTTPException(status_code=404, detail="No portal account found for this customer")
    portal_user.is_active = True
    db.commit()
    send_event_email(
        db=db,
        event_type="portal_invite",
        recipient_email=portal_user.email,
        subject="Your Client Portal Access Has Been Restored",
        headline="Client Portal Access Restored",
        body_html=(
            f"<p>Hello {portal_user.full_name},</p>"
            f"<p>Your Client Portal access has been restored. You can now sign in with your existing credentials.</p>"
        ),
        cta_text="Sign In to Client Portal",
        cta_url=f"{APP_BASE_URL}/",
    )
    return {"message": "Client Portal access restored"}

# ----------------- FOLLOW-UPS -----------------
@router.get("/followups")
def get_followups(
    is_completed: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(FollowUp).options(
        joinedload(FollowUp.customer),
        joinedload(FollowUp.lead),
        joinedload(FollowUp.assigned_to)
    )
    if current_user.role and current_user.role.name == "Consultant":
        emp_id = current_user.employee.id if current_user.employee else -1
        query = query.filter(FollowUp.assigned_to_id == emp_id)
    if is_completed is not None:
        query = query.filter(FollowUp.is_completed == is_completed)
    
    followups = query.order_by(FollowUp.scheduled_date.asc()).all()
    results = []
    for f in followups:
        target_name = f.customer.company_name if f.customer else (f.lead.company_name or f.lead.contact_name if f.lead else "General")
        results.append({
            "id": f.id,
            "scheduled_date": f.scheduled_date.isoformat(),
            "type": f.type,
            "priority": f.priority,
            "notes": f.notes,
            "is_completed": f.is_completed,
            "completed_at": f.completed_at.isoformat() if f.completed_at else None,
            "assigned_to_id": f.assigned_to_id,
            "assigned_to_name": f.assigned_to.full_name if f.assigned_to else "Unassigned",
            "lead_id": f.lead_id,
            "customer_id": f.customer_id,
            "target_name": target_name,
            "created_at": f.created_at.isoformat()
        })
    return results

@router.post("/followups")
def create_followup(f_in: FollowUpCreate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(['Super Admin','Administrator','Manager','Consultant']))):
    followup = FollowUp(**f_in.dict())
    db.add(followup)
    db.commit()
    db.refresh(followup)
    return followup

@router.put("/followups/{followup_id}")
def update_followup(followup_id: int, f_in: FollowUpUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_roles(['Super Admin','Administrator','Manager','Consultant']))):
    f = db.query(FollowUp).filter(FollowUp.id == followup_id).first()
    if not f:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    
    update_data = f_in.dict(exclude_unset=True)
    if "is_completed" in update_data and update_data["is_completed"] and not f.is_completed:
        f.completed_at = datetime.utcnow()
    
    for field, val in update_data.items():
        setattr(f, field, val)
    f.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(f)
    return f

@router.post("/followups/{followup_id}/toggle-complete")
def toggle_followup(followup_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_roles(['Super Admin','Administrator','Manager','Consultant']))):
    f = db.query(FollowUp).filter(FollowUp.id == followup_id).first()
    if not f:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    f.is_completed = not f.is_completed
    f.completed_at = datetime.utcnow() if f.is_completed else None
    f.updated_at = datetime.utcnow()
    db.commit()
    return {"message": "Follow-up status toggled", "is_completed": f.is_completed}

@router.delete("/followups/{followup_id}")
def delete_followup(followup_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_roles(['Super Admin','Administrator','Manager','Consultant']))):
    f = db.query(FollowUp).filter(FollowUp.id == followup_id).first()
    if not f:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    db.delete(f)
    db.commit()
    return {"message": "Follow-up deleted successfully"}
