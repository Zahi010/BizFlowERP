import os
import re
from datetime import datetime, date, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status, UploadFile, File
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, desc, func
from app.database import get_db
from app.config import APP_BASE_URL
from app.services.email_service import send_event_email
from app.models import (
    Quotation, QuotationItem, Invoice, InvoiceItem, Payment, Expense,
    Customer, ServiceApplication, ServiceCategory, CompanySetting, User, Lead, Notification
)
from app.schemas import (
    QuotationCreate, QuotationResponse,
    InvoiceCreate, InvoiceResponse,
    PaymentCreate, PaymentResponse,
    ExpenseCreate, ExpenseResponse
)
from app.services.pdf_service import generate_invoice_pdf, generate_quotation_pdf
from app.config import PDFS_DIR
from app.auth import get_current_user, require_roles, get_current_user_flexible, require_staff_user

router = APIRouter(prefix="/api/finance", tags=["Finance"])

# ----------------- QUOTATIONS -----------------
@router.get("/quotations")
def get_quotations(
    customer_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff_user)
):
    query = db.query(Quotation).options(joinedload(Quotation.customer), joinedload(Quotation.items))
    if current_user.role and current_user.role.name == "Consultant":
        emp_id = current_user.employee.id if current_user.employee else -1
        assigned_lead_ids = db.query(Lead.id).filter(Lead.assigned_to_id == emp_id)
        assigned_cust_ids = db.query(ServiceApplication.customer_id).filter(ServiceApplication.assigned_to_id == emp_id)
        query = query.filter(or_(Quotation.lead_id.in_(assigned_lead_ids), Quotation.customer_id.in_(assigned_cust_ids)))
    if customer_id:
        query = query.filter(Quotation.customer_id == customer_id)
    if status and status != "All":
        query = query.filter(Quotation.status == status)
    
    quotations = query.order_by(desc(Quotation.created_at)).all()
    results = []
    for q in quotations:
        results.append({
            "id": q.id,
            "quotation_number": q.quotation_number,
            "customer_id": q.customer_id,
            "customer_name": q.customer.company_name if q.customer else "-",
            "quotation_date": q.quotation_date.isoformat() if q.quotation_date else None,
            "valid_until": q.valid_until.isoformat() if q.valid_until else None,
            "subtotal": q.subtotal,
            "discount_amount": q.discount_amount,
            "gst_rate": q.gst_rate,
            "gst_amount": q.gst_amount,
            "grand_total": q.grand_total,
            "status": q.status,
            "notes": q.notes,
            "items_count": len(q.items),
            "pdf_available": bool(q.pdf_path and os.path.exists(q.pdf_path)),
            "created_at": q.created_at.isoformat()
        })
    return results

