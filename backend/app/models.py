from datetime import datetime, date
from sqlalchemy import (
    Column, Integer, String, Float, Text, Boolean, DateTime, Date, ForeignKey, Enum, JSON
)
from sqlalchemy.orm import relationship
from app.database import Base

class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False)  # "Super Admin", "Administrator", "Manager", "Employee", "Accountant"
    description = Column(String(255), nullable=True)
    permissions = Column(JSON, default=list)  # list of permission codes e.g. ["all"] or ["crm:read", "crm:write"]

    users = relationship("User", back_populates="role")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(120), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    phone = Column(String(20), nullable=True)
    avatar_url = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    failed_login_attempts = Column(Integer, default=0)
    is_locked = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    role = relationship("Role", back_populates="users")
    employee = relationship("Employee", back_populates="user", uselist=False)
    customer = relationship("Customer", back_populates="users")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")


class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    employee_code = Column(String(20), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=True)
    first_name = Column(String(50), nullable=False)
    last_name = Column(String(50), nullable=False)
    email = Column(String(120), unique=True, index=True, nullable=False)
    phone = Column(String(20), nullable=True)
    department = Column(String(50), nullable=False)  # "Legal & Compliance", "Corporate Services", "Taxation", "Operations", "Sales"
    designation = Column(String(50), nullable=False)  # "Senior Associate", "Compliance Specialist", "Managing Partner", etc.
    joining_date = Column(Date, default=date.today)
    status = Column(String(20), default="Active")  # "Active", "Inactive", "On Leave"
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="employee")
    assigned_leads = relationship("Lead", back_populates="assigned_to")
    assigned_applications = relationship("ServiceApplication", back_populates="assigned_to")
    assigned_followups = relationship("FollowUp", back_populates="assigned_to")
    assigned_tasks = relationship("Task", back_populates="assigned_to")

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    customer_code = Column(String(20), unique=True, index=True, nullable=False)
    company_name = Column(String(150), nullable=False)
    contact_person = Column(String(100), nullable=False)
    email = Column(String(120), index=True, nullable=False)
    phone = Column(String(20), nullable=False)
    alt_phone = Column(String(20), nullable=True)
    address = Column(Text, nullable=True)
    city = Column(String(60), nullable=True)
    state = Column(String(60), nullable=True)
    pincode = Column(String(10), nullable=True)
    customer_type = Column(String(30), default="Corporate")  # "Corporate", "SME", "Individual", "Foreign Enterprise"
    pan_number = Column(String(20), nullable=True)
    gstin = Column(String(20), nullable=True)
    status = Column(String(20), default="Active")  # "Active", "Inactive"
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    applications = relationship("ServiceApplication", back_populates="customer", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="customer", cascade="all, delete-orphan")
    quotations = relationship("Quotation", back_populates="customer", cascade="all, delete-orphan")
    invoices = relationship("Invoice", back_populates="customer", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="customer", cascade="all, delete-orphan")
    followups = relationship("FollowUp", back_populates="customer", cascade="all, delete-orphan")
    users = relationship("User", back_populates="customer")


class Lead(Base):
    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, index=True)
    lead_code = Column(String(20), unique=True, index=True, nullable=False)
    contact_name = Column(String(100), nullable=False)
    company_name = Column(String(150), nullable=True)
    email = Column(String(120), index=True, nullable=False)
    phone = Column(String(20), nullable=False)
    service_interest = Column(String(100), nullable=False)
    source = Column(String(50), default="Website")  # "Website", "Referral", "Partner", "Direct Inquiry", "LinkedIn"
    estimated_value = Column(Float, default=0.0)
    status = Column(String(30), default="New")  # "New", "Contacted", "Interested", "Proposal Sent", "Converted", "Lost"
    assigned_to_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    follow_up_date = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    converted_customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    assigned_to = relationship("Employee", back_populates="assigned_leads")
    followups = relationship("FollowUp", back_populates="lead", cascade="all, delete-orphan")
    quotations = relationship("Quotation", back_populates="lead")


