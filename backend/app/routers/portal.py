import os
import shutil
import hashlib
from datetime import datetime, date
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc, func
from app.database import get_db
from app.models import (
    Customer, User, Role, ServiceApplication, ServiceCategory, ApplicationStatusHistory,
    Document, Invoice, Quotation, Payment, Notification
)
from app.auth import get_current_user, verify_password, get_password_hash
from app.config import DOCUMENTS_DIR, APP_BASE_URL
from app.services.storage_service import upload_bytes_to_supabase
from app.services.email_service import send_event_email

router = APIRouter(prefix="/api/portal", tags=["Client Portal"])

def get_effective_customer(current_user: User, db: Session) -> Customer:
    """
    Returns the Customer record for the active session:
    - If user has customer_id, strictly returns that Customer (strict tenant isolation).
    - If internal Super Admin / Administrator is previewing the portal, defaults to Customer 1.
    - Otherwise raises 403 Forbidden.
    """
    if current_user.customer_id:
        cust = db.query(Customer).filter(Customer.id == current_user.customer_id).first()
        if not cust:
            raise HTTPException(status_code=404, detail="Customer record not found.")
        return cust
    if current_user.role and current_user.role.name in ["Super Admin", "Administrator"]:
        cust = db.query(Customer).order_by(Customer.id).first()
        if cust:
            return cust
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Current user is not associated with an active client profile."
    )

# ---------------------------------------------------------------------------
# 1. OVERVIEW & METRICS
# ---------------------------------------------------------------------------
@router.get("/overview")
def get_portal_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_effective_customer(current_user, db)

    # Applications
    all_apps = db.query(ServiceApplication).filter(ServiceApplication.customer_id == customer.id).all()
    active_apps = [a for a in all_apps if a.status not in ["Completed", "Cancelled", "Rejected"]]
    completed_apps = [a for a in all_apps if a.status == "Completed"]

    # Invoices & Balance Due
    invoices = db.query(Invoice).filter(Invoice.customer_id == customer.id).all()
    total_billed = sum(inv.grand_total for inv in invoices)
    total_paid = sum(inv.paid_amount for inv in invoices)
    total_due = sum(inv.balance_due for inv in invoices)
    unpaid_invoices_count = len([inv for inv in invoices if inv.status in ["Unpaid", "Partially Paid", "Overdue"]])

    # Documents
    docs = db.query(Document).filter(Document.customer_id == customer.id).all()
    verified_docs = len([d for d in docs if d.verification_status == "Verified"])

    # Recent items
    recent_apps = db.query(ServiceApplication).options(
        joinedload(ServiceApplication.category),
        joinedload(ServiceApplication.assigned_to)
    ).filter(ServiceApplication.customer_id == customer.id).order_by(desc(ServiceApplication.created_at)).limit(5).all()

    recent_invoices = db.query(Invoice).filter(Invoice.customer_id == customer.id).order_by(desc(Invoice.invoice_date)).limit(5).all()
    recent_payments = db.query(Payment).options(joinedload(Payment.invoice)).filter(Payment.customer_id == customer.id).order_by(desc(Payment.payment_date)).limit(5).all()

    return {
        "customer": {
            "id": customer.id,
            "customer_code": customer.customer_code,
            "company_name": customer.company_name,
            "contact_person": customer.contact_person,
            "email": customer.email,
            "phone": customer.phone,
            "pan_number": customer.pan_number,
            "gstin": customer.gstin,
            "address": customer.address,
            "city": customer.city,
            "state": customer.state,
            "pincode": customer.pincode,
            "customer_type": customer.customer_type
        },
        "stats": {
            "active_applications": len(active_apps),
            "completed_applications": len(completed_apps),
            "total_applications": len(all_apps),
            "total_billed": round(total_billed, 2),
            "total_paid": round(total_paid, 2),
            "balance_due": round(total_due, 2),
            "unpaid_invoices_count": unpaid_invoices_count,
            "total_documents": len(docs),
            "verified_documents": verified_docs
        },
        "recent_applications": [
            {
                "id": a.id,
                "application_number": a.application_number,
                "service_name": a.service_name,
                "category": a.category.name if a.category else "Corporate Compliance",
                "status": a.status,
                "priority": a.priority,
                "submission_date": a.submission_date.isoformat() if a.submission_date else None,
                "expected_completion_date": a.expected_completion_date.isoformat() if a.expected_completion_date else None,
                "assigned_consultant": a.assigned_to.full_name if a.assigned_to else "Compliance Desk"
            } for a in recent_apps
        ],
        "recent_invoices": [
            {
                "id": inv.id,
                "invoice_number": inv.invoice_number,
                "invoice_date": inv.invoice_date.isoformat() if inv.invoice_date else None,
                "due_date": inv.due_date.isoformat() if inv.due_date else None,
                "grand_total": inv.grand_total,
                "balance_due": inv.balance_due,
                "status": inv.status
            } for inv in recent_invoices
        ],
        "recent_payments": [
            {
                "id": p.id,
                "payment_number": p.payment_number,
                "invoice_number": p.invoice.invoice_number if p.invoice else "-",
                "amount": p.amount,
                "payment_date": p.payment_date.isoformat() if p.payment_date else None,
                "payment_method": p.payment_method,
                "transaction_reference": p.transaction_reference
            } for p in recent_payments
        ]
    }