@router.get("/quotations/{quotation_id}")
def get_quotation_detail(quotation_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    q = db.query(Quotation).filter(Quotation.id == quotation_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    items = [
        {
            "id": item.id,
            "description": item.description,
            "quantity": item.quantity,
            "unit_price": item.unit_price,
            "discount": item.discount,
            "amount": item.amount
        } for item in q.items
    ]

    return {
        "id": q.id,
        "quotation_number": q.quotation_number,
        "customer": {
            "id": q.customer.id,
            "company_name": q.customer.company_name,
            "contact_person": q.customer.contact_person,
            "email": q.customer.email,
            "phone": q.customer.phone,
            "address": q.customer.address
        } if q.customer else None,
        "quotation_date": q.quotation_date.isoformat() if q.quotation_date else None,
        "valid_until": q.valid_until.isoformat() if q.valid_until else None,
        "subtotal": q.subtotal,
        "discount_amount": q.discount_amount,
        "gst_rate": q.gst_rate,
        "gst_amount": q.gst_amount,
        "grand_total": q.grand_total,
        "status": q.status,
        "notes": q.notes,
        "terms_and_conditions": q.terms_and_conditions,
        "items": items,
        "created_at": q.created_at.isoformat()
    }

@router.post("/quotations")
def create_quotation(
    q_in: QuotationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Manager", "Accountant"]))
):
    year = date.today().year
    count = db.query(Quotation).count() + 1
    q_num = f"QT-{year}-{count:04d}"

    # Calculate item amounts and subtotal
    subtotal = 0.0
    items_to_create = []
    for item in q_in.items:
        line_amount = (item.quantity * item.unit_price) - item.discount
        if line_amount < 0:
            line_amount = 0
        subtotal += line_amount
        items_to_create.append(
            QuotationItem(
                description=item.description,
                service_category_id=item.service_category_id,
                quantity=item.quantity,
                unit_price=item.unit_price,
                discount=item.discount,
                amount=line_amount
            )
        )

    taxable = max(0.0, subtotal - q_in.discount_amount)
    gst_amount = taxable * (q_in.gst_rate / 100.0)
    grand_total = taxable + gst_amount

    quotation = Quotation(
        quotation_number=q_num,
        customer_id=q_in.customer_id,
        lead_id=q_in.lead_id,
        quotation_date=q_in.quotation_date or date.today(),
        valid_until=q_in.valid_until,
        subtotal=round(subtotal, 2),
        discount_amount=round(q_in.discount_amount, 2),
        gst_rate=q_in.gst_rate,
        gst_amount=round(gst_amount, 2),
        grand_total=round(grand_total, 2),
        status=q_in.status,
        notes=q_in.notes,
        terms_and_conditions=q_in.terms_and_conditions,
        items=items_to_create
    )
    db.add(quotation)
    db.commit()
    db.refresh(quotation)

    # Generate PDF
    try:
        company_setting = db.query(CompanySetting).first()
        pdf_path = generate_quotation_pdf(quotation, company_setting)
        quotation.pdf_path = pdf_path
        db.commit()
    except Exception as e:
        print(f"Error generating quotation PDF: {e}")

    if quotation.customer:
        client_user = db.query(User).filter(User.customer_id == quotation.customer_id, User.is_active == True).first()
        if client_user:
            db.add(Notification(
                user_id=client_user.id,
                title=f"New Proposal: {quotation.quotation_number}",
                message=f"A new quotation {quotation.quotation_number} for ₹{quotation.grand_total:,.2f} is ready in your portal.",
                type="Finance",
                link_url="/quotations"
            ))
            db.commit()
    if quotation.customer and quotation.customer.email:
        send_event_email(
            db=db,
            event_type="quotation_generated",
            recipient_email=quotation.customer.email,
            subject=f"Quotation {quotation.quotation_number} from BizFlow",
            headline="New Quotation Generated",
            body_html=(
                f"<p>Hello {quotation.customer.contact_person},</p>"
                f"<p>A new quotation <strong>{quotation.quotation_number}</strong> has been generated for "
                f"<strong>₹{quotation.grand_total:,.2f}</strong>.</p>"
            ),
            cta_text="View Quotation in Portal",
            cta_url=f"{APP_BASE_URL}/",
            idempotency_key=f"quotation_generated:{quotation.id}",
        )

    return {
        "id": quotation.id,
        "quotation_number": quotation.quotation_number,
        "customer_id": quotation.customer_id,
        "subtotal": quotation.subtotal,
        "gst_amount": quotation.gst_amount,
        "grand_total": quotation.grand_total,
        "status": quotation.status,
        "pdf_url": f"/api/finance/quotations/{quotation.id}/pdf"
    }

@router.get("/quotations/{quotation_id}/pdf")
def download_quotation_pdf(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_flexible)
):
    q = db.query(Quotation).options(
        joinedload(Quotation.lead),
        joinedload(Quotation.customer)
    ).filter(Quotation.id == quotation_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Quotation not found")

    user_role = current_user.role.name if current_user.role else "Consultant"
    if user_role == "Client":
        if not current_user.customer_id or q.customer_id != current_user.customer_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You do not have permission to download this quotation."
            )
    elif user_role not in ["Super Admin", "Administrator", "Manager", "Accountant"]:
        is_assigned = False
        if q.lead and current_user.employee and q.lead.assigned_to_id == current_user.employee.id:
            is_assigned = True
        
        if not is_assigned:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. Quotation downloads require billing or lead assignment privileges."
            )
    
    PDFS_DIR.mkdir(parents=True, exist_ok=True)
    if not q.pdf_path or not os.path.exists(q.pdf_path):
        company_setting = db.query(CompanySetting).first()
        q.pdf_path = generate_quotation_pdf(q, company_setting)
        db.commit()

    safe_num = q.quotation_number.replace('/', '_')
    return FileResponse(
        path=q.pdf_path,
        filename=f"Quotation_{safe_num}.pdf",
        media_type="application/pdf"
    )

@router.patch("/quotations/{quotation_id}/status")
def update_quotation_status(
    quotation_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Accountant"]))
):
    quot = db.query(Quotation).filter(Quotation.id == quotation_id).first()
    if not quot:
        raise HTTPException(status_code=404, detail="Quotation not found")
    new_status = (payload.get("status") or "").strip()
    allowed = {"Draft", "Sent", "Accepted", "Rejected", "Converted"}
    if new_status not in allowed:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {', '.join(sorted(allowed))}")
    quot.status = new_status
    quot.updated_at = datetime.utcnow()
    db.commit()
    return {"id": quot.id, "status": quot.status}


