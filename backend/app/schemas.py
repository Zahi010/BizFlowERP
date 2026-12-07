from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, EmailStr, Field, field_validator

# ----------------- Auth & User -----------------
class Token(BaseModel):
    access_token: str
    token_type: str
    user: "UserResponse"

class TokenData(BaseModel):
    user_id: Optional[int] = None
    email: Optional[str] = None
    role: Optional[str] = None

class LoginRequest(BaseModel):
    email: str
    password: str

class RoleBase(BaseModel):
    name: str
    description: Optional[str] = None
    permissions: List[str] = []

class RoleResponse(RoleBase):
    id: int
    class Config:
        from_attributes = True

class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool = True
    customer_id: Optional[int] = None

class UserCreate(UserBase):
    password: str
    role_id: int

class UserResponse(UserBase):
    id: int
    role_id: int
    role: Optional[RoleResponse] = None
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Employee -----------------
class EmployeeBase(BaseModel):
    employee_code: str
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    department: str
    designation: str
    joining_date: Optional[date] = None
    status: str = "Active"

class EmployeeCreate(EmployeeBase):
    user_id: Optional[int] = None
    role_id: Optional[int] = None
    password: Optional[str] = "admin123"

class EmployeeUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    designation: Optional[str] = None
    status: Optional[str] = None

class EmployeeResponse(EmployeeBase):
    id: int
    user_id: Optional[int] = None
    full_name: str
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Customer -----------------
class CustomerBase(BaseModel):
    company_name: str
    contact_person: str
    email: str
    phone: str
    alt_phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    customer_type: str = "Corporate"
    pan_number: Optional[str] = None
    gstin: Optional[str] = None
    status: str = "Active"
    notes: Optional[str] = None

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    company_name: Optional[str] = None
    contact_person: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    alt_phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    customer_type: Optional[str] = None
    pan_number: Optional[str] = None
    gstin: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class CustomerResponse(CustomerBase):
    id: int
    customer_code: str
    created_at: datetime
    applications_count: Optional[int] = 0
    invoices_count: Optional[int] = 0
    class Config:
        from_attributes = True

# ----------------- Lead -----------------
class LeadBase(BaseModel):
    contact_name: str
    company_name: Optional[str] = None
    email: str
    phone: str
    service_interest: str
    source: str = "Website"
    estimated_value: float = 0.0
    status: str = "New"
    assigned_to_id: Optional[int] = None
    follow_up_date: Optional[datetime] = None
    notes: Optional[str] = None

class LeadCreate(LeadBase):
    pass

class LeadUpdate(BaseModel):
    contact_name: Optional[str] = None
    company_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    service_interest: Optional[str] = None
    source: Optional[str] = None
    estimated_value: Optional[float] = None
    status: Optional[str] = None
    assigned_to_id: Optional[int] = None
    follow_up_date: Optional[datetime] = None
    notes: Optional[str] = None

class LeadResponse(LeadBase):
    id: int
    lead_code: str
    converted_customer_id: Optional[int] = None
    assigned_to_name: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- FollowUp -----------------
class FollowUpBase(BaseModel):
    scheduled_date: datetime
    type: str = "Call"
    priority: str = "Medium"
    notes: Optional[str] = None
    assigned_to_id: Optional[int] = None
    lead_id: Optional[int] = None
    customer_id: Optional[int] = None
    service_application_id: Optional[int] = None

class FollowUpCreate(FollowUpBase):
    pass

class FollowUpUpdate(BaseModel):
    scheduled_date: Optional[datetime] = None
    type: Optional[str] = None
    priority: Optional[str] = None
    notes: Optional[str] = None
    assigned_to_id: Optional[int] = None
    is_completed: Optional[bool] = None

class FollowUpResponse(FollowUpBase):
    id: int
    is_completed: bool
    completed_at: Optional[datetime] = None
    assigned_to_name: Optional[str] = None
    target_name: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Service Category -----------------