# ---------------------------------------------------------------------------
# 2. APPLICATIONS & CASE MILESTONE TRACKING
# ---------------------------------------------------------------------------
@router.get("/applications")
def get_portal_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_effective_customer(current_user, db)

    apps = db.query(ServiceApplication).options(
        joinedload(ServiceApplication.category),
        joinedload(ServiceApplication.assigned_to),
        joinedload(ServiceApplication.status_history)
    ).filter(
        ServiceApplication.customer_id == customer.id
    ).order_by(desc(ServiceApplication.created_at)).all()

    STAGE_ORDER = [
        "New",
        "Documents Pending",
        "Under Review",
        "Processing",
        "Waiting for Approval",
        "Completed"
    ]

    results = []
    for a in apps:
        current_idx = STAGE_ORDER.index(a.status) if a.status in STAGE_ORDER else 1
        progress_pct = int(((current_idx + 1) / len(STAGE_ORDER)) * 100) if a.status != "Completed" else 100
        if a.status in ["Rejected", "Cancelled"]:
            progress_pct = 0

        history = [
            {
                "id": h.id,
                "from_status": h.from_status,
                "status": h.to_status,
                "comments": h.comments,
                "created_at": h.created_at.isoformat()
            } for h in sorted(a.status_history, key=lambda x: x.created_at)
        ]

        results.append({
            "id": a.id,
            "application_number": a.application_number,
            "service_name": a.service_name,
            "category": a.category.name if a.category else "Corporate Service",
            "description": a.description,
            "status": a.status,
            "progress_percentage": progress_pct,
            "priority": a.priority,
            "assigned_consultant": a.assigned_to.full_name if a.assigned_to else "Senior Compliance Officer",
            "submission_date": a.submission_date.isoformat() if a.submission_date else None,
            "expected_completion_date": a.expected_completion_date.isoformat() if a.expected_completion_date else None,
            "government_fees": a.government_fees,
            "professional_fees": a.professional_fees,
            "status_history": history
        })
    return results