@router.post("/quotations/{quotation_id}/convert-to-invoice")
def convert_quotation_to_invoice(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Accountant"]))
):
    q = db.query(Quotation).filter(Quotation.id == quotation_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Quotation not found")

    year = date.today().year
    count = db.query(Invoice).count() + 1
    inv_num = f"INV-{year}-{count:04d}"

    invoice_items = []
    for item in q.items:
        invoice_items.append(
            InvoiceItem(
                description=item.description,
                quantity=item.quantity,
                unit_price=item.unit_price,
                discount=item.discount,
                amount=item.amount
            )
        )

    invoice = Invoice(
        invoice_number=inv_num,
        customer_id=q.customer_id,
        quotation_id=q.id,
        invoice_date=date.today(),
        due_date=date.today() + timedelta(days=15),
        subtotal=q.subtotal,
        discount_amount=q.discount_amount,
        gst_rate=q.gst_rate,
        gst_amount=q.gst_amount,
        grand_total=q.grand_total,
        paid_amount=0.0,
        balance_due=q.grand_total,
        status="Unpaid",
        notes=q.notes or f"Generated automatically from Quotation {q.quotation_number}",
        payment_terms=q.terms_and_conditions or "Payment due within 15 calendar days.",
        items=invoice_items
    )
    db.add(invoice)
    q.status = "Accepted"
    db.commit()
    db.refresh(invoice)

    try:
        company_setting = db.query(CompanySetting).first()
        pdf_path = generate_invoice_pdf(invoice, company_setting)
        invoice.pdf_path = pdf_path
        db.commit()
    except Exception as e:
        print(f"Error generating invoice PDF from quotation: {e}")

    return {
        "id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "customer_name": invoice.customer.company_name if invoice.customer else "-",
        "grand_total": invoice.grand_total,
        "balance_due": invoice.balance_due,
        "status": invoice.status,
        "pdf_url": f"/api/finance/invoices/{invoice.id}/pdf",
        "utr_proof_url": invoice.utr_proof_url,
        "message": f"Quotation {q.quotation_number} successfully converted to Invoice {invoice.invoice_number}"
    }

@router.delete("/quotations/{quotation_id}")
def delete_quotation(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Accountant"]))
):
    q = db.query(Quotation).filter(Quotation.id == quotation_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Quotation not found")
    # Detach linked invoice references if any
    db.query(Invoice).filter(Invoice.quotation_id == quotation_id).update({"quotation_id": None})
    db.delete(q)
    db.commit()
    return {"message": "Quotation deleted successfully"}

# ----------------- INVOICES -----------------
@router.get("/invoices")
def get_invoices(
    search: Optional[str] = None,
    customer_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff_user)
):
    query = db.query(Invoice).options(
        joinedload(Invoice.customer),
        joinedload(Invoice.application),
        joinedload(Invoice.items)
    )
    if current_user.role and current_user.role.name == "Consultant":
        emp_id = current_user.employee.id if current_user.employee else -1
        assigned_app_ids = db.query(ServiceApplication.id).filter(ServiceApplication.assigned_to_id == emp_id)
        assigned_cust_ids = db.query(ServiceApplication.customer_id).filter(ServiceApplication.assigned_to_id == emp_id)
        query = query.filter(or_(Invoice.application_id.in_(assigned_app_ids), Invoice.customer_id.in_(assigned_cust_ids)))
    if search:
        search_filter = f"%{search}%"
        query = query.join(Customer).filter(
            or_(
                Invoice.invoice_number.ilike(search_filter),
                Customer.company_name.ilike(search_filter),
                Customer.contact_person.ilike(search_filter)
            )
        )
    if customer_id:
        query = query.filter(Invoice.customer_id == customer_id)
    if status and status != "All":
        query = query.filter(Invoice.status == status)

    invoices = query.order_by(desc(Invoice.invoice_date), desc(Invoice.id)).all()
    results = []
    for inv in invoices:
        results.append({
            "id": inv.id,
            "invoice_number": inv.invoice_number,
            "customer_id": inv.customer_id,
            "customer_name": inv.customer.company_name if inv.customer else "-",
            "application_number": inv.application.application_number if inv.application else "-",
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
            "pdf_available": bool(inv.pdf_path and os.path.exists(inv.pdf_path)),
            "utr_proof_url": inv.utr_proof_url,
            "created_at": inv.created_at.isoformat()
        })
    return results

@router.get("/invoices/{invoice_id}")
def get_invoice_detail(invoice_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    items = [
        {
            "id": item.id,
            "description": item.description,
            "quantity": item.quantity,
            "unit_price": item.unit_price,
            "discount": item.discount,
            "amount": item.amount
        } for item in inv.items
    ]

    payments = [
        {
            "id": p.id,
            "payment_number": p.payment_number,
            "amount": p.amount,
            "payment_date": p.payment_date.isoformat() if p.payment_date else None,
            "payment_method": p.payment_method,
            "transaction_reference": p.transaction_reference
        } for p in inv.payments
    ]

    return {
        "id": inv.id,
        "invoice_number": inv.invoice_number,
        "customer": {
            "id": inv.customer.id,
            "company_name": inv.customer.company_name,
            "contact_person": inv.customer.contact_person,
            "email": inv.customer.email,
            "phone": inv.customer.phone,
            "address": inv.customer.address,
            "city": inv.customer.city,
            "state": inv.customer.state,
            "pincode": inv.customer.pincode,
            "gstin": inv.customer.gstin,
            "pan": inv.customer.pan_number
        } if inv.customer else None,
        "application_number": inv.application.application_number if inv.application else None,
        "service_name": inv.application.service_name if inv.application else None,
        "invoice_date": inv.invoice_date.isoformat() if inv.invoice_date else None,
        "due_date": inv.due_date.isoformat() if inv.due_date else None,
        "subtotal": inv.subtotal,
        "discount_amount": inv.discount_amount,
        "gst_rate": inv.gst_rate,
        "cgst_amount": inv.cgst_amount,
        "sgst_amount": inv.sgst_amount,
        "igst_amount": inv.igst_amount,
        "gst_amount": inv.gst_amount,
        "grand_total": inv.grand_total,
        "paid_amount": inv.paid_amount,
        "balance_due": inv.balance_due,
        "status": inv.status,
        "notes": inv.notes,
        "payment_terms": inv.payment_terms,
        "items": items,
        "payments": payments,
        "created_at": inv.created_at.isoformat()
    }

@router.post("/invoices")
def create_invoice(
    inv_in: InvoiceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Accountant"]))
):
    year = date.today().year
    count = db.query(Invoice).count() + 1
    inv_num = f"INV-{year}-{count:04d}"

    customer = db.query(Customer).filter(Customer.id == inv_in.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    subtotal = 0.0
    items_to_create = []
    for item in inv_in.items:
        line_amount = (item.quantity * item.unit_price) - item.discount
        if line_amount < 0:
            line_amount = 0
        subtotal += line_amount
        items_to_create.append(
            InvoiceItem(
                description=item.description,
                quantity=item.quantity,
                unit_price=item.unit_price,
                discount=item.discount,
                amount=line_amount
            )
        )

    taxable = max(0.0, subtotal - inv_in.discount_amount)
    gst_amount = taxable * (inv_in.gst_rate / 100.0)
    grand_total = taxable + gst_amount

    # State check for CGST/SGST vs IGST
    is_interstate = customer.state and "maharashtra" not in customer.state.lower()
    if is_interstate:
        igst = gst_amount
        cgst = 0.0
        sgst = 0.0
    else:
        igst = 0.0
        cgst = gst_amount / 2
        sgst = gst_amount / 2

    inv = Invoice(
        invoice_number=inv_num,
        customer_id=inv_in.customer_id,
        application_id=inv_in.application_id,
        quotation_id=inv_in.quotation_id,
        invoice_date=inv_in.invoice_date or date.today(),
        due_date=inv_in.due_date,
        subtotal=round(subtotal, 2),
        discount_amount=round(inv_in.discount_amount, 2),
        gst_rate=inv_in.gst_rate,
        cgst_amount=round(cgst, 2),
        sgst_amount=round(sgst, 2),
        igst_amount=round(igst, 2),
        gst_amount=round(gst_amount, 2),
        grand_total=round(grand_total, 2),
        paid_amount=0.0,
        balance_due=round(grand_total, 2),
        status=inv_in.status or "Unpaid",
        notes=inv_in.notes,
        payment_terms=inv_in.payment_terms,
        items=items_to_create
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)

    # Generate PDF
    try:
        company_setting = db.query(CompanySetting).first()
        pdf_path = generate_invoice_pdf(inv, company_setting)
        inv.pdf_path = pdf_path
        db.commit()
    except Exception as e:
        print(f"Error generating invoice PDF: {e}")

    if inv.customer and inv.customer.email:
        send_event_email(
            db=db,
            event_type="invoice_generated",
            recipient_email=inv.customer.email,
            subject=f"Invoice {inv.invoice_number} Generated",
            headline="New Tax Invoice Generated",
            body_html=(
                f"<p>Hello {inv.customer.contact_person},</p>"
                f"<p>Invoice <strong>{inv.invoice_number}</strong> for <strong>₹{inv.grand_total:,.2f}</strong> "
                f"has been generated. Balance due: <strong>₹{inv.balance_due:,.2f}</strong>.</p>"
            ),
            cta_text="View Invoice in Portal",
            cta_url=f"{APP_BASE_URL}/",
            idempotency_key=f"invoice_generated:{inv.id}",
        )

    return {
        "id": inv.id,
        "invoice_number": inv.invoice_number,
        "customer_id": inv.customer_id,
        "subtotal": inv.subtotal,
        "gst_amount": inv.gst_amount,
        "grand_total": inv.grand_total,
        "paid_amount": inv.paid_amount,
        "balance_due": inv.balance_due,
        "status": inv.status,
        "pdf_url": f"/api/finance/invoices/{inv.id}/pdf"
    }

@router.get("/invoices/{invoice_id}/pdf")
def download_invoice_pdf(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_flexible)
):
    inv = db.query(Invoice).options(
        joinedload(Invoice.application),
        joinedload(Invoice.customer)
    ).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    user_role = current_user.role.name if current_user.role else "Consultant"
    if user_role == "Client":
        if not current_user.customer_id or inv.customer_id != current_user.customer_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You do not have permission to download this invoice."
            )
    elif user_role not in ["Super Admin", "Administrator", "Manager", "Accountant"]:
        is_assigned = False
        if inv.application and current_user.employee and inv.application.assigned_to_id == current_user.employee.id:
            is_assigned = True
        
        if not is_assigned:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. Invoice downloads require billing or case assignment privileges."
            )

    PDFS_DIR.mkdir(parents=True, exist_ok=True)
    company_setting = db.query(CompanySetting).first()
    inv.pdf_path = generate_invoice_pdf(inv, company_setting)
    db.commit()

    safe_num = inv.invoice_number.replace('/', '_')
    return FileResponse(
        path=inv.pdf_path,
        filename=f"Invoice_{safe_num}.pdf",
        media_type="application/pdf"
    )

