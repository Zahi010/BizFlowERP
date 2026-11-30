from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.database import get_db
from app.models import Customer, Lead, ServiceApplication, Invoice, User
from app.auth import get_current_user

router = APIRouter(prefix="/api/search", tags=["Global Search"])

@router.get("")
def global_search(q: str = Query(..., min_length=1), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    pattern = f"%{q}%"
    results = {
        "customers": [],
        "leads": [],
        "applications": [],
        "invoices": []
    }

    # Customers
    custs = db.query(Customer).filter(
        or_(
            Customer.company_name.ilike(pattern),
            Customer.contact_person.ilike(pattern),
            Customer.customer_code.ilike(pattern),
            Customer.email.ilike(pattern),
            Customer.phone.ilike(pattern)
        )
    ).limit(5).all()
    for c in custs:
        results["customers"].append({
            "id": c.id,
            "title": c.company_name,
            "subtitle": f"{c.customer_code} • {c.contact_person}",
            "link": f"/crm/customers?id={c.id}"
        })

    # Leads
    leads = db.query(Lead).filter(
        or_(
            Lead.contact_name.ilike(pattern),
            Lead.company_name.ilike(pattern),
            Lead.lead_code.ilike(pattern),
            Lead.service_interest.ilike(pattern)
        )
    ).limit(5).all()
    for l in leads:
        results["leads"].append({
            "id": l.id,
            "title": l.contact_name,
            "subtitle": f"{l.lead_code} • {l.company_name or 'Individual'} • {l.service_interest}",
            "link": f"/crm/leads?id={l.id}"
        })

    # Service Applications
    apps = db.query(ServiceApplication).filter(
        or_(
            ServiceApplication.application_number.ilike(pattern),
            ServiceApplication.service_name.ilike(pattern)
        )
    ).limit(5).all()
    for a in apps:
        results["applications"].append({
            "id": a.id,
            "title": a.application_number,
            "subtitle": f"{a.service_name} • {a.customer.company_name if a.customer else ''} • {a.status}",
            "link": f"/services/applications?id={a.id}"
        })

    # Invoices
    invs = db.query(Invoice).filter(
        Invoice.invoice_number.ilike(pattern)
    ).limit(5).all()
    for inv in invs:
        results["invoices"].append({
            "id": inv.id,
            "title": inv.invoice_number,
            "subtitle": f"{inv.customer.company_name if inv.customer else ''} • ₹{inv.grand_total:,.2f} • {inv.status}",
            "link": f"/finance/invoices?id={inv.id}"
        })

    return results
