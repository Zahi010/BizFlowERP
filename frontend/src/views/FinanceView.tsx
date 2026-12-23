import React, { useState, useEffect } from 'react';
import {
  Receipt,
  FileText,
  DollarSign,
  TrendingDown,
  TrendingUp,
  Plus,
  Search,
  Download,
  Filter,
  Trash2,
  Calendar,
  Building,
  CheckCircle,
  Clock,
  AlertCircle,
  ExternalLink,
  CreditCard,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Printer,
  RefreshCw,
  Scale,
  PieChart,
} from 'lucide-react';
import { financeApi, crmApi, servicesApi, downloadFileBlob, default as api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Invoice, Quotation, Payment, Expense, Customer, ServiceApplication, ProfitAndLossData } from '../types';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { TableSkeleton } from '../components/common/TableSkeleton';

interface FinanceViewProps {
  initialSubTab?: 'quotations' | 'invoices' | 'payments' | 'expenses' | 'pl';
  initialInvoiceId?: number;
}

export const FinanceView: React.FC<FinanceViewProps> = ({
  initialSubTab = 'invoices',
  initialInvoiceId,
}) => {
  const { user } = useAuth();
  const isConsultant = user?.role?.name === 'Consultant';
  const canMutateFinance = ['Administrator', 'Accountant'].includes(user?.role?.name || '');
  const canDeleteInvoice = ['Super Admin', 'Administrator'].includes(user?.role?.name || '');
  const [activeTab, setActiveTab] = useState<'quotations' | 'invoices' | 'payments' | 'expenses' | 'pl'>(
    initialSubTab
  );
  const [isLoading, setIsLoading] = useState(true);

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [applications, setApplications] = useState<ServiceApplication[]>([]);

  // Profit & Loss State
  const [plData, setPlData] = useState<ProfitAndLossData | null>(null);
  const [plPeriod, setPlPeriod] = useState<string>('FY2026-27');
  const [plLoading, setPlLoading] = useState<boolean>(false);

  // Search & Filters
  const [search, setSearch] = useState('');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('All');
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState('All');

  // Modals
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isQuotationModalOpen, setIsQuotationModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);

  // Line Items Form State for Invoices / Quotations
  const [invoiceForm, setInvoiceForm] = useState({
    customer_id: 1,
    application_id: undefined as number | undefined,
    invoice_date: new Date().toISOString().slice(0, 10),
    due_date: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    discount_amount: 0,
    gst_rate: 18,
    status: 'Unpaid',
    notes: 'Thank you for choosing BizFlow Corporate Services.',
    payment_terms: 'Payment due strictly within 15 calendar days.',
    items: [
      {
        description: 'Private Limited SPICe+ Incorporation Professional Charges',
        quantity: 1,
        unit_price: 18000,
        discount: 0,
      },
    ],
  });

  const [quotationForm, setQuotationForm] = useState({
    customer_id: 1,
    quotation_date: new Date().toISOString().slice(0, 10),
    valid_until: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    discount_amount: 0,
    gst_rate: 18,
    status: 'Sent',
    notes: 'Formal proposal for corporate secretarial compliance.',
    terms_and_conditions: '50% advance retainer payable upon acceptance.',
    items: [
      {
        description: 'Annual Compliance & ROC Filing Secretarial Package',
        quantity: 1,
        unit_price: 35000,
        discount: 0,
      },
    ],
  });

  const [paymentForm, setPaymentForm] = useState({
    invoice_id: 1,
    amount: 10000,
    payment_date: new Date().toISOString().slice(0, 10),
    payment_method: 'Bank Transfer / NEFT',
    transaction_reference: '',
    notes: 'Electronic bank remittance confirmed.',
  });

  const [expenseForm, setExpenseForm] = useState({
    category: 'Government Fees / Challan',
    amount: 5000,
    expense_date: new Date().toISOString().slice(0, 10),
    description: '',
    payment_method: 'Bank Transfer',
    vendor_name: 'Ministry of Corporate Affairs',
  });

  const EXPENSE_CATEGORIES = [
    'Government Fees / Challan',
    'Office Rent',
    'Salaries',
    'Utilities',
    'Software Subscriptions',
    'Legal & Professional',
    'Marketing',
    'Travel & Conveyance',
    'Office Supplies',
    'Miscellaneous',
  ];

  useEffect(() => {
    setActiveTab(initialSubTab);
  }, [initialSubTab]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const results = await Promise.allSettled([
        financeApi.getInvoices(),
        financeApi.getQuotations(),
        financeApi.getPayments(),
        financeApi.getExpenses(),
        crmApi.getCustomers(),
        servicesApi.getApplications(),
      ]);
      if (results[0].status === 'fulfilled') setInvoices(results[0].value.data);
      if (results[1].status === 'fulfilled') setQuotations(results[1].value.data);
      if (results[2].status === 'fulfilled') setPayments(results[2].value.data);
      if (results[3].status === 'fulfilled') setExpenses(results[3].value.data);
      if (results[4].status === 'fulfilled') setCustomers(results[4].value.data);
      if (results[5].status === 'fulfilled') setApplications(results[5].value.data);
      fetchProfitAndLoss(plPeriod);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProfitAndLoss = async (period?: string) => {
    setPlLoading(true);
    try {
      const res = await financeApi.getProfitAndLoss(period || plPeriod);
      setPlData(res.data);
    } catch (err) {
      console.error('Error fetching P&L statement:', err);
    } finally {
      setPlLoading(false);
    }
  };

  const exportPLToCSV = () => {
    if (!plData) return;
    const rows = [
      ['BIZFLOW CORPORATE SERVICES ERP - PROFIT & LOSS STATEMENT'],
      ['Reporting Period', `"${plData.start_date} to ${plData.end_date} (${plData.period})"`],
      ['Generated On', `"${new Date().toLocaleString()}"`],
      ['Currency', 'INR (Indian Rupee)'],
      [],
      ['PARTICULARS / ACCOUNT HEAD', 'TRANSACTIONS', '% OF TOTAL', 'AMOUNT (INR)'],
      ['1. REVENUE FROM OPERATIONS (COLLECTIONS)'],
      ...plData.revenue_breakdown.map((r) => [
        `"${r.category}"`,
        r.count.toString(),
        `"${r.percentage}%"`,
        r.amount.toFixed(2),
      ]),
      ['TOTAL OPERATING REVENUE (A)', '', '100.00%', plData.summary.gross_revenue.toFixed(2)],
      [],
      ['2. COST OF SERVICES (DIRECT STATUTORY OUTLAYS)'],
      ...plData.cost_of_services_breakdown.map((c) => [
        `"${c.category}"`,
        c.count.toString(),
        `"${c.percentage}%"`,
        c.amount.toFixed(2),
      ]),
      ['TOTAL DIRECT COSTS (B)', '', '', plData.summary.cost_of_services.toFixed(2)],
      [],
      ['GROSS PROFIT (A - B)', '', `"${plData.summary.gross_margin_percentage}%"`, plData.summary.gross_profit.toFixed(2)],
      [],
      ['3. OPERATING EXPENSES (OVERHEADS)'],
      ...plData.operating_expenses_breakdown.map((o) => [
        `"${o.category}"`,
        o.count.toString(),
        `"${o.percentage}%"`,
        o.amount.toFixed(2),
      ]),
      ['TOTAL OPERATING EXPENSES (C)', '', '', plData.summary.operating_expenses.toFixed(2)],
      [],
      ['OPERATING PROFIT / EBITDA', '', `"${plData.summary.operating_margin_percentage}%"`, plData.summary.operating_profit.toFixed(2)],
      ['TOTAL EXPENDITURE (B + C)', '', '', plData.summary.total_expenses.toFixed(2)],
      ['NET PROFIT (A - TOTAL EXPENDITURE)', '', `"${plData.summary.net_margin_percentage}%"`, plData.summary.net_profit.toFixed(2)],
      [],
      ['MONTHLY TRAJECTORY'],
      ['Month', 'Revenue (INR)', 'Direct Outlays (INR)', 'OPEX (INR)', 'Total Expenses (INR)', 'Net Profit (INR)', 'Net Margin %'],
      ...plData.monthly_trend.map((m) => [
        `"${m.month_label}"`,
        m.revenue.toFixed(2),
        m.direct_costs.toFixed(2),
        m.operating_expenses.toFixed(2),
        m.total_expenses.toFixed(2),
        m.net_profit.toFixed(2),
        `"${m.net_margin_percentage}%"`,
      ]),
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `BizFlow_Profit_And_Loss_${plData.period}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    loadData();
  }, []);

  // ---------------- Calculation Helpers ----------------
  const calcInvoiceTotals = () => {
    const subtotal = invoiceForm.items.reduce(
      (sum, item) => sum + (item.quantity * item.unit_price - item.discount),
      0
    );
    const taxable = Math.max(0, subtotal - invoiceForm.discount_amount);
    const gst = taxable * (invoiceForm.gst_rate / 100);
    const grand = taxable + gst;
    return { subtotal, gst, grand };
  };

  const calcQuotationTotals = () => {
    const subtotal = quotationForm.items.reduce(
      (sum, item) => sum + (item.quantity * item.unit_price - item.discount),
      0
    );
    const taxable = Math.max(0, subtotal - quotationForm.discount_amount);
    const gst = taxable * (quotationForm.gst_rate / 100);
    const grand = taxable + gst;
    return { subtotal, gst, grand };
  };

  // ---------------- Submit Handlers ----------------
  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await financeApi.createInvoice(invoiceForm);
      setIsInvoiceModalOpen(false);
      loadData();
    } catch (err) {
      console.error(err);
      alert('Error creating invoice');
    }
  };

  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await financeApi.createQuotation(quotationForm);
      setIsQuotationModalOpen(false);
      loadData();
    } catch (err) {
      console.error(err);
      alert('Error creating quotation');
    }
  };

  const handleConvertQuotation = async (id: number) => {
    if (!confirm('Convert this quotation to an active Tax Invoice? This will generate a new invoice and ReportLab PDF.')) return;
    try {
      const res = await financeApi.convertQuotationToInvoice(id);
      alert(res.data?.message || 'Quotation successfully converted to Invoice!');
      loadData();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Error converting quotation to invoice');
    }
  };

  const handleDeleteQuotation = async (id: number) => {
    if (!confirm('Are you sure you want to delete this quotation proposal?')) return;
    try {
      await financeApi.deleteQuotation(id);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Error deleting quotation');
    }
  };

  const handleDeleteInvoice = async (id: number) => {
    if (!confirm('Are you sure you want to cancel and delete this tax invoice?')) return;
    try {
      await financeApi.deleteInvoice(id);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Error deleting invoice');
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await financeApi.recordPayment(paymentForm);
      if (paymentProofFile && res.data?.id) {
        await financeApi.uploadPaymentProof(res.data.id, paymentProofFile);
      }
      setIsPaymentModalOpen(false);
      setPaymentProofFile(null);
      loadData();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Error recording payment');
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await financeApi.createExpense(expenseForm);
      setIsExpenseModalOpen(false);
      loadData();
    } catch (err) {
      console.error(err);
      alert('Error adding expense');
    }
  };

  const handleDeleteExpense = async (id: number) => {
    if (!confirm('Are you sure you want to remove this expense record?')) return;
    try {
      await financeApi.deleteExpense(id);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  // Filtered lists
  const filteredInvoices = invoices.filter((inv) => {
    const matchStatus = invoiceStatusFilter === 'All' || inv.status === invoiceStatusFilter;
    const matchSearch =
      search === '' ||
      inv.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
      (inv.customer_name && inv.customer_name.toLowerCase().includes(search.toLowerCase()));
    return matchStatus && matchSearch;
  });

  const filteredExpenses = expenses.filter((exp) => {
    const matchCat = expenseCategoryFilter === 'All' || exp.category === expenseCategoryFilter;
    const matchSearch =
      search === '' ||
      exp.expense_number.toLowerCase().includes(search.toLowerCase()) ||
      exp.description.toLowerCase().includes(search.toLowerCase()) ||
      (exp.vendor_name && exp.vendor_name.toLowerCase().includes(search.toLowerCase()));
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center space-x-2 border-b sm:border-b-0 pb-2 sm:pb-0">
          <button
            onClick={() => setActiveTab('invoices')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'invoices'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Tax Invoices ({invoices.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('quotations')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'quotations'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Quotations ({quotations.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'payments'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <DollarSign className="w-4 h-4 text-emerald-300" />
            <span>Payments ({payments.length})</span>
          </button>
          {!isConsultant && (
          <>
          <button
            onClick={() => setActiveTab('expenses')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'expenses'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <TrendingDown className="w-4 h-4 text-rose-300" />
            <span>Expenses ({expenses.length})</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('pl');
              if (!plData) fetchProfitAndLoss(plPeriod);
            }}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'pl'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>Profit &amp; Loss</span>
          </button>
          </>
          )}
        </div>

        <div>
          {canMutateFinance && activeTab === 'invoices' && (
            <button
              onClick={() => setIsInvoiceModalOpen(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create Invoice</span>
            </button>
          )}
          {canMutateFinance && activeTab === 'quotations' && (
            <button
              onClick={() => setIsQuotationModalOpen(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create Quotation</span>
            </button>
          )}
          {canMutateFinance && activeTab === 'payments' && (
            <button
              onClick={() => setIsPaymentModalOpen(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <CreditCard className="w-4 h-4" />
              <span>Record Payment</span>
            </button>
          )}
          {canMutateFinance && activeTab === 'expenses' && (
            <button
              onClick={() => setIsExpenseModalOpen(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Expense</span>
            </button>
          )}
          {activeTab === 'pl' && (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold shadow-xs transition-colors"
                title="Print Statement"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                onClick={exportPLToCSV}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                title="Export CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ======================= TAB 1: INVOICES ======================= */}
      {activeTab === 'invoices' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search invoices by #, client..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-blue-500"
              />
            </div>

            <div className="flex items-center space-x-1 text-xs">
              <span className="text-slate-400">Status:</span>
              {['All', 'Unpaid', 'Partially Paid', 'Paid', 'Overdue'].map((st) => (
                <button
                  key={st}
                  onClick={() => setInvoiceStatusFilter(st)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    invoiceStatusFilter === st
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Invoice Date</th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 px-4">Grand Total</th>
                    <th className="py-3 px-4">Paid Amount</th>
                    <th className="py-3 px-4">Balance Due</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <TableSkeleton columns={9} rows={6} />
                  ) : filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        No invoices found.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-blue-600">
                          {inv.invoice_number}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {inv.customer_name}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{inv.invoice_date}</td>
                        <td className="py-3 px-4 text-slate-600">{inv.due_date}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          ₹{inv.grand_total.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          ₹{inv.paid_amount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 font-bold text-rose-600">
                          ₹{inv.balance_due.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4">
                          <Badge status={inv.status} size="sm" />
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <a
                            href={financeApi.getInvoicePdfUrl(inv.id)}
                            download={`Invoice_${inv.invoice_number.replace(/\//g, '_')}.pdf`}
                            onClick={(e) => {
                              e.preventDefault();
                              downloadFileBlob(financeApi.getInvoicePdfUrl(inv.id), `Invoice_${inv.invoice_number.replace(/\//g, '_')}.pdf`);
                            }}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer"
                            title="Download Invoice PDF"
                          >
                            <Download className="w-3.5 h-3.5" /> PDF
                          </a>
                          {(inv as any).utr_proof_url && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await api.get(`/api/finance/invoices/${inv.id}/utr-proof`, { responseType: 'blob' });
                                  window.open(URL.createObjectURL(res.data), '_blank');
                                } catch {
                                  alert('Could not load UTR proof');
                                }
                              }}
                              className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-600 hover:text-white rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                            >
                              View UTR
                            </button>
                          )}
                          {canMutateFinance && inv.status === 'Processing' && (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await financeApi.acceptInvoiceUtr(inv.id);
                                    loadData();
                                  } catch (err: any) {
                                    alert(err.response?.data?.detail || 'Failed to accept UTR');
                                  }
                                }}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                              >
                                Accept UTR
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const reason = prompt('Reason for rejecting UTR (optional):') || undefined;
                                  try {
                                    await financeApi.rejectInvoiceUtr(inv.id, reason);
                                    loadData();
                                  } catch {
                                    alert('Failed to reject UTR');
                                  }
                                }}
                                className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                              >
                                Reject UTR
                              </button>
                            </>
                          )}
                          {canMutateFinance && inv.status !== 'Processing' && inv.balance_due > 0 && (
                            <button
                              onClick={() => {
                                setPaymentForm({
                                  invoice_id: inv.id,
                                  amount: inv.balance_due,
                                  payment_date: new Date().toISOString().slice(0, 10),
                                  payment_method: 'Bank Transfer / NEFT',
                                  transaction_reference: '',
                                  notes: `Payment for Invoice ${inv.invoice_number}`,
                                });
                                setIsPaymentModalOpen(true);
                              }}
                              className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                            >
                              Pay
                            </button>
                          )}
                          {canDeleteInvoice && (
                          <button
                            onClick={() => handleDeleteInvoice(inv.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded inline-flex items-center"
                            title="Delete Invoice"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================= TAB 2: QUOTATIONS ======================= */}
      {activeTab === 'quotations' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Quotation #</th>
                    <th className="py-3 px-4">Prospective Client</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Valid Until</th>
                    <th className="py-3 px-4">Subtotal</th>
                    <th className="py-3 px-4">GST (18%)</th>
                    <th className="py-3 px-4">Estimated Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <TableSkeleton columns={9} rows={5} />
                  ) : quotations.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        No quotations created yet.
                      </td>
                    </tr>
                  ) : (
                    quotations.map((quot) => (
                    <tr key={quot.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-blue-600">
                        {quot.quotation_number}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {quot.customer_name}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{quot.quotation_date}</td>
                      <td className="py-3 px-4 text-slate-600">{quot.valid_until}</td>
                      <td className="py-3 px-4 text-slate-600">
                        ₹{quot.subtotal.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        ₹{quot.gst_amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        ₹{quot.grand_total.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4">
                        {canMutateFinance ? (
                          <select
                            value={quot.status}
                            onChange={async (e) => {
                              try {
                                await financeApi.updateQuotationStatus(quot.id, e.target.value);
                                loadData();
                              } catch (err: any) {
                                alert(err.response?.data?.detail || 'Failed to update quotation status');
                              }
                            }}
                            className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold outline-none cursor-pointer ${
                              quot.status === 'Accepted'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : quot.status === 'Rejected'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : quot.status === 'Converted'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : quot.status === 'Sent'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {['Draft', 'Sent', 'Accepted', 'Rejected', 'Converted'].map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge status={quot.status} size="sm" />
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <a
                          href={financeApi.getQuotationPdfUrl(quot.id)}
                          download={`Quotation_${quot.quotation_number.replace(/\//g, '_')}.pdf`}
                          onClick={(e) => {
                            e.preventDefault();
                            downloadFileBlob(financeApi.getQuotationPdfUrl(quot.id), `Quotation_${quot.quotation_number.replace(/\//g, '_')}.pdf`);
                          }}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer"
                          title="Download Proposal PDF"
                        >
                          <Download className="w-3.5 h-3.5" /> Proposal PDF
                        </a>
                        {canMutateFinance && (
                        <>
                        <button
                          onClick={() => handleConvertQuotation(quot.id)}
                          className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-600 hover:text-white rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                          title="Convert to Tax Invoice"
                        >
                          <ArrowRight className="w-3.5 h-3.5" /> Invoice
                        </button>
                        <button
                          onClick={() => handleDeleteQuotation(quot.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded inline-flex items-center"
                          title="Delete Quotation"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        </>
                        )}
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================= TAB 3: PAYMENTS ======================= */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Receipt #</th>
                    <th className="py-3 px-4">Invoice Linked</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Payment Method</th>
                    <th className="py-3 px-4">Transaction UTR / Ref</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Amount Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <TableSkeleton columns={7} rows={5} />
                  ) : payments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No payment transactions recorded.
                      </td>
                    </tr>
                  ) : (
                    payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-blue-600">
                        {p.payment_number}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">{p.invoice_number}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{p.customer_name}</td>
                      <td className="py-3 px-4 text-slate-600">{p.payment_method}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        <div className="flex items-center gap-2">
                          <span>{p.transaction_reference || 'N/A'}</span>
                          {(p as any).proof_url && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await api.get(`/api/finance/payments/${p.id}/proof`, { responseType: 'blob' });
                                  window.open(URL.createObjectURL(res.data), '_blank');
                                } catch {
                                  alert('Could not load payment proof');
                                }
                              }}
                              className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-600 hover:text-white text-[10px] font-semibold transition-colors"
                            >
                              View Proof
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{p.payment_date}</td>
                      <td className="py-3 px-4 font-bold text-emerald-600 text-right">
                        ₹{p.amount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================= TAB 4: EXPENSES ======================= */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search expenses by vendor, description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-blue-500"
              />
            </div>

            <div className="flex items-center space-x-1 text-xs">
              <span className="text-slate-400">Category:</span>
              <select
                value={expenseCategoryFilter}
                onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 focus:outline-hidden"
              >
                <option value="All">All Categories</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Expense #</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Vendor / Payee</th>
                    <th className="py-3 px-4">Payment Method</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <TableSkeleton columns={8} rows={5} />
                  ) : filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        No expense records found.
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700">
                        {exp.expense_number}
                      </td>
                      <td className="py-3 px-4">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {exp.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">{exp.description}</td>
                      <td className="py-3 px-4 text-slate-600">{exp.vendor_name || '-'}</td>
                      <td className="py-3 px-4 text-slate-500">{exp.payment_method}</td>
                      <td className="py-3 px-4 text-slate-600">{exp.expense_date}</td>
                      <td className="py-3 px-4 font-bold text-rose-600">
                        ₹{exp.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleDeleteExpense(exp.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================= TAB 5: PROFIT & LOSS STATEMENT ======================= */}
      {activeTab === 'pl' && (
        <div className="space-y-6">
          {/* Header Controls Banner */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <TrendingUp className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Profit &amp; Loss Statement (Income Statement)</h2>
                  <p className="text-xs text-slate-500">
                    Realized Revenue (Collections) vs Direct Government Outlays vs Operating Overheads (OPEX)
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Period Filter Buttons */}
              <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
                {['FY2026-27', 'This Month', 'Last Quarter', 'All Time'].map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      setPlPeriod(p);
                      fetchProfitAndLoss(p);
                    }}
                    className={`px-3 py-1 rounded-md font-medium transition-all ${
                      plPeriod === p
                        ? 'bg-white text-blue-600 font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Refresh */}
              <button
                onClick={() => fetchProfitAndLoss(plPeriod)}
                disabled={plLoading}
                className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs"
                title="Refresh statement data"
              >
                <RefreshCw className={`w-4 h-4 ${plLoading ? 'animate-spin' : ''}`} />
              </button>

              {/* Print Statement */}
              <button
                onClick={() => window.print()}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold shadow-xs transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>

              {/* Export CSV */}
              <button
                onClick={exportPLToCSV}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Statement Window Banner */}
          <div className="bg-slate-900 text-slate-300 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-blue-400" />
              <span>
                Reporting Window:{' '}
                <strong className="text-white">
                  {plData?.start_date} to {plData?.end_date}
                </strong>{' '}
                ({plData?.period})
              </span>
            </div>
            <div className="flex items-center space-x-3 text-slate-400 text-[11px]">
              <span>Accounting Basis: Cash Realized Revenue</span>
              <span>•</span>
              <span>Currency: INR (₹)</span>
            </div>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Gross Collections / Revenue */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span className="font-semibold uppercase tracking-wider text-[10px]">Realized Revenue (Collections)</span>
                <span className="p-1 rounded bg-emerald-50 text-emerald-600">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="text-xl font-bold text-slate-900 font-mono">
                ₹{(plData?.summary.gross_revenue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <div className="mt-2 text-[11px] text-slate-500 border-t border-slate-100 pt-2 flex items-center justify-between">
                <span>Accrual Invoiced:</span>
                <span className="font-mono font-medium text-slate-700">
                  ₹{(plData?.summary.invoiced_revenue || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Card 2: Cost of Services (Direct Outlays) */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span className="font-semibold uppercase tracking-wider text-[10px]">Direct Cost of Services</span>
                <span className="p-1 rounded bg-amber-50 text-amber-600">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="text-xl font-bold text-amber-700 font-mono">
                ₹{(plData?.summary.cost_of_services || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <div className="mt-2 text-[11px] text-slate-500 border-t border-slate-100 pt-2 flex items-center justify-between">
                <span>MCA Govt Challans:</span>
                <span className="font-mono font-medium text-slate-700">
                  {plData?.cost_of_services_breakdown.reduce((sum, i) => sum + i.count, 0) || 0} filings
                </span>
              </div>
            </div>

            {/* Card 3: Gross Profit */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span className="font-semibold uppercase tracking-wider text-[10px]">Gross Profit (Margin)</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700">
                  {plData?.summary.gross_margin_percentage || 0}%
                </span>
              </div>
              <div className="text-xl font-bold text-blue-600 font-mono">
                ₹{(plData?.summary.gross_profit || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <div className="mt-2 text-[11px] text-slate-500 border-t border-slate-100 pt-2 flex items-center justify-between">
                <span>Total OPEX Overheads:</span>
                <span className="font-mono font-medium text-slate-700">
                  ₹{(plData?.summary.operating_expenses || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Card 4: Net Profit / Net Margin */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span className="font-semibold uppercase tracking-wider text-[10px]">Net Operating Profit</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    (plData?.summary.net_profit || 0) >= 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {plData?.summary.net_margin_percentage || 0}% Margin
                </span>
              </div>
              <div
                className={`text-xl font-bold font-mono ${
                  (plData?.summary.net_profit || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                ₹{(plData?.summary.net_profit || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <div className="mt-2 text-[11px] text-slate-500 border-t border-slate-100 pt-2 flex items-center justify-between">
                <span>Total Outflows:</span>
                <span className="font-mono font-medium text-slate-700">
                  ₹{(plData?.summary.total_expenses || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          {/* Main Income Statement Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50/75 p-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Comprehensive Statement of Profit &amp; Loss</h3>
                <p className="text-xs text-slate-500">Corporate Secretarial &amp; Services Revenue Schedule</p>
              </div>
              <div className="text-xs font-mono font-semibold text-slate-600">
                {plData?.period || plPeriod} ({plData?.start_date} to {plData?.end_date})
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/80 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                    <th className="py-2.5 px-4 w-1/2">Particulars / Account Head</th>
                    <th className="py-2.5 px-4 text-center">Volume / Records</th>
                    <th className="py-2.5 px-4 text-center">% of Total</th>
                    <th className="py-2.5 px-4 text-right">Amount (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {/* --- SECTION 1: REVENUE --- */}
                  <tr className="bg-blue-50/60 font-bold text-blue-900">
                    <td colSpan={4} className="py-2.5 px-4">
                      1. REVENUE FROM OPERATIONS (REALIZED COLLECTIONS)
                    </td>
                  </tr>
                  {plData?.revenue_breakdown.map((r) => (
                    <tr key={r.category} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-4 pl-8 text-slate-800 font-medium">
                        <div className="flex items-center space-x-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                          <span>{r.category}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-center text-slate-500 font-mono">{r.count} payments</td>
                      <td className="py-2.5 px-4 text-center">
                        <div className="inline-flex items-center space-x-2">
                          <span className="font-mono text-slate-700">{r.percentage}%</span>
                          <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${r.percentage}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900">
                        ₹{r.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold text-slate-900 border-t border-b border-slate-200">
                    <td className="py-2.5 px-4 pl-4 uppercase tracking-wider text-[11px]">
                      TOTAL OPERATING REVENUE (A)
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono">
                      {plData?.revenue_breakdown.reduce((sum, r) => sum + r.count, 0) || 0}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono">100.0%</td>
                    <td className="py-2.5 px-4 text-right font-mono text-emerald-700 text-sm">
                      ₹{(plData?.summary.gross_revenue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>

                  {/* Accrual / GST Memo Info Row */}
                  <tr className="bg-slate-50/40 text-[11px] text-slate-500 italic">
                    <td colSpan={4} className="py-2 px-8">
                      Memo: Invoiced Accrual Grand Total: ₹{(plData?.summary.invoiced_revenue || 0).toLocaleString('en-IN')} •
                      Taxable Service Base: ₹{(plData?.summary.taxable_service_value || 0).toLocaleString('en-IN')} •
                      Output GST Liability (CGST+SGST): ₹{(plData?.summary.gst_liability || 0).toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* --- SECTION 2: COST OF SERVICES (DIRECT OUTLAYS) --- */}
                  <tr className="bg-amber-50/60 font-bold text-amber-900">
                    <td colSpan={4} className="py-2.5 px-4">
                      2. LESS: DIRECT COST OF SERVICES (STATUTORY CHALLANS &amp; PASS-THROUGHS)
                    </td>
                  </tr>
                  {plData?.cost_of_services_breakdown.map((c) => (
                    <tr key={c.category} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-4 pl-8 text-slate-800 font-medium">
                        <div className="flex items-center space-x-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span>{c.category}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-center text-slate-500 font-mono">{c.count} filings</td>
                      <td className="py-2.5 px-4 text-center font-mono text-slate-700">{c.percentage}%</td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-amber-800">
                        ₹{c.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold text-slate-900 border-t border-b border-slate-200">
                    <td className="py-2.5 px-4 pl-4 uppercase tracking-wider text-[11px]">
                      TOTAL DIRECT COST OF SERVICES (B)
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono">
                      {plData?.cost_of_services_breakdown.reduce((sum, c) => sum + c.count, 0) || 0}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono">
                      {plData?.summary.gross_revenue
                        ? ((plData.summary.cost_of_services / plData.summary.gross_revenue) * 100).toFixed(1)
                        : 0}
                      % of Rev
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-amber-800 text-sm">
                      ₹{(plData?.summary.cost_of_services || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>

                  {/* --- SECTION 3: GROSS PROFIT --- */}
                  <tr className="bg-blue-100/70 font-bold text-blue-950 text-xs">
                    <td className="py-3 px-4 pl-4 uppercase tracking-wider">
                      GROSS PROFIT (A - B)
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-slate-600">-</td>
                    <td className="py-3 px-4 text-center font-mono text-blue-700 font-bold">
                      {plData?.summary.gross_margin_percentage || 0}% Gross Margin
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-blue-700 text-sm font-black">
                      ₹{(plData?.summary.gross_profit || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>

                  {/* --- SECTION 4: OPERATING OVERHEADS (OPEX) --- */}
                  <tr className="bg-slate-100 font-bold text-slate-800">
                    <td colSpan={4} className="py-2.5 px-4">
                      3. LESS: OPERATING EXPENSES (OPEX OVERHEADS)
                    </td>
                  </tr>
                  {plData?.operating_expenses_breakdown.map((o) => (
                    <tr key={o.category} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-4 pl-8 text-slate-800 font-medium">
                        <div className="flex items-center space-x-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                          <span>{o.category}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-center text-slate-500 font-mono">{o.count} vouchers</td>
                      <td className="py-2.5 px-4 text-center">
                        <div className="inline-flex items-center space-x-2">
                          <span className="font-mono text-slate-700">{o.percentage}%</span>
                          <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div className="bg-slate-500 h-1.5 rounded-full" style={{ width: `${o.percentage}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-800">
                        ₹{o.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold text-slate-900 border-t border-b border-slate-200">
                    <td className="py-2.5 px-4 pl-4 uppercase tracking-wider text-[11px]">
                      TOTAL OPERATING OVERHEADS (C)
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono">
                      {plData?.operating_expenses_breakdown.reduce((sum, o) => sum + o.count, 0) || 0}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono">100.0% of OPEX</td>
                    <td className="py-2.5 px-4 text-right font-mono text-rose-700 text-sm">
                      ₹{(plData?.summary.operating_expenses || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>

                  {/* --- SECTION 5: OPERATING PROFIT / EBITDA --- */}
                  <tr className="bg-slate-100/90 font-bold text-slate-900">
                    <td className="py-2.5 px-4 pl-4 uppercase tracking-wider text-[11px]">
                      OPERATING PROFIT / EBITDA (GROSS PROFIT - C)
                    </td>
                    <td className="py-2.5 px-4 text-center text-slate-500 font-mono">-</td>
                    <td className="py-2.5 px-4 text-center font-mono text-slate-700">
                      {plData?.summary.operating_margin_percentage || 0}%
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono text-sm font-bold ${
                        (plData?.summary.operating_profit || 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      ₹{(plData?.summary.operating_profit || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>

                  {/* --- SECTION 6: NET PROFIT --- */}
                  <tr
                    className={`font-black text-sm border-t-2 border-b-2 ${
                      (plData?.summary.net_profit || 0) >= 0
                        ? 'bg-emerald-50 text-emerald-950 border-emerald-400'
                        : 'bg-rose-50 text-rose-950 border-rose-300'
                    }`}
                  >
                    <td className="py-3.5 px-4 pl-4 uppercase tracking-wider">
                      NET OPERATING PROFIT / (LOSS) FOR THE PERIOD
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono text-xs">
                      Total Exp: ₹{(plData?.summary.total_expenses || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono text-xs">
                      {plData?.summary.net_margin_percentage || 0}% Net Margin
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono text-base font-black ${
                        (plData?.summary.net_profit || 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      ₹{(plData?.summary.net_profit || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Monthly Performance Trajectory Grid */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Monthly Trajectory &amp; Run-rate</h3>
                <p className="text-xs text-slate-500">Month-over-month collections vs total cost outflows</p>
              </div>
              <span className="text-xs text-slate-400">
                {plData?.monthly_trend.length || 0} active period months
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                    <th className="py-2.5 px-3">Month</th>
                    <th className="py-2.5 px-3 text-right">Collections (₹)</th>
                    <th className="py-2.5 px-3 text-right">Direct Costs (₹)</th>
                    <th className="py-2.5 px-3 text-right">OPEX Overheads (₹)</th>
                    <th className="py-2.5 px-3 text-right">Total Expenses (₹)</th>
                    <th className="py-2.5 px-3 text-right">Net Profit / (Loss) (₹)</th>
                    <th className="py-2.5 px-3 text-right">Margin %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {plData?.monthly_trend.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-400">
                        No transactions found for the selected period.
                      </td>
                    </tr>
                  ) : (
                    plData?.monthly_trend.map((m) => (
                      <tr key={m.month_key} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{m.month_label}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-medium text-emerald-700">
                          ₹{m.revenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-amber-700">
                          ₹{m.direct_costs.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                          ₹{m.operating_expenses.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-rose-700 font-medium">
                          ₹{m.total_expenses.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-bold ${
                            m.net_profit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          ₹{m.net_profit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              m.net_profit >= 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {m.net_margin_percentage}%
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Audit Trail: Recent Collections & Outflows */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Recent Collections */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900">
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                  <span>Recent Client Collections (Revenue Inflows)</span>
                </div>
                <button
                  onClick={() => setActiveTab('payments')}
                  className="text-[11px] text-blue-600 hover:underline flex items-center"
                >
                  <span>View All Payments</span>
                  <ArrowRight className="w-3 h-3 ml-1" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                {plData?.recent_payments.slice(0, 5).map((p) => (
                  <div key={p.id} className="py-2 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-800">{p.customer_name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {p.payment_number} • Inv {p.invoice_number} • {p.payment_date}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-emerald-600 text-right">
                      +₹{p.amount.toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Outflows */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900">
                  <TrendingDown className="w-4 h-4 text-rose-600" />
                  <span>Recent Operating Expenses &amp; Outlays</span>
                </div>
                <button
                  onClick={() => setActiveTab('expenses')}
                  className="text-[11px] text-blue-600 hover:underline flex items-center"
                >
                  <span>View All Expenses</span>
                  <ArrowRight className="w-3 h-3 ml-1" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                {plData?.recent_expenses.slice(0, 5).map((e) => (
                  <div key={e.id} className="py-2 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-800">{e.category}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {e.expense_number} • {e.vendor_name} • {e.expense_date}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-rose-600 text-right">
                      -₹{e.amount.toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================= MODAL: CREATE INVOICE ======================= */}
      <Modal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        title="Generate Tax Invoice"
        subtitle="Automatic GST breakdown, unique serial number & ReportLab PDF generation"
        maxWidth="3xl"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bill To Client *</label>
              <select
                required
                value={invoiceForm.customer_id}
                onChange={(e) =>
                  setInvoiceForm({ ...invoiceForm, customer_id: parseInt(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company_name} ({c.gstin || 'Unregistered'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Link to Application (Optional)
              </label>
              <select
                value={invoiceForm.application_id || ''}
                onChange={(e) =>
                  setInvoiceForm({
                    ...invoiceForm,
                    application_id: e.target.value ? parseInt(e.target.value) : undefined,
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                <option value="">-- Direct Billing / None --</option>
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.application_number} ({a.service_name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Invoice Date *</label>
              <input
                type="date"
                required
                value={invoiceForm.invoice_date}
                onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Due Date *</label>
              <input
                type="date"
                required
                value={invoiceForm.due_date}
                onChange={(e) => setInvoiceForm({ ...invoiceForm, due_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">GST Rate (%)</label>
              <input
                type="number"
                value={invoiceForm.gst_rate}
                onChange={(e) =>
                  setInvoiceForm({ ...invoiceForm, gst_rate: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">Invoice Line Items</span>
              <button
                type="button"
                onClick={() =>
                  setInvoiceForm({
                    ...invoiceForm,
                    items: [
                      ...invoiceForm.items,
                      { description: '', quantity: 1, unit_price: 5000, discount: 0 },
                    ],
                  })
                }
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line Item
              </button>
            </div>

            <div className="space-y-2">
              {invoiceForm.items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <input
                    type="text"
                    required
                    placeholder="Description of service / filing fee"
                    value={item.description}
                    onChange={(e) => {
                      const newItems = [...invoiceForm.items];
                      newItems[idx].description = e.target.value;
                      setInvoiceForm({ ...invoiceForm, items: newItems });
                    }}
                    className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-xs"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) => {
                      const newItems = [...invoiceForm.items];
                      newItems[idx].quantity = parseInt(e.target.value) || 1;
                      setInvoiceForm({ ...invoiceForm, items: newItems });
                    }}
                    className="w-16 px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-xs text-center"
                  />
                  <input
                    type="number"
                    placeholder="Rate (₹)"
                    value={item.unit_price}
                    onChange={(e) => {
                      const newItems = [...invoiceForm.items];
                      newItems[idx].unit_price = parseFloat(e.target.value) || 0;
                      setInvoiceForm({ ...invoiceForm, items: newItems });
                    }}
                    className="w-24 px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-xs text-right"
                  />
                  <span className="w-24 text-right font-semibold text-slate-800">
                    ₹{(item.quantity * item.unit_price - item.discount).toLocaleString('en-IN')}
                  </span>
                  {invoiceForm.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const newItems = invoiceForm.items.filter((_, i) => i !== idx);
                        setInvoiceForm({ ...invoiceForm, items: newItems });
                      }}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Totals Summary */}
          {(() => {
            const { subtotal, gst, grand } = calcInvoiceTotals();
            return (
              <div className="bg-slate-100 p-3 rounded-lg space-y-1 text-right text-xs">
                <div>Subtotal: ₹{subtotal.toLocaleString('en-IN')}</div>
                <div>GST ({invoiceForm.gst_rate}%): ₹{gst.toLocaleString('en-IN')}</div>
                <div className="text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
                  Grand Total: ₹{grand.toLocaleString('en-IN')}
                </div>
              </div>
            );
          })()}

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsInvoiceModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              Generate Tax Invoice
            </button>
          </div>
        </form>
      </Modal>

      {/* ======================= MODAL: RECORD PAYMENT ======================= */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Record Client Payment"
        subtitle="Post settlement against outstanding invoice and update ledger"
        maxWidth="md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Invoice *</label>
            <select
              required
              value={paymentForm.invoice_id}
              onChange={(e) => {
                const invId = parseInt(e.target.value);
                const inv = invoices.find((i) => i.id === invId);
                setPaymentForm({
                  ...paymentForm,
                  invoice_id: invId,
                  amount: inv ? inv.balance_due : 0,
                });
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
            >
              {invoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoice_number} - {inv.customer_name} (Due: ₹{inv.balance_due.toLocaleString('en-IN')})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Payment Amount (₹) *</label>
              <input
                type="number"
                required
                value={paymentForm.amount}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, amount: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Settlement Date *</label>
              <input
                type="date"
                required
                value={paymentForm.payment_date}
                onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Payment Channel</label>
              <select
                value={paymentForm.payment_method}
                onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {['Bank Transfer / NEFT', 'RTGS', 'UPI', 'Cheque', 'Credit Card', 'Cash'].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bank Reference / UTR #</label>
              <input
                type="text"
                placeholder="e.g. UTR-HDFC9823412"
                value={paymentForm.transaction_reference}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, transaction_reference: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 uppercase font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Payment Screenshot / Proof (Optional)
            </label>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setPaymentProofFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 file:font-semibold hover:file:bg-slate-200"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsPaymentModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold"
            >
              Reconcile Payment
            </button>
          </div>
        </form>
      </Modal>

      {/* ======================= MODAL: ADD EXPENSE ======================= */}
      <Modal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        title="Add Business Expense"
        subtitle="Record statutory filing fees, rent, subscriptions, or office overheads"
        maxWidth="md"
      >
        <form onSubmit={handleCreateExpense} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Expense Category *</label>
              <select
                value={expenseForm.category}
                onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Amount (₹) *</label>
              <input
                type="number"
                required
                value={expenseForm.amount}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, amount: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                required
                value={expenseForm.expense_date}
                onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Vendor / Payee</label>
              <input
                type="text"
                placeholder="e.g. MCA21 Portal, Landlord, DHL..."
                value={expenseForm.vendor_name}
                onChange={(e) => setExpenseForm({ ...expenseForm, vendor_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description *</label>
            <textarea
              required
              rows={2}
              value={expenseForm.description}
              onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              placeholder="Challan numbers, service period, purpose..."
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsExpenseModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              Save Expense
            </button>
          </div>
        </form>
      </Modal>

      {/* ======================= MODAL: CREATE QUOTATION ======================= */}
      <Modal
        isOpen={isQuotationModalOpen}
        onClose={() => setIsQuotationModalOpen(false)}
        title="Create Service Quotation"
        subtitle="Generate GST-compliant corporate advisory proposal & fee quotation"
        maxWidth="2xl"
      >
        <form onSubmit={handleCreateQuotation} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Prospective Client *</label>
              <select
                required
                value={quotationForm.customer_id}
                onChange={(e) =>
                  setQuotationForm({ ...quotationForm, customer_id: parseInt(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company_name} ({c.gstin || 'Unregistered'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Quotation Status</label>
              <select
                value={quotationForm.status}
                onChange={(e) =>
                  setQuotationForm({ ...quotationForm, status: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {['Draft', 'Sent', 'Accepted', 'Expired', 'Rejected'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Proposal Date *</label>
              <input
                type="date"
                required
                value={quotationForm.quotation_date}
                onChange={(e) =>
                  setQuotationForm({ ...quotationForm, quotation_date: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Valid Until *</label>
              <input
                type="date"
                required
                value={quotationForm.valid_until}
                onChange={(e) =>
                  setQuotationForm({ ...quotationForm, valid_until: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">GST Rate (%)</label>
              <input
                type="number"
                value={quotationForm.gst_rate}
                onChange={(e) =>
                  setQuotationForm({
                    ...quotationForm,
                    gst_rate: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">Proposal Scope / Line Items</span>
              <button
                type="button"
                onClick={() =>
                  setQuotationForm({
                    ...quotationForm,
                    items: [
                      ...quotationForm.items,
                      { description: '', quantity: 1, unit_price: 15000, discount: 0 },
                    ],
                  })
                }
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line Item
              </button>
            </div>

            <div className="space-y-2">
              {quotationForm.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200"
                >
                  <input
                    type="text"
                    required
                    placeholder="Scope of work / advisory service description"
                    value={item.description}
                    onChange={(e) => {
                      const newItems = [...quotationForm.items];
                      newItems[idx].description = e.target.value;
                      setQuotationForm({ ...quotationForm, items: newItems });
                    }}
                    className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-xs"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) => {
                      const newItems = [...quotationForm.items];
                      newItems[idx].quantity = parseInt(e.target.value) || 1;
                      setQuotationForm({ ...quotationForm, items: newItems });
                    }}
                    className="w-16 px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-xs text-center"
                  />
                  <input
                    type="number"
                    placeholder="Rate (₹)"
                    value={item.unit_price}
                    onChange={(e) => {
                      const newItems = [...quotationForm.items];
                      newItems[idx].unit_price = parseFloat(e.target.value) || 0;
                      setQuotationForm({ ...quotationForm, items: newItems });
                    }}
                    className="w-24 px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-xs text-right"
                  />
                  <span className="w-24 text-right font-semibold text-slate-800">
                    ₹{(item.quantity * item.unit_price - item.discount).toLocaleString('en-IN')}
                  </span>
                  {quotationForm.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const newItems = quotationForm.items.filter((_, i) => i !== idx);
                        setQuotationForm({ ...quotationForm, items: newItems });
                      }}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Terms & Conditions</label>
              <textarea
                rows={2}
                value={quotationForm.terms_and_conditions}
                onChange={(e) =>
                  setQuotationForm({ ...quotationForm, terms_and_conditions: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                placeholder="Payment terms, validity, exclusions..."
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Proposal Remarks / Notes</label>
              <textarea
                rows={2}
                value={quotationForm.notes}
                onChange={(e) =>
                  setQuotationForm({ ...quotationForm, notes: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                placeholder="Client specific remarks or deliverables..."
              />
            </div>
          </div>

          {/* Totals Summary */}
          {(() => {
            const { subtotal, gst, grand } = calcQuotationTotals();
            return (
              <div className="bg-slate-100 p-3 rounded-lg space-y-1 text-right text-xs">
                <div>Subtotal: ₹{subtotal.toLocaleString('en-IN')}</div>
                <div>GST ({quotationForm.gst_rate}%): ₹{gst.toLocaleString('en-IN')}</div>
                <div className="text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
                  Estimated Total: ₹{grand.toLocaleString('en-IN')}
                </div>
              </div>
            );
          })()}

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsQuotationModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              Generate Quotation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