@router.delete("/invoices/{invoice_id}")
def delete_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator"]))
):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    db.delete(inv)
    db.commit()
    return {"message": "Invoice deleted successfully"}

# ----------------- PAYMENTS -----------------
@router.get("/payments")
def get_payments(
    invoice_id: Optional[int] = None,
    customer_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff_user)
):
    query = db.query(Payment).options(
        joinedload(Payment.customer),
        joinedload(Payment.invoice)
    )
    if current_user.role and current_user.role.name == "Consultant":
        emp_id = current_user.employee.id if current_user.employee else -1
        assigned_app_ids = db.query(ServiceApplication.id).filter(ServiceApplication.assigned_to_id == emp_id)
        assigned_cust_ids = db.query(ServiceApplication.customer_id).filter(ServiceApplication.assigned_to_id == emp_id)
        assigned_inv_ids = db.query(Invoice.id).filter(or_(Invoice.application_id.in_(assigned_app_ids), Invoice.customer_id.in_(assigned_cust_ids)))
        query = query.filter(Payment.invoice_id.in_(assigned_inv_ids))
    if invoice_id:
        query = query.filter(Payment.invoice_id == invoice_id)
    if customer_id:
        query = query.filter(Payment.customer_id == customer_id)
    
    payments = query.order_by(desc(Payment.payment_date), desc(Payment.id)).all()
    results = []
    for p in payments:
        results.append({
            "id": p.id,
            "payment_number": p.payment_number,
            "invoice_id": p.invoice_id,
            "invoice_number": p.invoice.invoice_number if p.invoice else "-",
            "customer_id": p.customer_id,
            "customer_name": p.customer.company_name if p.customer else "-",
            "amount": p.amount,
            "payment_date": p.payment_date.isoformat() if p.payment_date else None,
            "payment_method": p.payment_method,
            "transaction_reference": p.transaction_reference,
            "notes": p.notes,
            "proof_url": p.proof_url,
            "created_at": p.created_at.isoformat()
        })
    return results

