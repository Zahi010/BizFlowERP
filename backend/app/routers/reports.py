from datetime import datetime, date, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, or_
from app.database import get_db
from app.models import (
    Customer, Lead, ServiceApplication, Invoice, Payment, Expense, Employee, ServiceCategory, User
)
from app.auth import get_current_user, require_staff_user

router = APIRouter(prefix="/api/reports", tags=["Reports"], dependencies=[Depends(require_staff_user)])

@router.get("/analytics")
def get_reports_analytics(
    period: Optional[str] = Query("FY2026-27"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = date.today()

    if period == "This Month":
        start_date = date(today.year, today.month, 1)
        if today.month == 12:
            end_date = date(today.year + 1, 1, 1)
        else:
            end_date = date(today.year, today.month + 1, 1)
    elif period == "Last Quarter":
        start_date = today - timedelta(days=90)
        end_date = today + timedelta(days=1)
    else:
        start_date = date(today.year if today.month >= 4 else today.year - 1, 4, 1)
        end_date = date(today.year + 1 if today.month >= 4 else today.year, 3, 31)

    is_consultant = bool(current_user.role and current_user.role.name == "Consultant")
    emp_id = (current_user.employee.id if current_user.employee else -1) if is_consultant else None

    # 1. Lead Conversion Funnel
    lead_stages = ["New", "Contacted", "Interested", "Proposal Sent", "Converted", "Lost"]
    stage_counts = {s: 0 for s in lead_stages}
    lead_q = db.query(Lead.status, func.count(Lead.id))
    if is_consultant:
        lead_q = lead_q.filter(Lead.assigned_to_id == emp_id)
    leads_grouped = lead_q.group_by(Lead.status).all()
    for s, c in leads_grouped:
        if s in stage_counts:
            stage_counts[s] = c
    
    conversion_funnel = [{"stage": s, "count": stage_counts[s]} for s in lead_stages]
    total_leads = sum(stage_counts.values()) or 1
    conversion_rate = round((stage_counts["Converted"] / total_leads) * 100, 1)

    # Leads by Source
    src_q = db.query(Lead.source, func.count(Lead.id))
    if is_consultant:
        src_q = src_q.filter(Lead.assigned_to_id == emp_id)
    sources_grouped = src_q.group_by(Lead.source).all()
    leads_by_source = [{"source": s or "Direct", "count": c} for s, c in sources_grouped]

    # 2. Service Applications by Category
    if is_consultant:
        cats_grouped = db.query(
            ServiceCategory.name, func.count(ServiceApplication.id)
        ).join(ServiceApplication, ServiceApplication.service_category_id == ServiceCategory.id
        ).filter(ServiceApplication.assigned_to_id == emp_id).group_by(ServiceCategory.name).all()
    else:
        cats_grouped = db.query(
            ServiceCategory.name, func.count(ServiceApplication.id)
        ).join(ServiceApplication, ServiceApplication.service_category_id == ServiceCategory.id, isouter=True
        ).group_by(ServiceCategory.name).all()
    applications_by_category = [{"category": name, "count": cnt} for name, cnt in cats_grouped]

    # 3. Customer Growth (period-adaptive)
    customer_growth = []
    if period == "This Month":
        for week_idx in range(4):
            w_start = start_date + timedelta(days=week_idx * 7)
            w_end = min(end_date, w_start + timedelta(days=7))
            w_label = f"Wk {week_idx + 1} ({w_start.strftime('%d %b')})"
            cnt = db.query(Customer).filter(
                Customer.created_at >= datetime.combine(w_start, datetime.min.time()),
                Customer.created_at < datetime.combine(w_end, datetime.min.time())
            ).count()
            customer_growth.append({"month": w_label, "new_customers": cnt})
    else:
        num_months = 3 if period == "Last Quarter" else 6
        for i in range(num_months - 1, -1, -1):
            m_date = today.replace(day=1) - timedelta(days=i * 30)
            label = m_date.strftime("%b %Y")
            m_start = date(m_date.year, m_date.month, 1)
            if m_date.month == 12:
                m_end = date(m_date.year + 1, 1, 1)
            else:
                m_end = date(m_date.year, m_date.month + 1, 1)
            
            cnt = db.query(Customer).filter(
                Customer.created_at >= datetime.combine(m_start, datetime.min.time()),
                Customer.created_at < datetime.combine(m_end, datetime.min.time())
            ).count()
            customer_growth.append({"month": label, "new_customers": cnt})

    # Customers by Type
    type_grouped = db.query(Customer.customer_type, func.count(Customer.id)).group_by(Customer.customer_type).all()
    customers_by_type = [{"type": t or "Corporate", "count": c} for t, c in type_grouped]

    # 4. Employee Workload
    emp_q = db.query(Employee).filter(Employee.status == "Active")
    if is_consultant:
        emp_q = emp_q.filter(Employee.id == emp_id)
    employees = emp_q.all()
    employee_workload = []
    for emp in employees:
        active_cnt = db.query(ServiceApplication).filter(
            ServiceApplication.assigned_to_id == emp.id,
            ServiceApplication.status.notin_(["Completed", "Cancelled", "Rejected"])
        ).count()
        completed_cnt = db.query(ServiceApplication).filter(
            ServiceApplication.assigned_to_id == emp.id,
            ServiceApplication.status == "Completed"
        ).count()
        employee_workload.append({
            "employee": emp.full_name,
            "department": emp.department,
            "active_applications": active_cnt,
            "completed_applications": completed_cnt
        })

    # 5. Outstanding Invoices Aging (Scoped to assigned applications for Consultant)
    aging_q = db.query(Invoice).filter(Invoice.balance_due > 0)
    if is_consultant:
        assigned_app_ids = db.query(ServiceApplication.id).filter(ServiceApplication.assigned_to_id == emp_id)
        aging_q = aging_q.filter(Invoice.application_id.in_(assigned_app_ids))
    all_unpaid = aging_q.all()
    aging_0_30 = 0.0
    aging_31_60 = 0.0
    aging_60_plus = 0.0
    for inv in all_unpaid:
        if inv.due_date:
            days_over = (today - inv.due_date).days
            if days_over <= 0 or days_over <= 30:
                aging_0_30 += inv.balance_due
            elif days_over <= 60:
                aging_31_60 += inv.balance_due
            else:
                aging_60_plus += inv.balance_due
        else:
            aging_0_30 += inv.balance_due

    invoice_aging = [
        {"bracket": "Current (0-30 days)", "amount": round(aging_0_30, 2)},
        {"bracket": "31-60 days", "amount": round(aging_31_60, 2)},
        {"bracket": "60+ days Overdue", "amount": round(aging_60_plus, 2)},
    ]

    # 6. Expenses by Category (Hidden for Consultant)
    if is_consultant:
        expenses_by_category = []
        payment_methods_breakdown = []
    else:
        exp_q = db.query(Expense.category, func.sum(Expense.amount)).filter(Expense.expense_date >= start_date).group_by(Expense.category).all()
        if not exp_q:
            exp_q = db.query(Expense.category, func.sum(Expense.amount)).group_by(Expense.category).all()
        expenses_by_category = [{"category": cat, "amount": round(amt, 2)} for cat, amt in exp_q]

        # 7. Payment Methods Breakdown (period filtered with lifetime fallback)
        pay_q = db.query(Payment.payment_method, func.sum(Payment.amount)).filter(Payment.payment_date >= start_date).group_by(Payment.payment_method).all()
        if not pay_q:
            pay_q = db.query(Payment.payment_method, func.sum(Payment.amount)).group_by(Payment.payment_method).all()
        payment_methods_breakdown = [{"method": m or "Other", "amount": round(a, 2)} for m, a in pay_q]

    return {
        "conversion_funnel": conversion_funnel,
        "conversion_rate": conversion_rate,
        "leads_by_source": leads_by_source,
        "applications_by_category": applications_by_category,
        "customer_growth": customer_growth,
        "customers_by_type": customers_by_type,
        "employee_workload": employee_workload,
        "invoice_aging": invoice_aging,
        "expenses_by_category": expenses_by_category,
        "payment_methods_breakdown": payment_methods_breakdown,
        "period": period
    }
