from datetime import datetime, timedelta, date
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, desc
from app.database import get_db
from app.models import (
    Customer, Lead, ServiceApplication, Invoice, Payment, Expense, Task, FollowUp, Employee, User
)
from app.auth import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get("/stats")
def get_dashboard_stats(
    period: Optional[str] = Query("FY2025-26"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = date.today()

    # Determine date range according to period
    if period == "This Month":
        start_date = date(today.year, today.month, 1)
        if today.month == 12:
            end_date = date(today.year + 1, 1, 1)
        else:
            end_date = date(today.year, today.month + 1, 1)
        months_window = 1
    elif period == "Last Quarter":
        start_date = today - timedelta(days=90)
        end_date = today + timedelta(days=1)
        months_window = 3
    else:  # "FY2025-26" or fiscal year
        start_date = date(today.year if today.month >= 4 else today.year - 1, 4, 1)
        end_date = date(today.year + 1 if today.month >= 4 else today.year, 3, 31)
        months_window = 6

    # 1. Total Customers
    total_customers = db.query(Customer).count()

    # 2. Total Active Leads (status not Converted or Lost)
    active_leads = db.query(Lead).filter(Lead.status.notin_(["Converted", "Lost"])).count()

    # 3. Service Applications Status Breakdown (derives active & completed counts in one single query)
    app_status_counts = db.query(
        ServiceApplication.status, func.count(ServiceApplication.id)
    ).group_by(ServiceApplication.status).all()
    status_distribution = [{"name": s, "count": c} for s, c in app_status_counts]
    completed_applications = sum(c for s, c in app_status_counts if s == "Completed")
    active_applications = sum(c for s, c in app_status_counts if s not in ["Completed", "Cancelled", "Rejected"])

    # 4. Pending Payments (sum of balance_due on Invoices)
    pending_payments_val = db.query(func.coalesce(func.sum(Invoice.balance_due), 0.0)).filter(
        Invoice.status.in_(["Unpaid", "Partially Paid", "Overdue"])
    ).scalar()

    # 6. Total Revenue (sum of recorded payments according to period)
    if period == "This Month":
        total_revenue_val = db.query(func.coalesce(func.sum(Payment.amount), 0.0)).filter(
            Payment.payment_date >= start_date, Payment.payment_date < end_date
        ).scalar()
        total_expenses_val = db.query(func.coalesce(func.sum(Expense.amount), 0.0)).filter(
            Expense.expense_date >= start_date, Expense.expense_date < end_date
        ).scalar()
    elif period == "Last Quarter":
        total_revenue_val = db.query(func.coalesce(func.sum(Payment.amount), 0.0)).filter(
            Payment.payment_date >= start_date, Payment.payment_date <= end_date
        ).scalar()
        total_expenses_val = db.query(func.coalesce(func.sum(Expense.amount), 0.0)).filter(
            Expense.expense_date >= start_date, Expense.expense_date <= end_date
        ).scalar()
    else:
        total_revenue_val = db.query(func.coalesce(func.sum(Payment.amount), 0.0)).filter(
            Payment.payment_date >= start_date
        ).scalar()
        total_expenses_val = db.query(func.coalesce(func.sum(Expense.amount), 0.0)).filter(
            Expense.expense_date >= start_date
        ).scalar()
        if total_revenue_val == 0.0:
            total_revenue_val = db.query(func.coalesce(func.sum(Payment.amount), 0.0)).scalar()
        if total_expenses_val == 0.0:
            total_expenses_val = db.query(func.coalesce(func.sum(Expense.amount), 0.0)).scalar()

    # 9. Revenue Overview Chart Data (period-adaptive)
    revenue_chart = []
    if period == "This Month":
        # Bulk query month payments & expenses in 2 queries instead of 8 queries
        month_payments = db.query(Payment.payment_date, Payment.amount).filter(
            Payment.payment_date >= start_date, Payment.payment_date < end_date
        ).all()
        month_expenses = db.query(Expense.expense_date, Expense.amount).filter(
            Expense.expense_date >= start_date, Expense.expense_date < end_date
        ).all()

        for week_idx in range(4):
            w_start = start_date + timedelta(days=week_idx * 7)
            w_end = min(end_date, w_start + timedelta(days=7))
            w_label = f"Wk {week_idx + 1} ({w_start.strftime('%d %b')})"
            rev = sum(p.amount for p in month_payments if p.payment_date and w_start <= p.payment_date < w_end)
            exp = sum(e.amount for e in month_expenses if e.expense_date and w_start <= e.expense_date < w_end)
            revenue_chart.append({
                "month": w_label,
                "revenue": round(rev, 2),
                "expenses": round(exp, 2),
                "net": round(rev - exp, 2)
            })
    else:
        num_months = 3 if period == "Last Quarter" else 6
        # Compute month windows
        month_windows = []
        for i in range(num_months - 1, -1, -1):
            month_date = today.replace(day=1) - timedelta(days=i * 30)
            month_label = month_date.strftime("%b %Y")
            m_start = date(month_date.year, month_date.month, 1)
            if month_date.month == 12:
                m_end = date(month_date.year + 1, 1, 1)
            else:
                m_end = date(month_date.year, month_date.month + 1, 1)
            month_windows.append((month_label, m_start, m_end))

        earliest_start = month_windows[0][1] if month_windows else start_date
        # Bulk query payments & expenses in 2 queries instead of 2 * num_months queries
        chart_payments = db.query(Payment.payment_date, Payment.amount).filter(
            Payment.payment_date >= earliest_start
        ).all()
        chart_expenses = db.query(Expense.expense_date, Expense.amount).filter(
            Expense.expense_date >= earliest_start
        ).all()

        for month_label, m_start, m_end in month_windows:
            rev = sum(p.amount for p in chart_payments if p.payment_date and m_start <= p.payment_date < m_end)
            exp = sum(e.amount for e in chart_expenses if e.expense_date and m_start <= e.expense_date < m_end)
            revenue_chart.append({
                "month": month_label,
                "revenue": round(rev, 2),
                "expenses": round(exp, 2),
                "net": round(rev - exp, 2)
            })

    # 10. Recent Customers
    recent_customers = db.query(Customer).order_by(desc(Customer.created_at)).limit(5).all()
    recent_customers_data = [
        {
            "id": c.id,
            "customer_code": c.customer_code,
            "company_name": c.company_name,
            "contact_person": c.contact_person,
            "email": c.email,
            "customer_type": c.customer_type,
            "created_at": c.created_at.strftime("%d %b %Y")
        } for c in recent_customers
    ]

    # 11. Recent Transactions (Payments)
    recent_payments = db.query(Payment).options(
        joinedload(Payment.invoice),
        joinedload(Payment.customer)
    ).order_by(desc(Payment.payment_date), desc(Payment.id)).limit(5).all()
    recent_payments_data = [
        {
            "id": p.id,
            "payment_number": p.payment_number,
            "invoice_number": p.invoice.invoice_number if p.invoice else "-",
            "customer_name": p.customer.company_name if p.customer else "-",
            "amount": p.amount,
            "payment_method": p.payment_method,
            "payment_date": p.payment_date.strftime("%d %b %Y") if p.payment_date else "-"
        } for p in recent_payments
    ]

    # 12. Pending Tasks
    pending_tasks = db.query(Task).options(
        joinedload(Task.assigned_to)
    ).filter(Task.status.in_(["Pending", "In Progress"])).order_by(Task.due_date.asc()).limit(5).all()
    pending_tasks_data = [
        {
            "id": t.id,
            "title": t.title,
            "priority": t.priority,
            "status": t.status,
            "due_date": t.due_date.strftime("%d %b %Y") if t.due_date else "-",
            "assigned_to": t.assigned_to.full_name if t.assigned_to else "Unassigned"
        } for t in pending_tasks
    ]

    # 13. Upcoming Deadlines (Applications due within next 14 days)
    upcoming_apps = db.query(ServiceApplication).options(
        joinedload(ServiceApplication.customer)
    ).filter(
        ServiceApplication.status.notin_(["Completed", "Cancelled", "Rejected"]),
        ServiceApplication.expected_completion_date != None
    ).order_by(ServiceApplication.expected_completion_date.asc()).limit(5).all()
    
    upcoming_deadlines_data = [
        {
            "id": a.id,
            "application_number": a.application_number,
            "service_name": a.service_name,
            "customer_name": a.customer.company_name if a.customer else "-",
            "expected_completion_date": a.expected_completion_date.strftime("%d %b %Y") if a.expected_completion_date else "-",
            "priority": a.priority,
            "status": a.status
        } for a in upcoming_apps
    ]

    # 14. Upcoming Follow-ups
    upcoming_followups = db.query(FollowUp).options(
        joinedload(FollowUp.customer),
        joinedload(FollowUp.lead),
        joinedload(FollowUp.assigned_to)
    ).filter(
        FollowUp.is_completed == False
    ).order_by(FollowUp.scheduled_date.asc()).limit(5).all()
    
    upcoming_followups_data = [
        {
            "id": f.id,
            "type": f.type,
            "priority": f.priority,
            "target": f.customer.company_name if f.customer else (f.lead.company_name or f.lead.contact_name if f.lead else "General"),
            "notes": f.notes,
            "scheduled_date": f.scheduled_date.strftime("%d %b %Y, %I:%M %p") if f.scheduled_date else "-",
            "assigned_to": f.assigned_to.full_name if f.assigned_to else "Unassigned"
        } for f in upcoming_followups
    ]

    return {
        "kpis": {
            "total_customers": total_customers,
            "active_leads": active_leads,
            "active_applications": active_applications,
            "completed_applications": completed_applications,
            "pending_payments": round(pending_payments_val, 2),
            "total_revenue": round(total_revenue_val, 2),
            "total_expenses": round(total_expenses_val, 2),
        },
        "status_distribution": status_distribution,
        "revenue_chart": revenue_chart,
        "recent_customers": recent_customers_data,
        "recent_payments": recent_payments_data,
        "pending_tasks": pending_tasks_data,
        "upcoming_deadlines": upcoming_deadlines_data,
        "upcoming_followups": upcoming_followups_data
    }