@router.post("/payments")
def record_payment(
    pay_in: PaymentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Accountant"]))
):
    invoice = db.query(Invoice).filter(Invoice.id == pay_in.invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if pay_in.amount <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be greater than zero.")
    if pay_in.amount > round(invoice.balance_due + 0.01, 2):
        raise HTTPException(
            status_code=400,
            detail=f"Payment amount (₹{pay_in.amount:,.2f}) cannot exceed remaining balance due (₹{invoice.balance_due:,.2f}).",
        )

    seq = (db.query(func.max(Payment.id)).scalar() or 0) + 1
    while db.query(Payment.id).filter(Payment.payment_number == f"PAY-{date.today().year}-{seq:04d}").first() is not None:
        seq += 1
    pay_number = f"PAY-{date.today().year}-{seq:04d}"

    payment = Payment(
        payment_number=pay_number,
        invoice_id=pay_in.invoice_id,
        customer_id=invoice.customer_id,
        amount=pay_in.amount,
        payment_date=pay_in.payment_date or date.today(),
        payment_method=pay_in.payment_method,
        transaction_reference=pay_in.transaction_reference,
        notes=pay_in.notes
    )
    db.add(payment)

    # Update Invoice Paid Amount and Balance Due
    new_paid = invoice.paid_amount + pay_in.amount
    invoice.paid_amount = round(new_paid, 2)
    new_balance = max(0.0, invoice.grand_total - new_paid)
    invoice.balance_due = round(new_balance, 2)

    if invoice.balance_due <= 0.01:
        invoice.status = "Paid"
    elif invoice.paid_amount > 0:
        invoice.status = "Partially Paid"

    db.commit()
    db.refresh(payment)

    # Regenerate invoice PDF to reflect latest payment status
    try:
        company_setting = db.query(CompanySetting).first()
        invoice.pdf_path = generate_invoice_pdf(invoice, company_setting)
        db.commit()
    except Exception:
        pass

    if invoice.customer and invoice.customer.email:
        send_event_email(
            db=db,
            event_type="payment_confirmed",
            recipient_email=invoice.customer.email,
            subject=f"Payment Confirmed: {payment.payment_number}",
            headline="Payment Confirmation Receipt",
            body_html=(
                f"<p>Hello {invoice.customer.contact_person},</p>"
                f"<p>We have confirmed your payment of <strong>₹{payment.amount:,.2f}</strong> "
                f"for Invoice <strong>{invoice.invoice_number}</strong>.</p>"
                f"<ul><li><strong>Payment #:</strong> {payment.payment_number}</li>"
                f"<li><strong>Remaining Balance:</strong> ₹{invoice.balance_due:,.2f}</li></ul>"
            ),
            cta_text="View Payment in Portal",
            cta_url=f"{APP_BASE_URL}/",
            idempotency_key=f"payment_confirmed:{payment.id}",
        )

    return {
        "id": payment.id,
        "payment_number": payment.payment_number,
        "invoice_id": payment.invoice_id,
        "customer_id": payment.customer_id,
        "amount": payment.amount,
        "payment_date": payment.payment_date.isoformat() if payment.payment_date else None,
        "payment_method": payment.payment_method,
        "transaction_reference": payment.transaction_reference,
        "notes": payment.notes
    }


@router.post("/payments/{payment_id}/proof")
def upload_payment_proof(
    payment_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Accountant"]))
):
    from app.services.storage_service import upload_bytes_to_supabase
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    raw_bytes = file.file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Empty file")
    path = f"payment_proofs/{payment.customer_id}/{payment.payment_number}_{file.filename}"
    stored_uri = upload_bytes_to_supabase(path, raw_bytes, file.content_type or "image/png")
    payment.proof_url = stored_uri or path
    db.commit()
    return {"proof_url": path}


@router.get("/payments/{payment_id}/proof")
def get_payment_proof(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff_user)
):
    from app.services.storage_service import download_bytes_from_supabase, SUPABASE_STORAGE_BUCKET
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment or not payment.proof_url:
        raise HTTPException(status_code=404, detail="Payment proof not found")
    uri = payment.proof_url if payment.proof_url.startswith("supabase://") else f"supabase://{SUPABASE_STORAGE_BUCKET}/{payment.proof_url}"
    raw_bytes, content_type = download_bytes_from_supabase(uri)
    return Response(content=raw_bytes, media_type=content_type)