class ServiceCategoryBase(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    base_fee: float = 0.0
    default_turnaround_days: int = 7
    is_active: bool = True

class ServiceCategoryCreate(ServiceCategoryBase):
    pass

class ServiceCategoryResponse(ServiceCategoryBase):
    id: int
    applications_count: Optional[int] = 0
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Service Application -----------------
class ServiceApplicationBase(BaseModel):
    customer_id: int
    service_category_id: int
    service_name: str
    description: Optional[str] = None
    assigned_to_id: Optional[int] = None
    submission_date: Optional[date] = None
    expected_completion_date: Optional[date] = None
    priority: str = "Medium"
    status: str = "New"
    government_fees: float = 0.0
    professional_fees: float = 0.0
    notes: Optional[str] = None

    @field_validator("submission_date", "expected_completion_date", mode="before")
    def parse_optional_dates(cls, v):
        if v == "" or v is None:
            return None
        return v

class ServiceApplicationCreate(ServiceApplicationBase):
    pass

class ServiceApplicationUpdate(BaseModel):
    service_name: Optional[str] = None
    description: Optional[str] = None
    assigned_to_id: Optional[int] = None
    expected_completion_date: Optional[date] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    government_fees: Optional[float] = None
    professional_fees: Optional[float] = None
    notes: Optional[str] = None
    status_comment: Optional[str] = None

    @field_validator("expected_completion_date", mode="before")
    def parse_optional_completion_date(cls, v):
        if v == "" or v is None:
            return None
        return v

class ApplicationStatusHistoryResponse(BaseModel):
    id: int
    application_id: int
    from_status: Optional[str] = None
    to_status: str
    changed_by_name: Optional[str] = None
    comments: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

class ServiceApplicationResponse(ServiceApplicationBase):
    id: int
    application_number: str
    actual_completion_date: Optional[date] = None
    customer_name: Optional[str] = None
    customer_company: Optional[str] = None
    category_name: Optional[str] = None
    assigned_to_name: Optional[str] = None
    documents_count: Optional[int] = 0
    status_history: List[ApplicationStatusHistoryResponse] = []
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Document -----------------
class DocumentBase(BaseModel):
    title: str
    category: str
    customer_id: Optional[int] = None
    application_id: Optional[int] = None
    verification_status: str = "Uploaded"
    expiry_date: Optional[date] = None
    notes: Optional[str] = None

class DocumentCreate(DocumentBase):
    pass

class DocumentUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    verification_status: Optional[str] = None
    expiry_date: Optional[date] = None
    notes: Optional[str] = None

class DocumentResponse(DocumentBase):
    id: int
    document_code: str
    file_name: str
    file_size: int
    mime_type: Optional[str] = None
    customer_name: Optional[str] = None
    application_number: Optional[str] = None
    download_url: Optional[str] = None
    is_expiring_soon: Optional[bool] = False
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Quotations -----------------
class QuotationItemBase(BaseModel):
    description: str
    service_category_id: Optional[int] = None
    quantity: int = 1
    unit_price: float = 0.0
    discount: float = 0.0

class QuotationItemResponse(QuotationItemBase):
    id: int
    amount: float
    class Config:
        from_attributes = True

class QuotationBase(BaseModel):
    customer_id: int
    lead_id: Optional[int] = None
    quotation_date: Optional[date] = None
    valid_until: date
    discount_amount: float = 0.0
    gst_rate: float = 18.0
    status: str = "Draft"
    notes: Optional[str] = None
    terms_and_conditions: Optional[str] = None

class QuotationCreate(QuotationBase):
    items: List[QuotationItemBase]

class QuotationResponse(QuotationBase):
    id: int
    quotation_number: str
    customer_name: Optional[str] = None
    subtotal: float
    gst_amount: float
    grand_total: float
    pdf_url: Optional[str] = None
    items: List[QuotationItemResponse] = []
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Invoices -----------------
class InvoiceItemBase(BaseModel):
    description: str
    quantity: int = 1
    unit_price: float = 0.0
    discount: float = 0.0

class InvoiceItemResponse(InvoiceItemBase):
    id: int
    amount: float
    class Config:
        from_attributes = True

class InvoiceBase(BaseModel):
    customer_id: int
    application_id: Optional[int] = None
    quotation_id: Optional[int] = None
    invoice_date: Optional[date] = None
    due_date: date
    discount_amount: float = 0.0
    gst_rate: float = 18.0
    status: str = "Unpaid"
    notes: Optional[str] = None
    payment_terms: Optional[str] = None

class InvoiceCreate(InvoiceBase):
    items: List[InvoiceItemBase]

class InvoiceResponse(InvoiceBase):
    id: int
    invoice_number: str
    customer_name: Optional[str] = None
    customer_gstin: Optional[str] = None
    customer_email: Optional[str] = None
    application_number: Optional[str] = None
    subtotal: float
    cgst_amount: float
    sgst_amount: float
    igst_amount: float
    gst_amount: float
    grand_total: float
    paid_amount: float
    balance_due: float
    pdf_url: Optional[str] = None
    items: List[InvoiceItemResponse] = []
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Payment -----------------
class PaymentBase(BaseModel):
    invoice_id: int
    amount: float
    payment_date: Optional[date] = None
    payment_method: str = "Bank Transfer / NEFT"
    transaction_reference: Optional[str] = None
    notes: Optional[str] = None

class PaymentCreate(PaymentBase):
    pass

class PaymentResponse(PaymentBase):
    id: int
    payment_number: str
    customer_id: int
    customer_name: Optional[str] = None
    invoice_number: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Expense -----------------
class ExpenseBase(BaseModel):
    category: str
    amount: float
    expense_date: Optional[date] = None
    description: str
    payment_method: str = "Bank Transfer"
    vendor_name: Optional[str] = None

class ExpenseCreate(ExpenseBase):
    pass

class ExpenseResponse(ExpenseBase):
    id: int
    expense_number: str
    receipt_url: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Task -----------------
class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    priority: str = "Medium"
    status: str = "Pending"
    due_date: Optional[datetime] = None
    assigned_to_id: Optional[int] = None
    related_application_id: Optional[int] = None

class TaskCreate(TaskBase):
    pass

class TaskResponse(TaskBase):
    id: int
    assigned_to_name: Optional[str] = None
    application_number: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Notification -----------------
class NotificationResponse(BaseModel):
    id: int
    title: str
    message: str
    type: str
    link_url: Optional[str] = None
    is_read: bool
    created_at: datetime
    class Config:
        from_attributes = True

# ----------------- Company Setting -----------------
class CompanySettingBase(BaseModel):
    company_name: str
    legal_name: str
    gstin: str
    pan: str
    cin: Optional[str] = None
    email: str
    phone: str
    address: str
    website: Optional[str] = None
    default_gst_rate: float = 18.0
    currency_code: str = "INR"
    currency_symbol: str = "₹"
    bank_name: Optional[str] = None
    bank_account_no: Optional[str] = None
    bank_ifsc: Optional[str] = None
    invoice_terms: Optional[str] = None

class CompanySettingUpdate(BaseModel):
    company_name: Optional[str] = None
    legal_name: Optional[str] = None
    gstin: Optional[str] = None
    pan: Optional[str] = None
    cin: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    website: Optional[str] = None
    default_gst_rate: Optional[float] = None
    bank_name: Optional[str] = None
    bank_account_no: Optional[str] = None
    bank_ifsc: Optional[str] = None
    invoice_terms: Optional[str] = None

class CompanySettingResponse(CompanySettingBase):
    id: int
    class Config:
        from_attributes = True
