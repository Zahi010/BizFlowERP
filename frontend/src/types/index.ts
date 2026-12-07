export interface User {
  id: number;
  email: string;
  full_name: string;
  phone?: string;
  role_id: number;
  role?: {
    id: number;
    name: string;
    description?: string;
    permissions: string[];
  };
  is_active: boolean;
}

export interface DemoUser {
  id: number;
  email: string;
  full_name: string;
  role: string;
  department: string;
}

export interface Customer {
  id: number;
  customer_code: string;
  company_name: string;
  contact_person: string;
  email: string;
  phone: string;
  alt_phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  customer_type: string;
  pan_number?: string;
  gstin?: string;
  status: string;
  notes?: string;
  applications_count?: number;
  invoices_count?: number;
  created_at: string;
}

export interface Lead {
  id: number;
  lead_code: string;
  contact_name: string;
  company_name?: string;
  email: string;
  phone: string;
  service_interest: string;
  source: string;
  estimated_value: number;
  status: string;
  assigned_to_id?: number;
  assigned_to_name?: string;
  follow_up_date?: string;
  notes?: string;
  converted_customer_id?: number;
  created_at: string;
}

export interface FollowUp {
  id: number;
  scheduled_date: string;
  type: string;
  priority: string;
  notes?: string;
  is_completed: boolean;
  completed_at?: string;
  assigned_to_id?: number;
  assigned_to_name?: string;
  lead_id?: number;
  customer_id?: number;
  target_name?: string;
  created_at: string;
}

export interface ServiceCategory {
  id: number;
  name: string;
  code: string;
  description?: string;
  base_fee: number;
  default_turnaround_days: number;
  is_active: boolean;
  applications_count?: number;
}

export interface ApplicationStatusHistory {
  id: number;
  from_status?: string;
  to_status: string;
  changed_by_name?: string;
  comments?: string;
  created_at: string;
}

export interface ServiceApplication {
  id: number;
  application_number: string;
  customer_id: number;
  customer_name?: string;
  customer_company?: string;
  service_category_id: number;
  category_name?: string;
  service_name: string;
  description?: string;
  assigned_to_id?: number;
  assigned_to_name?: string;
  submission_date?: string;
  expected_completion_date?: string;
  actual_completion_date?: string;
  priority: string;
  status: string;
  government_fees: number;
  professional_fees: number;
  notes?: string;
  documents_count?: number;
  created_at: string;
}

export interface DocumentItem {
  id: number;
  document_code: string;
  title: string;
  category: string;
  file_name: string;
  file_size: number;
  mime_type?: string;
  customer_id?: number;
  customer_name?: string;
  application_id?: number;
  application_number?: string;
  verification_status: string;
  expiry_date?: string;
  is_expiring_soon?: boolean;
  notes?: string;
  created_at: string;
}

export interface InvoiceItem {
  id?: number;
  description: string;
  quantity: number;
  unit_price: number;
  discount: number;
  amount?: number;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  customer_id: number;
  customer_name?: string;
  application_number?: string;
  invoice_date?: string;
  due_date: string;
  subtotal: number;
  discount_amount: number;
  gst_rate: number;
  cgst_amount?: number;
  sgst_amount?: number;
  igst_amount?: number;
  gst_amount: number;
  grand_total: number;
  paid_amount: number;
  balance_due: number;
  status: string;
  items_count?: number;
  pdf_available?: boolean;
  created_at: string;
  items?: InvoiceItem[];
}

export interface QuotationItem {
  id?: number;
  description: string;
  service_category_id?: number;
  quantity: number;
  unit_price: number;
  discount: number;
  amount?: number;
}

export interface Quotation {
  id: number;
  quotation_number: string;
  customer_id: number;
  customer_name?: string;
  quotation_date?: string;
  valid_until: string;
  subtotal: number;
  discount_amount: number;
  gst_rate: number;
  gst_amount: number;
  grand_total: number;
  status: string;
  notes?: string;
  items_count?: number;
  pdf_available?: boolean;
  created_at: string;
  items?: QuotationItem[];
}

export interface Payment {
  id: number;
  payment_number: string;
  invoice_id: number;
  invoice_number?: string;
  customer_id: number;
  customer_name?: string;
  amount: number;
  payment_date?: string;
  payment_method: string;
  transaction_reference?: string;
  notes?: string;
  created_at: string;
}

export interface Expense {
  id: number;
  expense_number: string;
  category: string;
  amount: number;
  expense_date?: string;
  description: string;
  payment_method: string;
  vendor_name?: string;
  created_at: string;
}

export interface Employee {
  id: number;
  employee_code: string;
  user_id?: number;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone?: string;
  department: string;
  designation: string;
  joining_date?: string;
  status: string;
  role?: string;
  role_name?: string;
  active_applications_count?: number;
  assigned_tasks_count?: number;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  priority: string;
  status: string;
  due_date?: string;
  assigned_to_id?: number;
  assigned_to_name?: string;
  related_application_id?: number;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  link_url?: string;
  is_read: boolean;
  created_at: string;
}

export interface CompanySetting {
  id: number;
  company_name: string;
  legal_name: string;
  gstin: string;
  pan: string;
  cin?: string;
  email: string;
  phone: string;
  address: string;
  website?: string;
  default_gst_rate: number;
  currency_code: string;
  currency_symbol: string;
  bank_name?: string;
  bank_account_no?: string;
  bank_ifsc?: string;
  invoice_terms?: string;
}

export interface PLSummary {
  gross_revenue: number;
  invoiced_revenue: number;
  taxable_service_value: number;
  gst_liability: number;
  cost_of_services: number;
  gross_profit: number;
  gross_margin_percentage: number;
  operating_expenses: number;
  operating_profit: number;
  operating_margin_percentage: number;
  total_expenses: number;
  net_profit: number;
  net_margin_percentage: number;
}

export interface PLBreakdownItem {
  category: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface PLMonthlyTrendItem {
  month_key: string;
  month_label: string;
  revenue: number;
  direct_costs: number;
  gross_profit: number;
  operating_expenses: number;
  total_expenses: number;
  net_profit: number;
  net_margin_percentage: number;
}

export interface ProfitAndLossData {
  period: string;
  start_date: string;
  end_date: string;
  summary: PLSummary;
  revenue_breakdown: PLBreakdownItem[];
  cost_of_services_breakdown: PLBreakdownItem[];
  operating_expenses_breakdown: PLBreakdownItem[];
  monthly_trend: PLMonthlyTrendItem[];
  recent_payments: {
    id: number;
    payment_number: string;
    amount: number;
    payment_date?: string;
    customer_name: string;
    invoice_number: string;
  }[];
  recent_expenses: {
    id: number;
    expense_number: string;
    category: string;
    amount: number;
    expense_date?: string;
    vendor_name: string;
  }[];
}