@router.get("/invoices/{invoice_id}/utr-proof")
def get_invoice_utr_proof(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff_user)
):
    from app.services.storage_service import download_bytes_from_supabase, SUPABASE_STORAGE_BUCKET
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv or not inv.utr_proof_url:
        raise HTTPException(status_code=404, detail="UTR proof not found")
    uri = inv.utr_proof_url if inv.utr_proof_url.startswith("supabase://") else f"supabase://{SUPABASE_STORAGE_BUCKET}/{inv.utr_proof_url}"
    raw_bytes, content_type = download_bytes_from_supabase(uri)
    return Response(content=raw_bytes, media_type=content_type)


@router.post("/invoices/{invoice_id}/accept-utr")
def accept_invoice_utr(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Accountant"]))
):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if inv.balance_due <= 0:
        raise HTTPException(status_code=400, detail="Invoice is already paid")

    seq = (db.query(func.max(Payment.id)).scalar() or 0) + 1
    while db.query(Payment.id).filter(Payment.payment_number == f"PAY-{date.today().year}-{seq:04d}").first() is not None:
        seq += 1
    pay_number = f"PAY-{date.today().year}-{seq:04d}"

    amount = round(inv.balance_due, 2)
    payment = Payment(
        payment_number=pay_number,
        invoice_id=inv.id,
        customer_id=inv.customer_id,
        amount=amount,
        payment_date=date.today(),
        payment_method="Bank Transfer / UTR",
        transaction_reference="Client UTR Accepted",
        notes=f"UTR accepted for {inv.invoice_number}",
        proof_url=inv.utr_proof_url,
    )
    db.add(payment)
    inv.paid_amount = round(inv.paid_amount + amount, 2)
    inv.balance_due = 0.0
    inv.status = "Paid"
    inv.updated_at = datetime.utcnow()

    client_user = db.query(User).filter(User.customer_id == inv.customer_id, User.is_active == True).first()
    if client_user:
        db.add(Notification(
            user_id=client_user.id,
            title=f"Payment Confirmed: {inv.invoice_number}",
            message=f"Your UTR payment of ₹{amount:,.2f} for {inv.invoice_number} has been accepted.",
            type="Finance",
            link_url="/invoices"
        ))

    db.commit()
    db.refresh(payment)

    try:
        company_setting = db.query(CompanySetting).first()
        inv.pdf_path = generate_invoice_pdf(inv, company_setting)
        db.commit()
    except Exception:
        pass

    if inv.customer and inv.customer.email:
        send_event_email(
            db=db,
            event_type="payment_confirmed",
            recipient_email=inv.customer.email,
            subject=f"Payment Confirmed: {payment.payment_number}",
            headline="Payment Confirmation Receipt",
            body_html=(
                f"<p>Hello {inv.customer.contact_person},</p>"
                f"<p>Your UTR payment of <strong>₹{amount:,.2f}</strong> for Invoice "
                f"<strong>{inv.invoice_number}</strong> has been verified and accepted.</p>"
            ),
            cta_text="View Payment in Portal",
            cta_url=f"{APP_BASE_URL}/",
            idempotency_key=f"payment_confirmed:{payment.id}",
        )
    return {"id": inv.id, "status": inv.status, "payment_number": payment.payment_number}


@router.post("/invoices/{invoice_id}/reject-utr")
def reject_invoice_utr(
    invoice_id: int,
    payload: Optional[dict] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Accountant"]))
):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    reason = ((payload or {}).get("reason") or "UTR/screenshot could not be verified.").strip()
    inv.status = "UTR Rejected"
    inv.updated_at = datetime.utcnow()

    client_user = db.query(User).filter(User.customer_id == inv.customer_id, User.is_active == True).first()
    if client_user:
        db.add(Notification(
            user_id=client_user.id,
            title=f"UTR Rejected: {inv.invoice_number}",
            message=f"Your UTR submission for {inv.invoice_number} was rejected: {reason}. Please resubmit.",
            type="Finance",
            link_url="/invoices"
        ))
    if inv.customer and inv.customer.email:
        send_event_email(
            db=db,
            event_type="utr_rejected",
            recipient_email=inv.customer.email,
            subject=f"UTR Payment Rejected: {inv.invoice_number}",
            headline="UTR Submission Rejected — Please Resubmit",
            body_html=(
                f"<p>Hello {inv.customer.contact_person},</p>"
                f"<p>Your UTR payment submission for Invoice <strong>{inv.invoice_number}</strong> "
                f"could not be verified.</p>"
                f"<p><strong>Reason:</strong> {reason}</p>"
                f"<p>Please log in to the Client Portal and resubmit your UTR & payment screenshot.</p>"
            ),
            cta_text="Resubmit in Client Portal",
            cta_url=f"{APP_BASE_URL}/",
        )
    db.commit()
    return {"id": inv.id, "status": inv.status}

# ----------------- EXPENSES -----------------
@router.get("/expenses")
def get_expenses(
    category: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff_user)
):
    query = db.query(Expense)
    if category and category != "All":
        query = query.filter(Expense.category == category)
    
    expenses = query.order_by(desc(Expense.expense_date), desc(Expense.id)).all()
    results = []
    for exp in expenses:
        results.append({
            "id": exp.id,
            "expense_number": exp.expense_number,
            "category": exp.category,
            "amount": exp.amount,
            "expense_date": exp.expense_date.isoformat() if exp.expense_date else None,
            "description": exp.description,
            "payment_method": exp.payment_method,
            "vendor_name": exp.vendor_name,
            "created_at": exp.created_at.isoformat()
        })
    return results

