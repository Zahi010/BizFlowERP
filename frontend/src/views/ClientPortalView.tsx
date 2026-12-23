import React, { useState, useEffect } from 'react';
import {
  Building2,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Upload,
  Download,
  CreditCard,
  Plus,
  ArrowRight,
  ShieldCheck,
  Calendar,
  LogOut,
  Eye,
  EyeOff,
  Receipt,
  DollarSign,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
  FileCheck2,
  Briefcase,
  ChevronRight,
  HelpCircle,
  Bell,
} from 'lucide-react';
import { portalApi, documentsApi, financeApi, downloadFileBlob } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/common/Badge';
import { TableSkeleton, CardSkeleton } from '../components/common/TableSkeleton';

export const ClientPortalView: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'applications' | 'documents' | 'invoices' | 'quotations' | 'payments' | 'notifications'>('overview');
  const [isLoading, setIsLoading] = useState(true);

  // Portal State
  const [overview, setOverview] = useState<any>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [quotations, setQuotations] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Modals
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payScreenshot, setPayScreenshot] = useState<File | null>(null);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [showPwdFields, setShowPwdFields] = useState({ current: false, next: false, confirm: false });

  // Forms
  const [serviceForm, setServiceForm] = useState({
    service_name: 'GST Return Filing (Quarterly)',
    category_id: 1,
    priority: 'Medium',
    description: '',
  });

  const [docFile, setDocFile] = useState<File | null>(null);
  const [docForm, setDocForm] = useState({
    title: '',
    category: 'Identity Proof',
    application_id: '',
    expiry_date: '',
    notes: '',
  });

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number | null>(null);
  const [payForm, setPayForm] = useState({
    amount: 0,
    payment_method: 'UPI / NetBanking',
    transaction_reference: '',
    notes: '',
  });

  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formatApiError = (err: any, fallback: string) => {
    const detail = err?.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail.map((d: any) => d?.msg || JSON.stringify(d)).join(', ');
    }
    return fallback;
  };

  const loadPortalData = async () => {
    try {
      setIsLoading(true);
      const [overRes, appRes, docRes, invRes, quotRes, payRes, notifRes] = await Promise.allSettled([
        portalApi.getOverview(),
        portalApi.getApplications(),
        portalApi.getDocuments(),
        portalApi.getInvoices(),
        portalApi.getQuotations(),
        portalApi.getPayments(),
        portalApi.getNotifications(),
      ]);

      if (overRes.status === 'fulfilled') setOverview(overRes.value.data);
      if (appRes.status === 'fulfilled') setApplications(appRes.value.data);
      if (docRes.status === 'fulfilled') setDocuments(docRes.value.data);
      if (invRes.status === 'fulfilled') setInvoices(invRes.value.data);
      if (quotRes.status === 'fulfilled') setQuotations(quotRes.value.data);
      if (payRes.status === 'fulfilled') setPayments(payRes.value.data);
      if (notifRes.status === 'fulfilled') {
        setNotifications(notifRes.value.data.notifications || []);
        setUnreadCount(notifRes.value.data.unread_count || 0);
      }
    } catch (err) {
      console.error('Error loading client portal data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPortalData();
  }, []);

  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('service_name', serviceForm.service_name);
      fd.append('category_id', serviceForm.category_id.toString());
      fd.append('priority', serviceForm.priority);
      if (serviceForm.description) fd.append('description', serviceForm.description);

      await portalApi.createServiceRequest(fd);
      setIsServiceModalOpen(false);
      setServiceForm({ service_name: 'GST Return Filing (Quarterly)', category_id: 1, priority: 'Medium', description: '' });
      setActionSuccess('Service request submitted successfully! Your dedicated consultant has been notified.');
      setTimeout(() => setActionSuccess(null), 5000);
      loadPortalData();
    } catch (err: any) {
      alert(formatApiError(err, 'Failed to submit service request'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDocSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!docFile) {
      alert('Please select a file to upload');
      return;
    }
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('file', docFile);
      fd.append('title', docForm.title);
      fd.append('category', docForm.category);
      if (docForm.application_id) fd.append('application_id', docForm.application_id);
      if (docForm.expiry_date) fd.append('expiry_date', docForm.expiry_date);
      if (docForm.notes) fd.append('notes', docForm.notes);

      await portalApi.uploadDocument(fd);
      setIsDocModalOpen(false);
      setDocFile(null);
      setDocForm({ title: '', category: 'Identity Proof', application_id: '', expiry_date: '', notes: '' });
      setActionSuccess('Document uploaded successfully to your vault!');
      setTimeout(() => setActionSuccess(null), 5000);
      loadPortalData();
    } catch (err: any) {
      alert(formatApiError(err, 'Failed to upload document'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceId || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('invoice_id', selectedInvoiceId.toString());
      fd.append('amount', payForm.amount.toString());
      fd.append('payment_method', payForm.payment_method);
      fd.append('transaction_reference', payForm.transaction_reference.trim());
      if (payForm.notes) fd.append('notes', payForm.notes);
      if (payScreenshot) fd.append('screenshot', payScreenshot);

      await portalApi.submitPaymentUtr(fd);
      setIsPayModalOpen(false);
      setPayScreenshot(null);
      setPayForm({ amount: 0, payment_method: 'UPI / NetBanking', transaction_reference: '', notes: '' });
      setActionSuccess('Payment confirmation submitted! Our accounts desk will verify the UTR reference.');
      setTimeout(() => setActionSuccess(null), 5000);
      loadPortalData();
    } catch (err: any) {
      alert(formatApiError(err, 'Failed to submit payment UTR'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const customer = overview?.customer;
  const stats = overview?.stats;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Client Portal Bar */}
      <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-9 w-9 rounded-xl bg-blue-600 text-white font-black text-xl flex items-center justify-center shadow-md shadow-blue-500/20">
              B
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-sm tracking-wider text-white">BIZFLOW</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  Client Portal
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium">
                {customer ? `${customer.company_name} • ${customer.customer_code}` : 'Corporate Services Portal'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-semibold text-slate-200">{user?.full_name || 'Client Account'}</span>
              <span className="text-[10px] text-slate-400">{user?.email}</span>
            </div>
            <button
              onClick={() => {
                setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
                setPasswordError(null);
                setPasswordSuccess(false);
                setIsPasswordModalOpen(true);
              }}
              className="inline-flex items-center space-x-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition-colors border border-slate-700"
              title="Change Password"
            >
              <span className="hidden sm:inline">Change Password</span>
              <span className="sm:hidden">Password</span>
            </button>
            <button
              onClick={() => logout()}
              className="inline-flex items-center space-x-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition-colors border border-slate-700"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex space-x-1 sm:space-x-3 overflow-x-auto text-xs py-1 border-t border-slate-800/60">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-2 rounded-t-lg font-semibold transition-colors flex items-center space-x-1.5 ${
              activeTab === 'overview' ? 'bg-slate-50 text-slate-900' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Overview</span>
          </button>
          <button
            onClick={() => setActiveTab('applications')}
            className={`px-3 py-2 rounded-t-lg font-semibold transition-colors flex items-center space-x-1.5 ${
              activeTab === 'applications' ? 'bg-slate-50 text-slate-900' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>My Applications ({stats?.active_applications ?? applications.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`px-3 py-2 rounded-t-lg font-semibold transition-colors flex items-center space-x-1.5 ${
              activeTab === 'documents' ? 'bg-slate-50 text-slate-900' : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Document Vault ({documents.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('invoices')}
            className={`px-3 py-2 rounded-t-lg font-semibold transition-colors flex items-center space-x-1.5 ${
              activeTab === 'invoices' ? 'bg-slate-50 text-slate-900' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Invoices &amp; Billing</span>
            {stats?.balance_due > 0 && (
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('quotations')}
            className={`px-3 py-2 rounded-t-lg font-semibold transition-colors flex items-center space-x-1.5 ${
              activeTab === 'quotations' ? 'bg-slate-50 text-slate-900' : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Proposals ({quotations.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`px-3 py-2 rounded-t-lg font-semibold transition-colors flex items-center space-x-1.5 ${
              activeTab === 'payments' ? 'bg-slate-50 text-slate-900' : 'text-slate-400 hover:text-white'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Receipts ({payments.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`px-3 py-2 rounded-t-lg font-semibold transition-colors flex items-center space-x-1.5 ${
              activeTab === 'notifications' ? 'bg-slate-50 text-slate-900' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-6">
        {actionSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs flex items-center justify-between shadow-xs animate-in fade-in">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="font-semibold">{actionSuccess}</span>
            </div>
            <button onClick={() => setActionSuccess(null)} className="text-emerald-700 hover:text-emerald-900 text-xs">
              ✕
            </button>
          </div>
        )}

        {/* ===================== TAB 1: OVERVIEW ===================== */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Welcome Banner */}
            <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-2xl p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-bold">Welcome, {customer?.contact_person || user?.full_name}!</h1>
                  <span className="bg-blue-500/30 px-2.5 py-0.5 rounded-full text-xs font-mono font-bold border border-blue-400/40">
                    {customer?.customer_code}
                  </span>
                </div>
                <p className="text-blue-100 text-xs max-w-xl">
                  {customer?.company_name} • Managed Corporate Services &amp; Regulatory Compliance Vault.
                </p>
                {customer?.gstin && (
                  <p className="text-[11px] text-blue-200">GSTIN: {customer.gstin} | PAN: {customer.pan_number || 'N/A'}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setIsServiceModalOpen(true)}
                  className="px-3.5 py-2 bg-white text-blue-800 hover:bg-blue-50 font-semibold rounded-lg text-xs shadow-xs transition-colors flex items-center space-x-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Request New Service</span>
                </button>
                <button
                  onClick={() => setIsDocModalOpen(true)}
                  className="px-3.5 py-2 bg-blue-600/80 hover:bg-blue-600 text-white font-semibold rounded-lg text-xs border border-blue-400/30 transition-colors flex items-center space-x-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Document</span>
                </button>
              </div>
            </div>

            {/* Key KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">Active Applications</div>
                  <div className="text-lg font-bold text-slate-900">{stats?.active_applications ?? 0} In Progress</div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">Completed Services</div>
                  <div className="text-lg font-bold text-slate-900">{stats?.completed_applications ?? 0} Delivered</div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  stats?.balance_due > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
                }`}>
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">Outstanding Balance</div>
                  <div className={`text-lg font-bold ${stats?.balance_due > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                    ₹{(stats?.balance_due ?? 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-3">
                <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">Verified Vault Documents</div>
                  <div className="text-lg font-bold text-slate-900">
                    {stats?.verified_documents ?? 0} of {stats?.total_documents ?? 0}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Two-Column View */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Ongoing Cases */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-blue-600" /> Active Service Filings
                  </h3>
                  <button onClick={() => setActiveTab('applications')} className="text-xs text-blue-600 font-semibold hover:underline">
                    View All →
                  </button>
                </div>

                {applications.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No active service applications right now.</p>
                ) : (
                  <div className="space-y-3">
                    {applications.slice(0, 3).map((app) => (
                      <div key={app.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-blue-600">{app.application_number}</span>
                          <Badge status={app.status} size="sm" />
                        </div>
                        <h4 className="font-semibold text-xs text-slate-900">{app.service_name}</h4>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                          <span>Consultant: {app.assigned_consultant}</span>
                          <span>Est. Completion: {app.expected_completion_date || 'In Progress'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pending Billing */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <Receipt className="w-4 h-4 text-amber-500" /> Invoices &amp; Statements
                  </h3>
                  <button onClick={() => setActiveTab('invoices')} className="text-xs text-blue-600 font-semibold hover:underline">
                    Manage Billing →
                  </button>
                </div>

                {invoices.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No invoices issued.</p>
                ) : (
                  <div className="space-y-3">
                    {invoices.slice(0, 3).map((inv) => (
                      <div key={inv.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-mono font-bold text-slate-900">{inv.invoice_number}</div>
                          <div className="text-[11px] text-slate-500">Date: {inv.invoice_date} • Due: {inv.due_date}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-900">₹{inv.grand_total.toLocaleString('en-IN')}</div>
                          {inv.balance_due > 0 ? (
                            <span className="text-[11px] font-semibold text-rose-600">Due: ₹{inv.balance_due.toLocaleString('en-IN')}</span>
                          ) : (
                            <span className="text-[11px] font-semibold text-emerald-600">Fully Paid</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===================== TAB 2: APPLICATIONS ===================== */}
        {activeTab === 'applications' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div>
                <h2 className="font-bold text-sm text-slate-900">Corporate Service Applications</h2>
                <p className="text-xs text-slate-500">Track statutory filing milestones, appointed consultants, and turnaround dates.</p>
              </div>
              <button
                onClick={() => setIsServiceModalOpen(true)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs shadow-xs transition-colors flex items-center space-x-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Request Service</span>
              </button>
            </div>

            <div className="space-y-4">
              {applications.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
                  No service applications registered under your account yet. Click "Request Service" to begin!
                </div>
              ) : (
                applications.map((app) => (
                  <div key={app.id} className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4 hover:border-blue-300 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-sm font-bold text-blue-600">{app.application_number}</span>
                          <span className="text-xs text-slate-400">•</span>
                          <span className="text-xs font-semibold text-slate-700">{app.category}</span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 mt-1">{app.service_name}</h3>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge status={app.status} />
                        <span className="text-xs font-semibold text-slate-500">Priority: {app.priority}</span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-slate-600">
                        <span>Milestone Progress</span>
                        <span>{app.progress_percentage}% Completed</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            app.status === 'Completed' ? 'bg-emerald-500' : 'bg-blue-600'
                          }`}
                          style={{ width: `${app.progress_percentage}%` }}
                        />
                      </div>
                    </div>

                    {/* Details Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg text-xs text-slate-600">
                      <div>
                        <span className="text-slate-400">Assigned Consultant:</span>{' '}
                        <span className="font-semibold text-slate-800">{app.assigned_consultant}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Submission Date:</span>{' '}
                        <span className="font-semibold text-slate-800">{app.submission_date || '-'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Target Date:</span>{' '}
                        <span className="font-semibold text-slate-800">{app.expected_completion_date || 'In Progress'}</span>
                      </div>
                    </div>

                    {/* Milestone Timeline History */}
                    {app.status_history && app.status_history.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Audit Milestone History</span>
                        <div className="space-y-1.5">
                          {app.status_history.map((h: any, i: number) => (
                            <div key={i} className="flex items-start space-x-2 text-xs">
                              <span className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                              <div>
                                <span className="font-semibold text-slate-800">{h.status}:</span>{' '}
                                <span className="text-slate-600">{h.comments || 'Status updated'}</span>
                                <span className="text-[10px] text-slate-400 ml-2">
                                  ({new Date(h.created_at).toLocaleDateString('en-IN')})
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ===================== TAB 3: DOCUMENTS ===================== */}
        {activeTab === 'documents' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div>
                <h2 className="font-bold text-sm text-slate-900">Corporate Document Vault</h2>
                <p className="text-xs text-slate-500">Safeguard company incorporation papers, MOA/AOA, KYC, and MCA certificates.</p>
              </div>
              <button
                onClick={() => setIsDocModalOpen(true)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs shadow-xs transition-colors flex items-center space-x-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload New File</span>
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-4">Ref Code</th>
                      <th className="py-3 px-4">Document Title</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Verification</th>
                      <th className="py-3 px-4">Expiry Date</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {documents.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          No documents uploaded yet. Click "Upload New File" to add files to your vault.
                        </td>
                      </tr>
                    ) : (
                      documents.map((doc) => (
                        <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-blue-600">{doc.document_code}</td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{doc.title}</div>
                            <div className="text-[11px] text-slate-400">{doc.file_name} • {(doc.file_size / 1024).toFixed(0)} KB</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 font-medium">{doc.category}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              doc.verification_status === 'Verified' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                              doc.verification_status === 'Rejected' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                              'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {doc.verification_status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-600">{doc.expiry_date || 'No Expiry'}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => downloadFileBlob(documentsApi.getDownloadUrl(doc.id), doc.file_name)}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Download File"
                            >
                              <Download className="w-3.5 h-3.5" /> Download
                            </button>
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

        {/* ===================== TAB 4: INVOICES & BILLING ===================== */}
        {activeTab === 'invoices' && (
          <div className="space-y-4">
            {stats?.balance_due > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <span className="font-bold">Pending Payment Notice:</span> You have an outstanding balance of{' '}
                    <span className="font-bold text-rose-600">₹{stats.balance_due.toLocaleString('en-IN')}</span> across your invoices.
                  </div>
                </div>
                <div className="font-semibold text-slate-700">Bank Transfer / UPI payments accepted below.</div>
              </div>
            )}

            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-4">Invoice #</th>
                      <th className="py-3 px-4">Invoice Date</th>
                      <th className="py-3 px-4">Due Date</th>
                      <th className="py-3 px-4">Total Amount</th>
                      <th className="py-3 px-4">Paid</th>
                      <th className="py-3 px-4">Balance Due</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoices.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-400">
                          No invoices issued for your account.
                        </td>
                      </tr>
                    ) : (
                      invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-blue-600">{inv.invoice_number}</td>
                          <td className="py-3 px-4 text-slate-600">{inv.invoice_date}</td>
                          <td className="py-3 px-4 text-slate-600">{inv.due_date}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">₹{inv.grand_total.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 text-slate-600">₹{inv.paid_amount.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 font-bold text-rose-600">₹{inv.balance_due.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4"><Badge status={inv.status} size="sm" /></td>
                          <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={() => downloadFileBlob(financeApi.getInvoicePdfUrl(inv.id), `Invoice_${inv.invoice_number.replace(/\//g, '_')}.pdf`)}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Download PDF"
                            >
                              <Download className="w-3.5 h-3.5" /> PDF
                            </button>
                            {inv.status === 'Processing' ? (
                              <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded text-[11px] font-semibold inline-flex items-center">
                                Processing Verification
                              </span>
                            ) : inv.balance_due > 0 && (
                              <button
                                onClick={() => {
                                  setSelectedInvoiceId(inv.id);
                                  setPayForm({
                                    amount: inv.balance_due,
                                    payment_method: 'UPI / NetBanking',
                                    transaction_reference: '',
                                    notes: `Payment for ${inv.invoice_number}`,
                                  });
                                  setIsPayModalOpen(true);
                                }}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1 shadow-xs"
                              >
                                {inv.status === 'UTR Rejected' ? 'Resubmit UTR' : 'Submit UTR'}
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

        {/* ===================== TAB 5: QUOTATIONS ===================== */}
        {activeTab === 'quotations' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-4">Proposal Ref</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Valid Until</th>
                      <th className="py-3 px-4">Subtotal</th>
                      <th className="py-3 px-4">GST (18%)</th>
                      <th className="py-3 px-4">Total Estimate</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {quotations.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-400">
                          No pending proposals or quotations.
                        </td>
                      </tr>
                    ) : (
                      quotations.map((quot) => (
                        <tr key={quot.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-blue-600">{quot.quotation_number}</td>
                          <td className="py-3 px-4 text-slate-600">{quot.quotation_date}</td>
                          <td className="py-3 px-4 text-slate-600">{quot.valid_until}</td>
                          <td className="py-3 px-4 text-slate-600">₹{quot.subtotal.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 text-slate-600">₹{quot.gst_amount.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">₹{quot.grand_total.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4"><Badge status={quot.status} size="sm" /></td>
                          <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={() => downloadFileBlob(financeApi.getQuotationPdfUrl(quot.id), `Proposal_${quot.quotation_number.replace(/\//g, '_')}.pdf`)}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" /> Proposal PDF
                            </button>
                            {(quot.status === 'Draft' || quot.status === 'Sent') && (
                              <>
                                <button
                                  onClick={async () => {
                                    await portalApi.respondToQuotation(quot.id, 'accept');
                                    loadPortalData();
                                  }}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                                >
                                  Accept
                                </button>
                                <button
                                  onClick={async () => {
                                    await portalApi.respondToQuotation(quot.id, 'reject');
                                    loadPortalData();
                                  }}
                                  className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                                >
                                  Reject
                                </button>
                              </>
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

        {/* ===================== TAB 6: RECEIPTS ===================== */}
        {activeTab === 'payments' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-4">Receipt Ref</th>
                      <th className="py-3 px-4">Invoice #</th>
                      <th className="py-3 px-4">Payment Method</th>
                      <th className="py-3 px-4">Transaction UTR / Ref</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4 text-right">Amount Received</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          No payment receipts recorded yet.
                        </td>
                      </tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-blue-600">{p.payment_number}</td>
                          <td className="py-3 px-4 font-mono text-slate-700">{p.invoice_number}</td>
                          <td className="py-3 px-4 text-slate-600">{p.payment_method}</td>
                          <td className="py-3 px-4 font-mono text-slate-500">{p.transaction_reference || 'N/A'}</td>
                          <td className="py-3 px-4 text-slate-600">{p.payment_date}</td>
                          <td className="py-3 px-4 font-bold text-emerald-600 text-right">₹{p.amount.toLocaleString('en-IN')}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===================== TAB 7: NOTIFICATIONS ===================== */}
        {activeTab === 'notifications' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div>
                <h2 className="font-bold text-sm text-slate-900">Account Notifications</h2>
                <p className="text-xs text-slate-500">Updates on your service applications, documents, and billing.</p>
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={async () => {
                    await portalApi.markAllNotificationsRead();
                    loadPortalData();
                  }}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold transition-colors"
                >
                  Mark All Read
                </button>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-xs divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  No notifications yet.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 flex items-start justify-between gap-4 ${!n.is_read ? 'bg-blue-50/40' : ''}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                        <span className="text-xs font-bold text-slate-900">{n.title}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">{n.type}</span>
                      </div>
                      <p className="text-xs text-slate-600">{n.message}</p>
                      <p className="text-[10px] text-slate-400">
                        {n.created_at ? new Date(n.created_at).toLocaleString('en-IN') : ''}
                      </p>
                    </div>
                    {!n.is_read && (
                      <button
                        onClick={async () => {
                          await portalApi.markNotificationRead(n.id);
                          loadPortalData();
                        }}
                        className="px-2.5 py-1 bg-white border border-slate-200 hover:border-blue-500 text-slate-700 hover:text-blue-600 rounded text-[11px] font-semibold shrink-0"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* ==================== MODAL 1: REQUEST NEW SERVICE ==================== */}
      {isServiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Request Corporate Compliance Service</h3>
              <button onClick={() => setIsServiceModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleServiceSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Service Required *</label>
                <select
                  value={serviceForm.service_name}
                  onChange={(e) => setServiceForm({ ...serviceForm, service_name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
                >
                  <option value="Private Limited Company Incorporation">Private Limited Company Incorporation</option>
                  <option value="GST Registration & First Filing">GST Registration &amp; First Filing</option>
                  <option value="Trademark Registration & Search">Trademark Registration &amp; Search</option>
                  <option value="Annual MCA ROC Compliance Filing">Annual MCA ROC Compliance Filing</option>
                  <option value="Director KYC & Statutory Registers">Director KYC &amp; Statutory Registers</option>
                  <option value="FSSAI Food License Application">FSSAI Food License Application</option>
                  <option value="Accounting & Monthly Bookkeeping Package">Accounting &amp; Monthly Bookkeeping Package</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Priority</label>
                <select
                  value={serviceForm.priority}
                  onChange={(e) => setServiceForm({ ...serviceForm, priority: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
                >
                  <option value="Low">Low - Normal Timeline</option>
                  <option value="Medium">Medium - Standard (Recommended)</option>
                  <option value="High">High - Urgent Statutory Deadline</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Special Requirements / Case Notes</label>
                <textarea
                  rows={3}
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                  placeholder="Share details, specific entity names, or compliance goals..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsServiceModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-xs"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 2: UPLOAD DOCUMENT ==================== */}
      {isDocModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Upload KYC / Statutory Document to Vault</h3>
              <button onClick={() => setIsDocModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleDocSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Director PAN Card, Certificate of Incorporation..."
                  value={docForm.title}
                  onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    value={docForm.category}
                    onChange={(e) => setDocForm({ ...docForm, category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
                  >
                    <option value="Identity Proof">Identity Proof (Aadhaar/Passport)</option>
                    <option value="PAN/GST Document">PAN / GST Document</option>
                    <option value="Incorporation Cert">Incorporation Certificate</option>
                    <option value="MOA/AOA">MOA / AOA</option>
                    <option value="Board Resolution">Board Resolution</option>
                    <option value="Address Proof">Address Proof (Utility Bill)</option>
                    <option value="Other">Other Document</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expiry Date (If Any)</label>
                  <input
                    type="date"
                    value={docForm.expiry_date}
                    onChange={(e) => setDocForm({ ...docForm, expiry_date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select File (PDF, PNG, JPG) *</label>
                <input
                  type="file"
                  required
                  accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsDocModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-xs"
                >
                  Upload File
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 3: SUBMIT PAYMENT UTR ==================== */}
      {isPayModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Submit Payment Proof / Transaction UTR</h3>
              <button onClick={() => setIsPayModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handlePaySubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount Paid (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method *</label>
                  <select
                    value={payForm.payment_method}
                    onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
                  >
                    <option value="UPI / NetBanking">UPI / NetBanking</option>
                    <option value="Bank Transfer / NEFT">Bank Transfer / NEFT</option>
                    <option value="IMPS">IMPS Immediate Transfer</option>
                    <option value="Cheque Deposit">Cheque Deposit</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Transaction UTR / Ref # *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 123456789012"
                    value={payForm.transaction_reference}
                    onChange={(e) => setPayForm({ ...payForm, transaction_reference: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Remarks</label>
                <textarea
                  rows={2}
                  value={payForm.notes}
                  onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                  placeholder="Optional bank account or payment details..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Payment Screenshot / Proof <span className="text-rose-500">*</span>
                </label>
                <input
                  type="file"
                  required
                  accept="image/*,.pdf"
                  onChange={(e) => setPayScreenshot(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 file:font-semibold hover:file:bg-slate-200"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsPayModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold rounded-lg shadow-xs"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit UTR Confirmation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Change Password</h3>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-semibold"
              >
                Close
              </button>
            </div>
            {passwordSuccess ? (
              <div className="p-5 space-y-4">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 font-medium">
                  Password updated successfully.
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setIsPasswordModalOpen(false)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setPasswordError(null);
                  if (passwordForm.new_password.length < 6) {
                    setPasswordError('New password must be at least 6 characters.');
                    return;
                  }
                  if (passwordForm.new_password !== passwordForm.confirm_password) {
                    setPasswordError('New password and confirmation do not match.');
                    return;
                  }
                  setPasswordSubmitting(true);
                  try {
                    await portalApi.changePassword({
                      current_password: passwordForm.current_password,
                      new_password: passwordForm.new_password,
                    });
                    setPasswordSuccess(true);
                  } catch (err: any) {
                    setPasswordError(err.response?.data?.detail || 'Failed to update password');
                  } finally {
                    setPasswordSubmitting(false);
                  }
                }}
                className="p-5 space-y-4 text-xs"
              >
                {passwordError && (
                  <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-700">
                    {passwordError}
                  </div>
                )}
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Current Password</label>
                  <div className="relative">
                    <input
                      type={showPwdFields.current ? 'text' : 'password'}
                      required
                      value={passwordForm.current_password}
                      onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                      className="w-full px-3 pr-9 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwdFields((p) => ({ ...p, current: !p.current }))}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                      aria-label={showPwdFields.current ? 'Hide password' : 'Show password'}
                    >
                      {showPwdFields.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">New Password</label>
                  <div className="relative">
                    <input
                      type={showPwdFields.next ? 'text' : 'password'}
                      required
                      value={passwordForm.new_password}
                      onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                      className="w-full px-3 pr-9 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwdFields((p) => ({ ...p, next: !p.next }))}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                      aria-label={showPwdFields.next ? 'Hide password' : 'Show password'}
                    >
                      {showPwdFields.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Confirm New Password</label>
                  <div className="relative">
                    <input
                      type={showPwdFields.confirm ? 'text' : 'password'}
                      required
                      value={passwordForm.confirm_password}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                      className="w-full px-3 pr-9 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwdFields((p) => ({ ...p, confirm: !p.confirm }))}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                      aria-label={showPwdFields.confirm ? 'Hide password' : 'Show password'}
                    >
                      {showPwdFields.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsPasswordModalOpen(false)}
                    className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={passwordSubmitting}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg font-semibold"
                  >
                    {passwordSubmitting ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