class FollowUp(Base):
    __tablename__ = "follow_ups"

    id = Column(Integer, primary_key=True, index=True)
    lead_id = Column(Integer, ForeignKey("leads.id"), nullable=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    service_application_id = Column(Integer, ForeignKey("service_applications.id"), nullable=True)
    scheduled_date = Column(DateTime, nullable=False)
    type = Column(String(30), default="Call")  # "Call", "Meeting", "Email", "Document Collection"
    priority = Column(String(20), default="Medium")  # "Low", "Medium", "High", "Urgent"
    notes = Column(Text, nullable=True)
    assigned_to_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    lead = relationship("Lead", back_populates="followups")
    customer = relationship("Customer", back_populates="followups")
    application = relationship("ServiceApplication", back_populates="followups")
    assigned_to = relationship("Employee", back_populates="assigned_followups")


class ServiceCategory(Base):
    __tablename__ = "service_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    code = Column(String(50), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    base_fee = Column(Float, default=0.0)
    default_turnaround_days = Column(Integer, default=7)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    applications = relationship("ServiceApplication", back_populates="category")


class ServiceApplication(Base):
    __tablename__ = "service_applications"

    id = Column(Integer, primary_key=True, index=True)
    application_number = Column(String(30), unique=True, index=True, nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    service_category_id = Column(Integer, ForeignKey("service_categories.id"), nullable=False)
    service_name = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    assigned_to_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    submission_date = Column(Date, default=date.today)
    expected_completion_date = Column(Date, nullable=True)
    actual_completion_date = Column(Date, nullable=True)
    priority = Column(String(20), default="Medium")  # "Low", "Medium", "High", "Urgent"
    status = Column(String(40), default="New")  # "New", "Documents Pending", "Under Review", "Processing", "Waiting for Approval", "Completed", "Rejected", "Cancelled"
    government_fees = Column(Float, default=0.0)
    professional_fees = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    customer = relationship("Customer", back_populates="applications")
    category = relationship("ServiceCategory", back_populates="applications")
    assigned_to = relationship("Employee", back_populates="assigned_applications")
    status_history = relationship("ApplicationStatusHistory", back_populates="application", cascade="all, delete-orphan", order_by="ApplicationStatusHistory.created_at.desc()")
    documents = relationship("Document", back_populates="application")
    followups = relationship("FollowUp", back_populates="application")
    invoices = relationship("Invoice", back_populates="application")


class ApplicationStatusHistory(Base):
    __tablename__ = "application_status_history"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("service_applications.id"), nullable=False)
    from_status = Column(String(40), nullable=True)
    to_status = Column(String(40), nullable=False)
    changed_by_name = Column(String(100), nullable=True)
    comments = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    application = relationship("ServiceApplication", back_populates="status_history")


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    document_code = Column(String(30), unique=True, index=True, nullable=False)
    title = Column(String(150), nullable=False)
    category = Column(String(50), nullable=False)  # "Identity Proof", "Address Proof", "Incorporation Cert", "MOA/AOA", "Board Resolution", "PAN/GST Document", "Application Form", "Power of Attorney", "Government Approval", "Other"
    file_path = Column(String(255), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_size = Column(Integer, default=0)
    mime_type = Column(String(100), nullable=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    application_id = Column(Integer, ForeignKey("service_applications.id"), nullable=True)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    verification_status = Column(String(30), default="Uploaded")  # "Uploaded", "Under Verification", "Verified", "Rejected", "Expired"
    expiry_date = Column(Date, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    customer = relationship("Customer", back_populates="documents")
    application = relationship("ServiceApplication", back_populates="documents")


class Quotation(Base):
    __tablename__ = "quotations"

    id = Column(Integer, primary_key=True, index=True)
    quotation_number = Column(String(30), unique=True, index=True, nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    lead_id = Column(Integer, ForeignKey("leads.id"), nullable=True)
    quotation_date = Column(Date, default=date.today)
    valid_until = Column(Date, nullable=False)
    subtotal = Column(Float, default=0.0)
    discount_amount = Column(Float, default=0.0)
    gst_rate = Column(Float, default=18.0)
    gst_amount = Column(Float, default=0.0)
    grand_total = Column(Float, default=0.0)
    status = Column(String(30), default="Draft")  # "Draft", "Sent", "Accepted", "Declined", "Expired"
    notes = Column(Text, nullable=True)
    terms_and_conditions = Column(Text, nullable=True)
    pdf_path = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    customer = relationship("Customer", back_populates="quotations")
    lead = relationship("Lead", back_populates="quotations")
    items = relationship("QuotationItem", back_populates="quotation", cascade="all, delete-orphan")


class QuotationItem(Base):
    __tablename__ = "quotation_items"

    id = Column(Integer, primary_key=True, index=True)
    quotation_id = Column(Integer, ForeignKey("quotations.id"), nullable=False)
    description = Column(String(200), nullable=False)
    service_category_id = Column(Integer, ForeignKey("service_categories.id"), nullable=True)
    quantity = Column(Integer, default=1)
    unit_price = Column(Float, default=0.0)
    discount = Column(Float, default=0.0)
    amount = Column(Float, default=0.0)

    quotation = relationship("Quotation", back_populates="items")


class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String(30), unique=True, index=True, nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    application_id = Column(Integer, ForeignKey("service_applications.id"), nullable=True)
    quotation_id = Column(Integer, ForeignKey("quotations.id"), nullable=True)
    invoice_date = Column(Date, default=date.today)
    due_date = Column(Date, nullable=False)
    subtotal = Column(Float, default=0.0)
    discount_amount = Column(Float, default=0.0)
    gst_rate = Column(Float, default=18.0)
    cgst_amount = Column(Float, default=0.0)
    sgst_amount = Column(Float, default=0.0)
    igst_amount = Column(Float, default=0.0)
    gst_amount = Column(Float, default=0.0)
    grand_total = Column(Float, default=0.0)
    paid_amount = Column(Float, default=0.0)
    balance_due = Column(Float, default=0.0)
    status = Column(String(30), default="Unpaid")  # "Draft", "Unpaid", "Partially Paid", "Paid", "Overdue", "Cancelled"
    notes = Column(Text, nullable=True)
    payment_terms = Column(Text, nullable=True)
    pdf_path = Column(String(255), nullable=True)
    utr_proof_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    customer = relationship("Customer", back_populates="invoices")
    application = relationship("ServiceApplication", back_populates="invoices")
    items = relationship("InvoiceItem", back_populates="invoice", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="invoice", cascade="all, delete-orphan")


class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=False)
    description = Column(String(200), nullable=False)
    quantity = Column(Integer, default=1)
    unit_price = Column(Float, default=0.0)
    discount = Column(Float, default=0.0)
    amount = Column(Float, default=0.0)

    invoice = relationship("Invoice", back_populates="items")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    payment_number = Column(String(30), unique=True, index=True, nullable=False)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    amount = Column(Float, nullable=False)
    payment_date = Column(Date, default=date.today)
    payment_method = Column(String(50), default="Bank Transfer / NEFT")  # "Bank Transfer / NEFT", "RTGS", "UPI", "Cheque", "Credit Card", "Cash"
    transaction_reference = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    proof_url = Column(String(500), nullable=True)
    proof_hash = Column(String(64), nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    invoice = relationship("Invoice", back_populates="payments")
    customer = relationship("Customer", back_populates="payments")


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    expense_number = Column(String(30), unique=True, index=True, nullable=False)
    category = Column(String(50), nullable=False)  # "Government Fees / Challan", "Office Rent", "Salaries", "Utilities", "Software Subscriptions", "Legal & Professional", "Marketing", "Travel & Conveyance", "Office Supplies", "Miscellaneous"
    amount = Column(Float, nullable=False)
    expense_date = Column(Date, default=date.today)
    description = Column(Text, nullable=False)
    payment_method = Column(String(50), default="Bank Transfer")  # "Bank Transfer", "UPI", "Company Card", "Petty Cash", "Cheque"
    vendor_name = Column(String(100), nullable=True)
    receipt_path = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(String(20), default="Medium")  # "Low", "Medium", "High", "Urgent"
    status = Column(String(30), default="Pending")  # "Pending", "In Progress", "Completed", "Cancelled"
    due_date = Column(DateTime, nullable=True)
    assigned_to_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    related_application_id = Column(Integer, ForeignKey("service_applications.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    assigned_to = relationship("Employee", back_populates="assigned_tasks")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(40), default="System")  # "Lead", "Application", "Document", "Payment", "Deadline", "System"
    link_url = Column(String(150), nullable=True)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="notifications")


class CompanySetting(Base):
    __tablename__ = "company_settings"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(150), default="BizFlow Corporate Services Pvt Ltd")
    legal_name = Column(String(150), default="BizFlow Corporate Services Private Limited")
    gstin = Column(String(20), default="27AAACB2234M1Z2")
    pan = Column(String(20), default="AAACB2234M")
    cin = Column(String(30), default="U74999MH2021PTC355889")
    email = Column(String(100), default="support@bizflowservices.in")
    phone = Column(String(30), default="+91 22 4987 6500")
    address = Column(Text, default="Level 8, Tower B, Peninsula Business Park, Lower Parel, Mumbai, Maharashtra 400013")
    website = Column(String(100), default="https://www.bizflowservices.in")
    default_gst_rate = Column(Float, default=18.0)
    currency_code = Column(String(10), default="INR")
    currency_symbol = Column(String(10), default="₹")
    bank_name = Column(String(100), default="HDFC Bank Ltd")
    bank_account_no = Column(String(50), default="50200049281723")
    bank_ifsc = Column(String(20), default="HDFC0000060")
    invoice_terms = Column(Text, default="1. Payment is due within 15 days of invoice date.\n2. Please quote invoice number in bank transfer reference.\n3. Late payments may attract interest at 1.5% per month.")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class EmailPreference(Base):
    __tablename__ = "email_preferences"

    id = Column(Integer, primary_key=True, index=True)
    event_type = Column(String(60), unique=True, index=True, nullable=False)
    label = Column(String(120), nullable=False)
    recipient_role = Column(String(60), nullable=False)
    is_enabled = Column(Boolean, default=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class EmailLog(Base):
    __tablename__ = "email_logs"

    id = Column(Integer, primary_key=True, index=True)
    recipient_email = Column(String(150), nullable=False, index=True)
    subject = Column(String(255), nullable=False)
    event_type = Column(String(60), nullable=False, index=True)
    idempotency_key = Column(String(180), unique=True, nullable=True, index=True)
    status = Column(String(20), default="pending", index=True)  # "pending", "sent", "failed"
    attempts = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    sent_at = Column(DateTime, nullable=True)


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    code_hash = Column(String(255), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    used = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