@router.post("/expenses")
def create_expense(
    exp_in: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Manager", "Accountant"]))
):
    count = db.query(Expense).count() + 1
    exp_num = f"EXP-{date.today().year}-{count:04d}"

    expense = Expense(
        expense_number=exp_num,
        category=exp_in.category,
        amount=exp_in.amount,
        expense_date=exp_in.expense_date or date.today(),
        description=exp_in.description,
        payment_method=exp_in.payment_method,
        vendor_name=exp_in.vendor_name
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return {
        "id": expense.id,
        "expense_number": expense.expense_number,
        "category": expense.category,
        "amount": expense.amount,
        "expense_date": expense.expense_date.isoformat() if expense.expense_date else None,
        "description": expense.description,
        "payment_method": expense.payment_method,
        "vendor_name": expense.vendor_name
    }

@router.delete("/expenses/{exp_id}")
def delete_expense(
    exp_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Accountant"]))
):
    exp = db.query(Expense).filter(Expense.id == exp_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Expense not found")
    db.delete(exp)
    db.commit()
    return {"message": "Expense deleted successfully"}


# ----------------- PROFIT & LOSS (INCOME STATEMENT) -----------------
@router.get("/profit-and-loss")
def get_profit_and_loss(
    period: Optional[str] = Query("FY2026-27"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["Super Admin", "Administrator", "Manager", "Accountant"]))
):
    today = date.today()
    if period == "This Month":
        start_date = date(today.year, today.month, 1)
        if today.month == 12:
            end_date = date(today.year, 12, 31)
        else:
            end_date = date(today.year, today.month + 1, 1) - timedelta(days=1)
    elif period == "Last Quarter":
        start_date = today - timedelta(days=90)
        end_date = today
    elif period == "All Time":
        start_date = date(2000, 1, 1)
        end_date = date(today.year + 10, 12, 31)
    elif period == "FY2025-26":
        start_date = date(2025, 4, 1)
        end_date = date(2026, 3, 31)
    elif period == "FY2026-27":
        start_date = date(2026, 4, 1)
        end_date = date(2027, 3, 31)
    else:  # Generic FY parser or fallback
        m = re.match(r"FY(\d{4})-(\d{2,4})", period or "")
        if m:
            s_year = int(m.group(1))
            start_date = date(s_year, 4, 1)
            end_date = date(s_year + 1, 3, 31)
        else:
            cur_fy_start = today.year if today.month >= 4 else today.year - 1
            start_date = date(cur_fy_start, 4, 1)
            end_date = date(cur_fy_start + 1, 3, 31)

    # 1. Realized Revenue from Payments (strictly bounded by period)
    payments = db.query(Payment).options(
        joinedload(Payment.invoice).joinedload(Invoice.application).joinedload(ServiceApplication.category),
        joinedload(Payment.invoice).joinedload(Invoice.items)
    ).filter(
        Payment.payment_date >= start_date,
        Payment.payment_date <= end_date
    ).order_by(desc(Payment.payment_date), desc(Payment.id)).all()

    gross_revenue = sum(p.amount for p in payments)

    # Revenue by Service Category
    rev_categories_map = {}
    for p in payments:
        cat_name = "General Corporate Services"
        if p.invoice:
            if p.invoice.application and p.invoice.application.category:
                cat_name = p.invoice.application.category.name
            elif p.invoice.items and len(p.invoice.items) > 0:
                cat_name = p.invoice.items[0].description
        if cat_name not in rev_categories_map:
            rev_categories_map[cat_name] = {"amount": 0.0, "count": 0}
        rev_categories_map[cat_name]["amount"] += p.amount
        rev_categories_map[cat_name]["count"] += 1

    revenue_breakdown = []
    for cat, data in sorted(rev_categories_map.items(), key=lambda x: x[1]["amount"], reverse=True):
        pct = round((data["amount"] / gross_revenue * 100), 2) if gross_revenue > 0 else 0.0
        revenue_breakdown.append({
            "category": cat,
            "amount": round(data["amount"], 2),
            "percentage": pct,
            "count": data["count"]
        })

    # Accrual metrics from Invoices within the period
    invoices_in_period = db.query(Invoice).filter(
        Invoice.invoice_date >= start_date,
        Invoice.invoice_date <= end_date
    ).all()

    invoiced_revenue = sum(inv.grand_total for inv in invoices_in_period)
    gst_liability = sum(inv.gst_amount for inv in invoices_in_period)
    taxable_service_value = sum(max(0.0, inv.subtotal - inv.discount_amount) for inv in invoices_in_period)

    # 2. Expenses & Cost of Services (strictly bounded by period)
    expenses = db.query(Expense).filter(
        Expense.expense_date >= start_date,
        Expense.expense_date <= end_date
    ).order_by(desc(Expense.expense_date), desc(Expense.id)).all()

    total_expenses = sum(e.amount for e in expenses)

    # Direct costs: Government Fees / Challan / Direct Statutory Fees
    DIRECT_COST_CATEGORIES = {"Government Fees / Challan", "Direct Statutory Fees", "Challans & Stamp Duty"}

    direct_costs_map = {}
    opex_categories_map = {}
    cost_of_services = 0.0
    operating_expenses = 0.0

    for e in expenses:
        if e.category in DIRECT_COST_CATEGORIES:
            cost_of_services += e.amount
            if e.category not in direct_costs_map:
                direct_costs_map[e.category] = {"amount": 0.0, "count": 0}
            direct_costs_map[e.category]["amount"] += e.amount
            direct_costs_map[e.category]["count"] += 1
        else:
            operating_expenses += e.amount
            if e.category not in opex_categories_map:
                opex_categories_map[e.category] = {"amount": 0.0, "count": 0}
            opex_categories_map[e.category]["amount"] += e.amount
            opex_categories_map[e.category]["count"] += 1

    cost_of_services_breakdown = []
    for cat, data in sorted(direct_costs_map.items(), key=lambda x: x[1]["amount"], reverse=True):
        pct = round((data["amount"] / cost_of_services * 100), 2) if cost_of_services > 0 else 0.0
        cost_of_services_breakdown.append({
            "category": cat,
            "amount": round(data["amount"], 2),
            "percentage": pct,
            "count": data["count"]
        })

    operating_expenses_breakdown = []
    for cat, data in sorted(opex_categories_map.items(), key=lambda x: x[1]["amount"], reverse=True):
        pct = round((data["amount"] / operating_expenses * 100), 2) if operating_expenses > 0 else 0.0
        operating_expenses_breakdown.append({
            "category": cat,
            "amount": round(data["amount"], 2),
            "percentage": pct,
            "count": data["count"]
        })

    gross_profit = gross_revenue - cost_of_services
    gross_margin_pct = round((gross_profit / gross_revenue * 100), 2) if gross_revenue > 0 else 0.0

    operating_profit = gross_profit - operating_expenses
    operating_margin_pct = round((operating_profit / gross_revenue * 100), 2) if gross_revenue > 0 else 0.0

    net_profit = gross_revenue - total_expenses
    net_margin_pct = round((net_profit / gross_revenue * 100), 2) if gross_revenue > 0 else 0.0

    # 3. Monthly Trend
    monthly_map = {}
    for p in payments:
        if p.payment_date:
            m_key = p.payment_date.strftime("%Y-%m")
            m_lbl = p.payment_date.strftime("%b %Y")
            if m_key not in monthly_map:
                monthly_map[m_key] = {
                    "month_key": m_key,
                    "month_label": m_lbl,
                    "revenue": 0.0,
                    "direct_costs": 0.0,
                    "operating_expenses": 0.0,
                    "total_expenses": 0.0,
                    "net_profit": 0.0
                }
            monthly_map[m_key]["revenue"] += p.amount

    for e in expenses:
        if e.expense_date:
            m_key = e.expense_date.strftime("%Y-%m")
            m_lbl = e.expense_date.strftime("%b %Y")
            if m_key not in monthly_map:
                monthly_map[m_key] = {
                    "month_key": m_key,
                    "month_label": m_lbl,
                    "revenue": 0.0,
                    "direct_costs": 0.0,
                    "operating_expenses": 0.0,
                    "total_expenses": 0.0,
                    "net_profit": 0.0
                }
            if e.category in DIRECT_COST_CATEGORIES:
                monthly_map[m_key]["direct_costs"] += e.amount
            else:
                monthly_map[m_key]["operating_expenses"] += e.amount
            monthly_map[m_key]["total_expenses"] += e.amount

    monthly_trend = []
    for m_key in sorted(monthly_map.keys()):
        item = monthly_map[m_key]
        item["gross_profit"] = round(item["revenue"] - item["direct_costs"], 2)
        item["net_profit"] = round(item["revenue"] - item["total_expenses"], 2)
        item["revenue"] = round(item["revenue"], 2)
        item["direct_costs"] = round(item["direct_costs"], 2)
        item["operating_expenses"] = round(item["operating_expenses"], 2)
        item["total_expenses"] = round(item["total_expenses"], 2)
        item["net_margin_percentage"] = round((item["net_profit"] / item["revenue"] * 100), 2) if item["revenue"] > 0 else 0.0
        monthly_trend.append(item)

    recent_payments = [
        {
            "id": p.id,
            "payment_number": p.payment_number,
            "amount": p.amount,
            "payment_date": p.payment_date.isoformat() if p.payment_date else None,
            "customer_name": p.customer.company_name if p.customer else "-",
            "invoice_number": p.invoice.invoice_number if p.invoice else "-"
        }
        for p in payments[:6]
    ]

    recent_expenses = [
        {
            "id": e.id,
            "expense_number": e.expense_number,
            "category": e.category,
            "amount": e.amount,
            "expense_date": e.expense_date.isoformat() if e.expense_date else None,
            "vendor_name": e.vendor_name or "-"
        }
        for e in expenses[:6]
    ]

    return {
        "period": period,
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),
        "summary": {
            "gross_revenue": round(gross_revenue, 2),
            "invoiced_revenue": round(invoiced_revenue, 2),
            "taxable_service_value": round(taxable_service_value, 2),
            "gst_liability": round(gst_liability, 2),
            "cost_of_services": round(cost_of_services, 2),
            "gross_profit": round(gross_profit, 2),
            "gross_margin_percentage": gross_margin_pct,
            "operating_expenses": round(operating_expenses, 2),
            "operating_profit": round(operating_profit, 2),
            "operating_margin_percentage": operating_margin_pct,
            "total_expenses": round(total_expenses, 2),
            "net_profit": round(net_profit, 2),
            "net_margin_percentage": net_margin_pct
        },
        "revenue_breakdown": revenue_breakdown,
        "cost_of_services_breakdown": cost_of_services_breakdown,
        "operating_expenses_breakdown": operating_expenses_breakdown,
        "monthly_trend": monthly_trend,
        "recent_payments": recent_payments,
        "recent_expenses": recent_expenses
    }