@router.post("/service-requests")
def create_portal_service_request(
    service_name: str = Form(...),
    category_id: int = Form(1),
    description: Optional[str] = Form(None),
    priority: str = Form("Medium"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_effective_customer(current_user, db)

    count = db.query(ServiceApplication).count() + 1
    app_num = f"APP-{date.today().year}-{count:04d}"

    cat = db.query(ServiceCategory).filter(ServiceCategory.id == category_id).first()
    turnaround = cat.default_turnaround_days if cat else 14
    base_fee = cat.base_fee if cat else 15000

    app = ServiceApplication(
        application_number=app_num,
        customer_id=customer.id,
        service_category_id=category_id,
        service_name=service_name,
        description=description or f"Client requested service via Client Portal on {date.today().isoformat()}",
        submission_date=date.today(),
        expected_completion_date=date.fromordinal(date.today().toordinal() + turnaround),
        priority=priority,
        status="New",
        government_fees=round(base_fee * 0.3),
        professional_fees=base_fee,
        notes="Created via Client Self-Service Portal"
    )
    db.add(app)
    db.commit()
    db.refresh(app)

    # Initial Status History
    hist = ApplicationStatusHistory(
        application_id=app.id,
        from_status="New",
        to_status="New",
        comments="Service application requested by client through self-service portal."
    )
    db.add(hist)
    db.commit()

    for fu in finance_users:
        if fu.email:
            send_event_email(
                db=db,
                event_type="utr_submitted",
                recipient_email=fu.email,
                subject=f"UTR Payment Submitted: {inv.invoice_number}",
                headline="Client UTR Payment Submitted for Verification",
                body_html=(
                    f"<p>Hello {fu.full_name},</p>"
                    f"<p><strong>{customer.company_name}</strong> submitted a UTR payment confirmation:</p>"
                    f"<ul><li><strong>Invoice:</strong> {inv.invoice_number}</li>"
                    f"<li><strong>Amount:</strong> ₹{amount:,.2f}</li>"
                    f"<li><strong>UTR / Reference:</strong> {utr_ref}</li></ul>"
                ),
                cta_text="Review in Finance",
                cta_url=f"{APP_BASE_URL}/",
                idempotency_key=f"utr_submitted:{inv.id}:{utr_ref}:{fu.id}",
            )

    return {
        "message": "Service application request submitted successfully.",
        "application_number": app.application_number,
        "service_name": app.service_name,
        "status": app.status
    }

# ---------------------------------------------------------------------------
# 3. DOCUMENTS & SELF-SERVICE UPLOADS
# ---------------------------------------------------------------------------
@router.get("/documents")
def get_portal_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_effective_customer(current_user, db)

    docs = db.query(Document).filter(
        Document.customer_id == customer.id
    ).order_by(desc(Document.created_at)).all()

    return [
        {
            "id": d.id,
            "document_code": d.document_code,
            "title": d.title,
            "file_name": d.file_name,
            "file_size": d.file_size,
            "category": d.category,
            "verification_status": d.verification_status,
            "verification_notes": d.notes or "",
            "expiry_date": d.expiry_date.isoformat() if d.expiry_date else None,
            "application_id": d.application_id,
            "created_at": d.created_at.isoformat()
        } for d in docs
    ]

@router.post("/documents/upload")
def upload_portal_document(
    file: UploadFile = File(...),
    title: str = Form(...),
    category: str = Form("Other"),
    application_id: Optional[int] = Form(None),
    expiry_date: Optional[str] = Form(None),
    notes: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_effective_customer(current_user, db)

    count = db.query(Document).count() + 1
    doc_code = f"DOC-{date.today().year}-{count:04d}"

    filename = f"{doc_code}_{file.filename.replace(' ', '_')}"
    contents = file.file.read()
    file_size = len(contents)
    cloud_uri = upload_bytes_to_supabase(
        f"documents/{filename}",
        contents,
        file.content_type or "application/octet-stream",
    )
    if cloud_uri:
        file_path = cloud_uri
    else:
        DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
        file_path = os.path.join(DOCUMENTS_DIR, filename)
        with open(file_path, "wb") as buffer:
            buffer.write(contents)

    exp_date_obj = None
    if expiry_date:
        try:
            exp_date_obj = datetime.strptime(expiry_date, "%Y-%m-%d").date()
        except ValueError:
            pass

    doc = Document(
        document_code=doc_code,
        title=title,
        file_name=file.filename,
        file_path=file_path,
        mime_type=file.content_type or "application/octet-stream",
        file_size=file_size,
        category=category,
        customer_id=customer.id,
        application_id=application_id,
        uploaded_by_id=current_user.id,
        verification_status="Uploaded",
        expiry_date=exp_date_obj,
        notes=notes or "Uploaded by client through portal. Pending staff verification."
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    # Notify assigned consultant(s) + Administrators (in-app & email)
    staff_users = {}
    assigned_apps = db.query(ServiceApplication).options(joinedload(ServiceApplication.assigned_to)).filter(
        ServiceApplication.customer_id == customer.id,
        ServiceApplication.assigned_to_id.isnot(None)
    ).all()
    for a in assigned_apps:
        if a.assigned_to and a.assigned_to.user_id:
            u = db.query(User).filter(User.id == a.assigned_to.user_id, User.is_active == True).first()
            if u:
                staff_users[u.id] = u
    admins = db.query(User).join(Role).filter(
        Role.name.in_(["Super Admin", "Administrator"]),
        User.is_active == True
    ).all()
    for adm in admins:
        staff_users[adm.id] = adm

    for su in staff_users.values():
        db.add(Notification(
            user_id=su.id,
            title="Client Uploaded Document",
            message=f"{customer.company_name} uploaded '{doc.title}' ({doc.category}) for verification.",
            type="Document",
            link_url="/documents"
        ))
        if su.email:
            send_event_email(
                db=db,
                event_type="document_status",
                recipient_email=su.email,
                subject=f"New Client Document: {doc.title}",
                headline="Client Uploaded a Document",
                body_html=(
                    f"<p>Hello {su.full_name},</p>"
                    f"<p><strong>{customer.company_name}</strong> uploaded a new document for verification:</p>"
                    f"<ul><li><strong>Title:</strong> {doc.title}</li>"
                    f"<li><strong>Category:</strong> {doc.category}</li></ul>"
                ),
                cta_text="Review in Document Vault",
                cta_url=f"{APP_BASE_URL}/",
                idempotency_key=f"client_doc_upload:{doc.id}:{su.id}",
            )
    db.commit()

    return {
        "message": "Document uploaded successfully to your vault.",
        "document_code": doc.document_code,
        "title": doc.title,
        "verification_status": doc.verification_status
    }

# ---------------------------------------------------------------------------
# 4. INVOICES, QUOTATIONS & PAYMENT RECEIPTS
# ---------------------------------------------------------------------------
@router.get("/invoices")
def get_portal_invoices(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_effective_customer(current_user, db)

    invoices = db.query(Invoice).options(
        joinedload(Invoice.items)
    ).filter(
        Invoice.customer_id == customer.id
    ).order_by(desc(Invoice.invoice_date)).all()

    return [
        {
            "id": inv.id,
            "invoice_number": inv.invoice_number,
            "invoice_date": inv.invoice_date.isoformat() if inv.invoice_date else None,
            "due_date": inv.due_date.isoformat() if inv.due_date else None,
            "subtotal": inv.subtotal,
            "discount_amount": inv.discount_amount,
            "gst_rate": inv.gst_rate,
            "gst_amount": inv.gst_amount,
            "grand_total": inv.grand_total,
            "paid_amount": inv.paid_amount,
            "balance_due": inv.balance_due,
            "status": inv.status,
            "items_count": len(inv.items),
            "pdf_available": bool(inv.pdf_path and os.path.exists(inv.pdf_path))
        } for inv in invoices
    ]

@router.get("/quotations")
def get_portal_quotations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_effective_customer(current_user, db)

    quotes = db.query(Quotation).filter(
        Quotation.customer_id == customer.id
    ).order_by(desc(Quotation.created_at)).all()

    return [
        {
            "id": q.id,
            "quotation_number": q.quotation_number,
            "quotation_date": q.quotation_date.isoformat() if q.quotation_date else None,
            "valid_until": q.valid_until.isoformat() if q.valid_until else None,
            "subtotal": q.subtotal,
            "gst_amount": q.gst_amount,
            "grand_total": q.grand_total,
            "status": q.status,
            "notes": q.notes,
            "pdf_available": bool(q.pdf_path and os.path.exists(q.pdf_path))
        } for q in quotes
    ]

@router.get("/payments")
def get_portal_payments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_effective_customer(current_user, db)

    payments = db.query(Payment).options(
        joinedload(Payment.invoice)
    ).filter(
        Payment.customer_id == customer.id
    ).order_by(desc(Payment.payment_date)).all()

    return [
        {
            "id": p.id,
            "payment_number": p.payment_number,
            "invoice_number": p.invoice.invoice_number if p.invoice else "-",
            "amount": p.amount,
            "payment_date": p.payment_date.isoformat() if p.payment_date else None,
            "payment_method": p.payment_method,
            "transaction_reference": p.transaction_reference,
            "notes": p.notes
        } for p in payments
    ]

@router.post("/payments/submit-utr")
def submit_payment_utr(
    invoice_id: int = Form(...),
    amount: float = Form(...),
    payment_method: str = Form("Bank Transfer / NEFT"),
    transaction_reference: str = Form(...),
    notes: Optional[str] = Form(None),
    screenshot: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_effective_customer(current_user, db)

    if amount <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be greater than zero.")
    utr_ref = transaction_reference.strip()
    if not screenshot or not screenshot.filename:
        raise HTTPException(status_code=400, detail="Payment screenshot/proof is required.")
    raw_bytes = screenshot.file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Payment screenshot/proof file is empty.")
    file_hash = hashlib.sha256(raw_bytes).hexdigest()
    if db.query(Payment.id).filter(Payment.transaction_reference == utr_ref).first():
        raise HTTPException(status_code=400, detail="This UTR reference has already been submitted.")
    if db.query(Payment.id).filter(Payment.proof_hash == file_hash).first():
        raise HTTPException(status_code=400, detail="This payment screenshot has already been used.")
    proof_path = f"payment_proofs/{customer.id}/{invoice_id}_{screenshot.filename}"
    stored_uri = upload_bytes_to_supabase(
        proof_path,
        raw_bytes,
        screenshot.content_type or "image/png",
    )
    if not utr_ref:
        raise HTTPException(status_code=400, detail="Transaction UTR / Reference number is required.")

    inv = db.query(Invoice).filter(
        Invoice.id == invoice_id,
        Invoice.customer_id == customer.id
    ).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found or does not belong to your account.")
    inv.utr_proof_url = stored_uri or proof_path
    inv.status = "Processing"

    # Notify accounting and admin users
    finance_users = db.query(User).join(Role).filter(
        User.is_active == True,
        Role.name.in_(["Super Admin", "Administrator", "Accountant"])
    ).all()
    recipient_ids = {u.id for u in finance_users} or {1}
    for uid in recipient_ids:
        db.add(Notification(
            user_id=uid,
            title="Client Payment UTR Submitted",
            message=f"{customer.company_name} submitted UTR reference {utr_ref} for ₹{amount:,.2f} on Invoice {inv.invoice_number}.",
            type="Finance",
            link_url="/finance"
        ))
    db.commit()

    for fu in finance_users:
        if fu.email:
            send_event_email(
                db=db,
                event_type="utr_submitted",
                recipient_email=fu.email,
                subject=f"UTR Payment Submitted: {inv.invoice_number}",
                headline="Client UTR Payment Submitted for Verification",
                body_html=(
                    f"<p>Hello {fu.full_name},</p>"
                    f"<p><strong>{customer.company_name}</strong> submitted a UTR payment confirmation:</p>"
                    f"<ul><li><strong>Invoice:</strong> {inv.invoice_number}</li>"
                    f"<li><strong>Amount:</strong> ₹{amount:,.2f}</li>"
                    f"<li><strong>UTR / Reference:</strong> {utr_ref}</li></ul>"
                ),
                cta_text="Review in Finance",
                cta_url=f"{APP_BASE_URL}/",
                idempotency_key=f"utr_submitted:{inv.id}:{utr_ref}:{fu.id}",
            )

    return {
        "message": f"Payment confirmation for ₹{amount:,.2f} submitted successfully! Your compliance accounting officer will verify the transaction UTR.",
        "invoice_number": inv.invoice_number,
        "transaction_reference": utr_ref
    }

# ---------------------------------------------------------------------------
# 5. CLIENT NOTIFICATIONS
# ---------------------------------------------------------------------------
@router.get("/notifications")
def get_portal_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notifs = db.query(Notification).filter(
        Notification.user_id == current_user.id
    ).order_by(desc(Notification.created_at)).limit(30).all()
    unread_count = sum(1 for n in notifs if not n.is_read)
    return {
        "unread_count": unread_count,
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "type": n.type,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat() if n.created_at else None
            } for n in notifs
        ]
    }

@router.put("/notifications/{notif_id}/read")
def mark_portal_notification_read(
    notif_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    n = db.query(Notification).filter(
        Notification.id == notif_id,
        Notification.user_id == current_user.id
    ).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.is_read = True
    db.commit()
    return {"message": "Notification marked as read"}

@router.post("/notifications/mark-all-read")
def mark_all_portal_notifications_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"message": "All notifications marked as read"}


@router.post("/change-password")
def change_portal_password(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    current_password = (payload.get("current_password") or "").strip()
    new_password = (payload.get("new_password") or "").strip()
    if not current_password or not new_password:
        raise HTTPException(status_code=400, detail="Current password and new password are required.")
    if len(new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")
    if not verify_password(current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")

    current_user.hashed_password = get_password_hash(new_password)
    db.commit()
    send_event_email(
        db=db,
        event_type="password_reset",
        recipient_email=current_user.email,
        subject="Your BizFlow Password Was Changed",
        headline="Password Updated Successfully",
        body_html=(
            f"<p>Hello {current_user.full_name},</p>"
            f"<p>Your BizFlow account password was just updated. If you did not make this change, "
            f"please contact your administrator immediately.</p>"
        ),
    )
    return {"message": "Password updated successfully."}


@router.post("/quotations/{quotation_id}/respond")
def respond_to_quotation(
    quotation_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_effective_customer(current_user, db)
    quot = db.query(Quotation).filter(
        Quotation.id == quotation_id,
        Quotation.customer_id == customer.id
    ).first()
    if not quot:
        raise HTTPException(status_code=404, detail="Quotation not found")

    action = (payload.get("action") or "").strip().lower()
    if action not in ("accept", "reject"):
        raise HTTPException(status_code=400, detail="Action must be 'accept' or 'reject'")

    quot.status = "Accepted" if action == "accept" else "Rejected"
    quot.updated_at = datetime.utcnow()

    staff_users = db.query(User).join(Role).filter(
        Role.name.in_(["Super Admin", "Administrator", "Accountant"]),
        User.is_active == True
    ).all()
    for su in staff_users:
        db.add(Notification(
            user_id=su.id,
            title=f"Proposal {quot.status}: {quot.quotation_number}",
            message=f"{customer.company_name} has {quot.status.lower()} quotation {quot.quotation_number} (₹{quot.grand_total:,.2f}).",
            type="Finance",
            link_url="/finance"
        ))
        if su.email:
            send_event_email(
                db=db,
                event_type="quotation_generated",
                recipient_email=su.email,
                subject=f"Quotation {quot.quotation_number} {quot.status} by Client",
                headline=f"Client {quot.status} Proposal {quot.quotation_number}",
                body_html=(
                    f"<p>Hello {su.full_name},</p>"
                    f"<p><strong>{customer.company_name}</strong> has <strong>{quot.status.lower()}</strong> "
                    f"quotation <strong>{quot.quotation_number}</strong> (₹{quot.grand_total:,.2f}).</p>"
                ),
                cta_text="View in Finance",
                cta_url=f"{APP_BASE_URL}/",
                idempotency_key=f"quot_resp:{quot.id}:{quot.status}:{su.id}",
            )
    db.commit()
    return {"id": quot.id, "status": quot.status}
