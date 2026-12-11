import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  PhoneCall,
  Search,
  Plus,
  Filter,
  CheckCircle2,
  Calendar,
  Building,
  Mail,
  Phone,
  FileText,
  Briefcase,
  Receipt,
  Eye,
  Edit2,
  Trash2,
  Check,
  X,
  ArrowRight,
  TrendingUp,
  LayoutGrid,
  List,
  AlertCircle,
} from 'lucide-react';
import { crmApi, employeesApi, servicesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Customer, Lead, FollowUp, Employee } from '../types';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { TableSkeleton, CardSkeleton } from '../components/common/TableSkeleton';

interface CRMViewProps {
  initialSubTab?: 'leads' | 'customers' | 'followups';
  initialCustomerId?: number;
  initialLeadId?: number;
  onNavigate?: (view: string, id?: number) => void;
}

export const CRMView: React.FC<CRMViewProps> = ({
  initialSubTab = 'leads',
  initialCustomerId,
  initialLeadId,
  onNavigate,
}) => {
  const { user } = useAuth();
  const isAccountant = user?.role?.name === 'Accountant';
  const [activeTab, setActiveTab] = useState<'leads' | 'customers' | 'followups'>(initialSubTab);
  const [isLoading, setIsLoading] = useState(true);

  // Leads State
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadStatusFilter, setLeadStatusFilter] = useState('All');
  const [leadSearch, setLeadSearch] = useState('');
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [leadViewMode, setLeadViewMode] = useState<'table' | 'kanban'>('table');

  // Customers State
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerTypeFilter, setCustomerTypeFilter] = useState('All');
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomerDetails, setSelectedCustomerDetails] = useState<any>(null);
  const [isCustomerDrawerOpen, setIsCustomerDrawerOpen] = useState(false);

  // Follow-ups State
  const [followups, setFollowups] = useState<FollowUp[]>([]);
  const [followupFilter, setFollowupFilter] = useState<'All' | 'Pending' | 'Completed'>('Pending');
  const [isFollowupModalOpen, setIsFollowupModalOpen] = useState(false);
  const [isPortalAccessModalOpen, setIsPortalAccessModalOpen] = useState(false);
  const [portalPassword, setPortalPassword] = useState('client123');
  const [portalAccessSubmitting, setPortalAccessSubmitting] = useState(false);
  const [portalAccessError, setPortalAccessError] = useState<string | null>(null);
  const [portalAccessSuccess, setPortalAccessSuccess] = useState<{ email: string; password: string } | null>(null);
  const [isRevokePortalModalOpen, setIsRevokePortalModalOpen] = useState(false);
  const [revokePortalSubmitting, setRevokePortalSubmitting] = useState(false);

  // Common metadata
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [categories, setCategories] = useState<any[]>([]);

  // Form states
  const [leadForm, setLeadForm] = useState({
    contact_name: '',
    company_name: '',
    email: '',
    phone: '',
    service_interest: 'Company Formation',
    source: 'Website',
    estimated_value: 25000,
    status: 'New',
    assigned_to_id: 1,
    notes: '',
  });

  const [customerForm, setCustomerForm] = useState({
    company_name: '',
    contact_person: '',
    email: '',
    phone: '',
    alt_phone: '',
    address: '',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    customer_type: 'Corporate',
    pan_number: '',
    gstin: '',
    notes: '',
  });

  const [followupForm, setFollowupForm] = useState({
    scheduled_date: new Date().toISOString().slice(0, 16),
    type: 'Call',
    priority: 'Medium',
    notes: '',
    assigned_to_id: 1,
    lead_id: undefined as number | undefined,
    customer_id: undefined as number | undefined,
  });

  useEffect(() => {
    setActiveTab(initialSubTab);
  }, [initialSubTab]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const results = await Promise.allSettled([
        crmApi.getLeads(),
        crmApi.getCustomers(),
        crmApi.getFollowUps(),
        employeesApi.getEmployees(),
        servicesApi.getCategories(),
      ]);
      if (results[0].status === 'fulfilled') setLeads(results[0].value.data);
      if (results[1].status === 'fulfilled') setCustomers(results[1].value.data);
      if (results[2].status === 'fulfilled') setFollowups(results[2].value.data);
      if (results[3].status === 'fulfilled') setEmployees(results[3].value.data);
      if (results[4].status === 'fulfilled') setCategories(results[4].value.data);

      if (initialCustomerId) {
        openCustomerDetails(initialCustomerId);
      }
    } catch (err) {
      console.error('Error loading CRM data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCustomerDetails = async (id: number) => {
    try {
      const res = await crmApi.getCustomerDetails(id);
      setSelectedCustomerDetails(res.data);
      setIsCustomerDrawerOpen(true);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Error deleting customer');
    }
  };

  // ------------------ Lead Actions ------------------
  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingLead) {
        await crmApi.updateLead(editingLead.id, leadForm);
      } else {
        await crmApi.createLead(leadForm);
      }
      setIsLeadModalOpen(false);
      setEditingLead(null);
      const res = await crmApi.getLeads();
      setLeads(res.data);
    } catch (err) {
      console.error(err);
      alert('Failed to save lead');
    }
  };

  const handleConvertLead = async (leadId: number) => {
    if (!confirm('Convert this lead to a registered Customer? This will create a client account in BizFlow.')) return;
    try {
      const res = await crmApi.convertLead(leadId);
      alert('Lead successfully converted to Customer!');
      loadData();
      if (res.data?.customer?.id) {
        openCustomerDetails(res.data.customer.id);
      }
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Error converting lead');
    }
  };

  const handleDeleteLead = async (leadId: number) => {
    if (!confirm('Are you sure you want to delete this lead?')) return;
    try {
      await crmApi.deleteLead(leadId);
      setLeads(leads.filter((l) => l.id !== leadId));
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Error deleting customer');
    }
  };

  // ------------------ Customer Actions ------------------
  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCustomer) {
        await crmApi.updateCustomer(editingCustomer.id, customerForm);
      } else {
        await crmApi.createCustomer(customerForm);
      }
      setIsCustomerModalOpen(false);
      setEditingCustomer(null);
      const res = await crmApi.getCustomers();
      setCustomers(res.data);
    } catch (err) {
      console.error(err);
      alert('Failed to save customer');
    }
  };

  const handleDeleteCustomer = async (id: number) => {
    if (!confirm('Are you sure you want to delete this customer record?')) return;
    try {
      await crmApi.deleteCustomer(id);
      setCustomers(customers.filter((c) => c.id !== id));
      if (selectedCustomerDetails?.customer?.id === id) {
        setIsCustomerDrawerOpen(false);
      }
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Error deleting customer');
    }
  };

  // ------------------ Follow-up Actions ------------------
  const handleToggleFollowup = async (id: number) => {
    try {
      await crmApi.toggleFollowUp(id);
      const res = await crmApi.getFollowUps();
      setFollowups(res.data);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Error deleting customer');
    }
  };

  const handleSaveFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await crmApi.createFollowUp(followupForm);
      setIsFollowupModalOpen(false);
      const res = await crmApi.getFollowUps();
      setFollowups(res.data);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Error deleting customer');
    }
  };

  // Filtered Leads
  const filteredLeads = leads.filter((l) => {
    const matchStatus = leadStatusFilter === 'All' || l.status === leadStatusFilter;
    const matchSearch =
      leadSearch === '' ||
      l.contact_name.toLowerCase().includes(leadSearch.toLowerCase()) ||
      (l.company_name && l.company_name.toLowerCase().includes(leadSearch.toLowerCase())) ||
      l.lead_code.toLowerCase().includes(leadSearch.toLowerCase()) ||
      l.service_interest.toLowerCase().includes(leadSearch.toLowerCase());
    return matchStatus && matchSearch;
  });

  // Filtered Customers
  const filteredCustomers = customers.filter((c) => {
    const matchType = customerTypeFilter === 'All' || c.customer_type === customerTypeFilter;
    const matchSearch =
      customerSearch === '' ||
      c.company_name.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.contact_person.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.customer_code.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.email.toLowerCase().includes(customerSearch.toLowerCase()) ||
      (c.city && c.city.toLowerCase().includes(customerSearch.toLowerCase()));
    return matchType && matchSearch;
  });

  // Filtered Followups
  const filteredFollowups = followups.filter((f) => {
    if (followupFilter === 'Pending') return !f.is_completed;
    if (followupFilter === 'Completed') return f.is_completed;
    return true;
  });

  const LEAD_STAGES = ['New', 'Contacted', 'Interested', 'Proposal Sent', 'Converted', 'Lost'];

  return (
    <div className="space-y-6">
      {/* Sub-navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center space-x-2 border-b sm:border-b-0 pb-2 sm:pb-0">
          <button
            onClick={() => setActiveTab('leads')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'leads'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Leads ({leads.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('customers')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'customers'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>Customers ({customers.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('followups')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'followups'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <PhoneCall className="w-4 h-4" />
            <span>Follow-ups ({followups.filter((f) => !f.is_completed).length})</span>
          </button>
        </div>

        {!isAccountant && (
        <div>
          {activeTab === 'leads' && (
            <button
              onClick={() => {
                setEditingLead(null);
                setLeadForm({
                  contact_name: '',
                  company_name: '',
                  email: '',
                  phone: '',
                  service_interest: 'Company Formation',
                  source: 'Website',
                  estimated_value: 25000,
                  status: 'New',
                  assigned_to_id: employees.find((e) => e.role === 'Consultant')?.id || employees[0]?.id || 1,
                  notes: '',
                });
                setIsLeadModalOpen(true);
              }}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>New Lead</span>
            </button>
          )}

          {activeTab === 'customers' && (
            <button
              onClick={() => {
                setEditingCustomer(null);
                setCustomerForm({
                  company_name: '',
                  contact_person: '',
                  email: '',
                  phone: '',
                  alt_phone: '',
                  address: '',
                  city: 'Mumbai',
                  state: 'Maharashtra',
                  pincode: '400001',
                  customer_type: 'Corporate',
                  pan_number: '',
                  gstin: '',
                  notes: '',
                });
                setIsCustomerModalOpen(true);
              }}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Register Customer</span>
            </button>
          )}

          {activeTab === 'followups' && (
            <button
              onClick={() => setIsFollowupModalOpen(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Follow-up</span>
            </button>
          )}
        </div>
        )}
      </div>

      {/* ======================= TAB 1: LEADS ======================= */}
      {activeTab === 'leads' && (
        <div className="space-y-4">
          {/* Controls: Search, Status Filter, View Toggle */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
            <div className="flex items-center space-x-2 w-full sm:w-80">
              <div className="relative w-full">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search leads by name, company, code..."
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2 w-full sm:w-auto justify-between sm:justify-end">
              <div className="flex items-center space-x-1.5 overflow-x-auto py-1">
                {['All', ...LEAD_STAGES].map((st) => (
                  <button
                    key={st}
                    onClick={() => setLeadStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      leadStatusFilter === st
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="flex items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50 shrink-0">
                <button
                  onClick={() => setLeadViewMode('table')}
                  className={`p-1.5 rounded-md ${
                    leadViewMode === 'table' ? 'bg-white shadow-xs text-blue-600' : 'text-slate-400'
                  }`}
                  title="Table View"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setLeadViewMode('kanban')}
                  className={`p-1.5 rounded-md ${
                    leadViewMode === 'kanban' ? 'bg-white shadow-xs text-blue-600' : 'text-slate-400'
                  }`}
                  title="Kanban Board View"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Table View */}
          {leadViewMode === 'table' ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-4">Lead Ref</th>
                      <th className="py-3 px-4">Contact & Company</th>
                      <th className="py-3 px-4">Service Interest</th>
                      <th className="py-3 px-4">Est. Value</th>
                      <th className="py-3 px-4">Stage</th>
                      <th className="py-3 px-4">Assigned To</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isLoading ? (
                      <TableSkeleton columns={7} rows={6} />
                    ) : filteredLeads.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          No leads matching the criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredLeads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-blue-600">
                            {lead.lead_code}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">{lead.contact_name}</div>
                            <div className="text-[11px] text-slate-500">
                              {lead.company_name || 'Individual'} • {lead.phone}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-medium text-slate-700">{lead.service_interest}</span>
                            <div className="text-[10px] text-slate-400">Source: {lead.source}</div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            ₹{lead.estimated_value.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-4">
                            <Badge status={lead.status} />
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {lead.assigned_to_name || 'Unassigned'}
                          </td>
                          <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                            {!isAccountant && lead.status !== 'Converted' && (
                              <button
                                onClick={() => handleConvertLead(lead.id)}
                                title="Convert to Customer"
                                className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" /> Convert
                              </button>
                            )}
                            {!isAccountant && (
                            <>
                            <button
                              onClick={() => {
                                setEditingLead(lead);
                                setLeadForm({
                                  contact_name: lead.contact_name,
                                  company_name: lead.company_name || '',
                                  email: lead.email,
                                  phone: lead.phone,
                                  service_interest: lead.service_interest,
                                  source: lead.source,
                                  estimated_value: lead.estimated_value,
                                  status: lead.status,
                                  assigned_to_id: lead.assigned_to_id || employees[0]?.id || 1,
                                  notes: lead.notes || '',
                                });
                                setIsLeadModalOpen(true);
                              }}
                              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded"
                              title="Edit Lead"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteLead(lead.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded"
                              title="Delete Lead"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
          ) : (
            /* Kanban Board View */
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {LEAD_STAGES.map((stage) => {
                const stageLeads = filteredLeads.filter((l) => l.status === stage);
                return (
                  <div
                    key={stage}
                    className="bg-slate-100/70 p-3 rounded-xl border border-slate-200 min-h-[420px] flex flex-col"
                  >
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200">
                      <span className="text-xs font-bold text-slate-800">{stage}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-700">
                        {stageLeads.length}
                      </span>
                    </div>

                    <div className="space-y-2.5 flex-1 overflow-y-auto">
                      {isLoading ? (
                        Array.from({ length: 2 }).map((_, i) => (
                          <div key={i} className="bg-white/80 p-3 rounded-lg border border-slate-200 animate-pulse space-y-2">
                            <div className="h-3 bg-slate-200 rounded w-1/3" />
                            <div className="h-4 bg-slate-200 rounded w-2/3" />
                            <div className="h-3 bg-slate-100 rounded w-1/2" />
                          </div>
                        ))
                      ) : (
                        stageLeads.map((lead) => (
                        <div
                          key={lead.id}
                          className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:border-blue-400 transition-all text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] text-blue-600 font-bold">
                              {lead.lead_code}
                            </span>
                            <span className="font-semibold text-slate-900">
                              ₹{(lead.estimated_value / 1000).toFixed(0)}k
                            </span>
                          </div>
                          <div className="font-semibold text-slate-800 mt-1">{lead.contact_name}</div>
                          <div className="text-[11px] text-slate-500 truncate">{lead.company_name}</div>
                          <div className="mt-1 text-[11px] text-slate-600 font-medium">
                            {lead.service_interest}
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                            <span>{lead.assigned_to_name?.split(' ')[0]}</span>
                            {lead.status !== 'Converted' && (
                              <button
                                onClick={() => handleConvertLead(lead.id)}
                                className="text-blue-600 font-semibold hover:underline"
                              >
                                Convert →
                              </button>
                            )}
                          </div>
                        </div>
                      )))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================= TAB 2: CUSTOMERS ======================= */}
      {activeTab === 'customers' && (
        <div className="space-y-4">
          {/* Controls: Search & Type Filter */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
            <div className="flex items-center space-x-2 w-full sm:w-80">
              <div className="relative w-full">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search customers by company, person, GSTIN..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-500">Type:</span>
              {['All', 'Corporate', 'SME', 'Individual'].map((t) => (
                <button
                  key={t}
                  onClick={() => setCustomerTypeFilter(t)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    customerTypeFilter === t
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Customers Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Client ID</th>
                    <th className="py-3 px-4">Enterprise Details</th>
                    <th className="py-3 px-4">Primary Contact</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Tax Identifiers</th>
                    <th className="py-3 px-4 text-center">Cases</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <TableSkeleton columns={7} rows={6} />
                  ) : filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No clients found matching the query.
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((cust) => (
                      <tr key={cust.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-blue-600">
                          {cust.customer_code}
                        </td>
                        <td className="py-3 px-4">
                          <div
                            onClick={() => openCustomerDetails(cust.id)}
                            className="font-bold text-slate-900 hover:text-blue-600 cursor-pointer flex items-center gap-1.5"
                          >
                            <span>{cust.company_name}</span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            <span className="rounded bg-slate-100 px-1 py-0.2 mr-1">
                              {cust.customer_type}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{cust.contact_person}</div>
                          <div className="text-[11px] text-slate-500">{cust.phone}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {cust.city}, {cust.state}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                          <div>GSTIN: {cust.gstin || 'Unregistered'}</div>
                          <div>PAN: {cust.pan_number || '-'}</div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
                            {cust.applications_count || 0}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => openCustomerDetails(cust.id)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded"
                            title="View Full Profile"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {!isAccountant && (
                          <>
                          <button
                            onClick={() => {
                              setEditingCustomer(cust);
                              setCustomerForm({
                                company_name: cust.company_name,
                                contact_person: cust.contact_person,
                                email: cust.email,
                                phone: cust.phone,
                                alt_phone: cust.alt_phone || '',
                                address: cust.address || '',
                                city: cust.city || '',
                                state: cust.state || '',
                                pincode: cust.pincode || '',
                                customer_type: cust.customer_type,
                                pan_number: cust.pan_number || '',
                                gstin: cust.gstin || '',
                                notes: cust.notes || '',
                              });
                              setIsCustomerModalOpen(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded"
                            title="Edit Customer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteCustomer(cust.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded"
                            title="Delete Customer"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* ======================= TAB 3: FOLLOW-UPS ======================= */}
      {activeTab === 'followups' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200">
            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-500">Status Filter:</span>
              {(['Pending', 'Completed', 'All'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setFollowupFilter(st)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    followupFilter === st
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {isLoading ? (
              <div className="col-span-full">
                <CardSkeleton count={3} />
              </div>
            ) : filteredFollowups.length === 0 ? (
              <div className="col-span-full py-12 text-center text-xs text-slate-400 bg-white rounded-xl border border-slate-200">
                No follow-ups in this view.
              </div>
            ) : (
              filteredFollowups.map((f) => (
                <div
                  key={f.id}
                  className={`p-4 rounded-xl border bg-white shadow-xs space-y-3 transition-colors ${
                    f.is_completed ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-900">{f.target_name}</span>
                      <div className="flex items-center space-x-1.5 mt-1">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          {f.type}
                        </span>
                        <Badge status={f.priority} size="sm" />
                      </div>
                    </div>
                    {!isAccountant ? (
                    <button
                      onClick={() => handleToggleFollowup(f.id)}
                      className={`p-1 rounded-md border text-xs font-semibold flex items-center gap-1 transition-colors ${
                        f.is_completed
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-slate-300 text-slate-600 hover:border-emerald-600 hover:text-emerald-600'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{f.is_completed ? 'Completed' : 'Mark Done'}</span>
                    </button>
                    ) : (
                    <span
                      className={`px-2 py-1 rounded-md border text-xs font-semibold flex items-center gap-1 ${
                        f.is_completed
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-50 text-slate-500 border-slate-200'
                      }`}
                    >
                      {f.is_completed ? 'Completed' : 'Pending'}
                    </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-3 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    {f.notes || 'No notes specified.'}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {new Date(f.scheduled_date).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span>Assigned: {f.assigned_to_name?.split(' ')[0]}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ======================= MODAL: CREATE/EDIT LEAD ======================= */}
      <Modal
        isOpen={isLeadModalOpen}
        onClose={() => setIsLeadModalOpen(false)}
        title={editingLead ? 'Edit CRM Lead' : 'Create New Lead'}
        subtitle="Capture new corporate services prospective client details"
        maxWidth="lg"
      >
        <form onSubmit={handleSaveLead} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Contact Name *</label>
              <input
                type="text"
                required
                value={leadForm.contact_name}
                onChange={(e) => setLeadForm({ ...leadForm, contact_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Company / Entity</label>
              <input
                type="text"
                value={leadForm.company_name}
                onChange={(e) => setLeadForm({ ...leadForm, company_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={leadForm.email}
                onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={leadForm.phone}
                onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Service Interest</label>
              <select
                value={leadForm.service_interest}
                onChange={(e) => setLeadForm({ ...leadForm, service_interest: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Lead Source</label>
              <select
                value={leadForm.source}
                onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {['Website', 'Referral', 'Partner', 'Direct Inquiry', 'LinkedIn'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Estimated Value (₹)</label>
              <input
                type="number"
                value={leadForm.estimated_value}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, estimated_value: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Pipeline Stage</label>
              <select
                value={leadForm.status}
                onChange={(e) => setLeadForm({ ...leadForm, status: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {LEAD_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Assign Consultant</label>
              <select
                value={leadForm.assigned_to_id}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, assigned_to_id: parseInt(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {employees.filter((emp) => emp.role === 'Consultant').map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name} ({emp.department})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Notes & Next Actions</label>
            <textarea
              rows={3}
              value={leadForm.notes}
              onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              placeholder="Client requirements, background, target deadline..."
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsLeadModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              {editingLead ? 'Update Lead' : 'Create Lead'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ======================= MODAL: REGISTER/EDIT CUSTOMER ======================= */}
      <Modal
        isOpen={isCustomerModalOpen}
        onClose={() => setIsCustomerModalOpen(false)}
        title={editingCustomer ? 'Edit Client Profile' : 'Register Corporate Client'}
        subtitle="Maintain KYC, address, and statutory identifiers for billing"
        maxWidth="2xl"
      >
        <form onSubmit={handleSaveCustomer} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Company / Entity Name *</label>
              <input
                type="text"
                required
                value={customerForm.company_name}
                onChange={(e) => setCustomerForm({ ...customerForm, company_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Contact Person *</label>
              <input
                type="text"
                required
                value={customerForm.contact_person}
                onChange={(e) => setCustomerForm({ ...customerForm, contact_person: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={customerForm.email}
                onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Primary Phone *</label>
              <input
                type="text"
                required
                value={customerForm.phone}
                onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Customer Type</label>
              <select
                value={customerForm.customer_type}
                onChange={(e) => setCustomerForm({ ...customerForm, customer_type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {['Corporate', 'SME', 'Individual', 'Foreign Enterprise'].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">GSTIN Number</label>
              <input
                type="text"
                placeholder="e.g. 27AABCN1234P1Z5"
                value={customerForm.gstin}
                onChange={(e) => setCustomerForm({ ...customerForm, gstin: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 uppercase"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">PAN Number</label>
              <input
                type="text"
                placeholder="e.g. AABCN1234P"
                value={customerForm.pan_number}
                onChange={(e) => setCustomerForm({ ...customerForm, pan_number: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Registered Office Address</label>
            <input
              type="text"
              value={customerForm.address}
              onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              placeholder="Plot / Building / Sector / Street..."
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={customerForm.city}
                onChange={(e) => setCustomerForm({ ...customerForm, city: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">State / UT</label>
              <input
                type="text"
                value={customerForm.state}
                onChange={(e) => setCustomerForm({ ...customerForm, state: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">PIN Code</label>
              <input
                type="text"
                value={customerForm.pincode}
                onChange={(e) => setCustomerForm({ ...customerForm, pincode: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCustomerModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              {editingCustomer ? 'Update Client' : 'Register Client'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ======================= MODAL: SCHEDULE FOLLOW-UP ======================= */}
      <Modal
        isOpen={isFollowupModalOpen}
        onClose={() => setIsFollowupModalOpen(false)}
        title="Schedule Follow-up"
        subtitle="Set reminders for calls, meetings, or document collection"
        maxWidth="md"
      >
        <form onSubmit={handleSaveFollowup} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Link to Customer (Optional)</label>
            <select
              value={followupForm.customer_id || ''}
              onChange={(e) =>
                setFollowupForm({
                  ...followupForm,
                  customer_id: e.target.value ? parseInt(e.target.value) : undefined,
                })
              }
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
            >
              <option value="">-- None (Or link to Lead below) --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company_name} ({c.customer_code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Type</label>
              <select
                value={followupForm.type}
                onChange={(e) => setFollowupForm({ ...followupForm, type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {['Call', 'Meeting', 'Email', 'Document Collection'].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={followupForm.priority}
                onChange={(e) => setFollowupForm({ ...followupForm, priority: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {['Low', 'Medium', 'High', 'Urgent'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Scheduled Date & Time *</label>
              <input
                type="datetime-local"
                required
                value={followupForm.scheduled_date}
                onChange={(e) => setFollowupForm({ ...followupForm, scheduled_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Assigned Employee</label>
              <select
                value={followupForm.assigned_to_id}
                onChange={(e) =>
                  setFollowupForm({ ...followupForm, assigned_to_id: parseInt(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {employees.filter((emp) => emp.role === 'Consultant').map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Agenda / Notes *</label>
            <textarea
              required
              rows={3}
              value={followupForm.notes}
              onChange={(e) => setFollowupForm({ ...followupForm, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              placeholder="Details regarding discussion points, document requirements..."
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsFollowupModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              Save Follow-up
            </button>
          </div>
        </form>
      </Modal>

      {/* ======================= MODAL: CUSTOMER 360 PROFILE DRAWER ======================= */}
      {isCustomerDrawerOpen && selectedCustomerDetails && (
        <Modal
          isOpen={isCustomerDrawerOpen}
          onClose={() => setIsCustomerDrawerOpen(false)}
          title={selectedCustomerDetails.customer.company_name}
          subtitle={`Client Code: ${selectedCustomerDetails.customer.customer_code} • ${selectedCustomerDetails.customer.customer_type}`}
          maxWidth="3xl"
        >
          <div className="space-y-6 text-xs">
            {/* Top Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400">Primary Contact</div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                  {selectedCustomerDetails.customer.contact_person}
                </div>
                <div className="text-slate-500">{selectedCustomerDetails.customer.phone}</div>
                <div className="text-slate-500">{selectedCustomerDetails.customer.email}</div>
              </div>

              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400">Statutory Tax IDs</div>
                <div className="font-mono text-slate-800 mt-1">
                  GSTIN: <span className="font-semibold">{selectedCustomerDetails.customer.gstin || 'None'}</span>
                </div>
                <div className="font-mono text-slate-800">
                  PAN: <span className="font-semibold">{selectedCustomerDetails.customer.pan_number || 'None'}</span>
                </div>
              </div>

              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400">Registered Office</div>
                <div className="text-slate-700 mt-0.5">
                  {selectedCustomerDetails.customer.address}
                </div>
                <div className="text-slate-500">
                  {selectedCustomerDetails.customer.city}, {selectedCustomerDetails.customer.state} {selectedCustomerDetails.customer.pincode}
                </div>
              </div>
            </div>

            {/* Client Quick Action Bar */}
            <div className="flex items-center justify-between p-3 bg-blue-50/60 rounded-xl border border-blue-100">
              <span className="text-xs font-semibold text-blue-900">
                Client Actions & Engagement:
              </span>
              <div className="flex items-center space-x-2">
                {user?.role?.name === 'Administrator' && selectedCustomerDetails.customer.portal_access_status === 'none' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPortalPassword('client123');
                      setPortalAccessError(null);
                      setPortalAccessSuccess(null);
                      setIsPortalAccessModalOpen(true);
                    }}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5"
                  >
                    <span>Create Portal Access</span>
                  </button>
                )}
                {user?.role?.name === 'Administrator' && selectedCustomerDetails.customer.portal_access_status === 'active' && (
                  <button
                    type="button"
                    onClick={() => setIsRevokePortalModalOpen(true)}
                    className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5"
                  >
                    <span>Revoke Portal Access</span>
                  </button>
                )}
                {user?.role?.name === 'Administrator' && selectedCustomerDetails.customer.portal_access_status === 'revoked' && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await crmApi.restorePortalAccess(selectedCustomerDetails.customer.id);
                        setSelectedCustomerDetails((prev: any) =>
                          prev
                            ? {
                                ...prev,
                                customer: {
                                  ...prev.customer,
                                  has_portal_access: true,
                                  portal_access_status: 'active',
                                },
                              }
                            : prev
                        );
                      } catch (err: any) {
                        alert(err.response?.data?.detail || 'Failed to restore portal access');
                      }
                    }}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5"
                  >
                    <span>Restore Portal Access</span>
                  </button>
                )}
                {!isAccountant && (
                <button
                  type="button"
                  onClick={() => {
                    setFollowupForm({
                      ...followupForm,
                      customer_id: selectedCustomerDetails.customer.id,
                      notes: `Follow-up with ${selectedCustomerDetails.customer.contact_person} (${selectedCustomerDetails.customer.company_name})`,
                    });
                    setIsFollowupModalOpen(true);
                  }}
                  className="px-2.5 py-1 bg-white hover:bg-slate-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Schedule Follow-up</span>
                </button>
                )}
              </div>
            </div>

            {/* Applications Tab */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-blue-600" /> Service Applications ({selectedCustomerDetails.applications.length})
                </h4>
                {!isAccountant && onNavigate && (
                  <button
                    onClick={() => {
                      setIsCustomerDrawerOpen(false);
                      onNavigate('services_new');
                    }}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded text-xs font-semibold transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Application</span>
                  </button>
                )}
              </div>
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-semibold">
                    <tr>
                      <th className="py-2 px-3">App #</th>
                      <th className="py-2 px-3">Service</th>
                      <th className="py-2 px-3">Priority</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3 text-right">Target Completion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedCustomerDetails.applications.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-slate-400">
                          No service applications filed yet.
                        </td>
                      </tr>
                    ) : (
                      selectedCustomerDetails.applications.map((app: any) => (
                        <tr key={app.id}>
                          <td className="py-2 px-3 font-mono font-bold text-blue-600">
                            {app.application_number}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-800">{app.service_name}</td>
                          <td className="py-2 px-3">
                            <Badge status={app.priority} size="sm" />
                          </td>
                          <td className="py-2 px-3">
                            <Badge status={app.status} size="sm" />
                          </td>
                          <td className="py-2 px-3 text-right text-slate-600">
                            {app.expected_completion_date || '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Invoices & Billing */}
            <div>
              <h4 className="font-bold text-slate-900 text-sm mb-2 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-amber-500" /> Invoices & Ledger ({selectedCustomerDetails.invoices.length})
              </h4>
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-semibold">
                    <tr>
                      <th className="py-2 px-3">Invoice #</th>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Total Amount</th>
                      <th className="py-2 px-3">Balance Due</th>
                      <th className="py-2 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedCustomerDetails.invoices.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-slate-400">
                          No invoices generated.
                        </td>
                      </tr>
                    ) : (
                      selectedCustomerDetails.invoices.map((inv: any) => (
                        <tr key={inv.id}>
                          <td className="py-2 px-3 font-mono font-bold text-blue-600">
                            {inv.invoice_number}
                          </td>
                          <td className="py-2 px-3 text-slate-600">{inv.invoice_date}</td>
                          <td className="py-2 px-3 font-bold text-slate-900">
                            ₹{inv.grand_total.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2 px-3 font-bold text-rose-600">
                            ₹{inv.balance_due.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <Badge status={inv.status} size="sm" />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Documents */}
            <div>
              <h4 className="font-bold text-slate-900 text-sm mb-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-emerald-600" /> KYC & Regulatory Documents ({selectedCustomerDetails.documents.length})
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {selectedCustomerDetails.documents.length === 0 ? (
                  <div className="col-span-2 py-4 text-center text-slate-400 border border-slate-200 rounded-lg">
                    No documents uploaded.
                  </div>
                ) : (
                  selectedCustomerDetails.documents.map((doc: any) => (
                    <div
                      key={doc.id}
                      className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between"
                    >
                      <div className="truncate pr-2">
                        <div className="font-medium text-slate-800 truncate">{doc.title}</div>
                        <div className="text-[10px] text-slate-400">{doc.category}</div>
                      </div>
                      <Badge status={doc.verification_status} size="sm" />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}

      <Modal
        isOpen={isPortalAccessModalOpen}
        onClose={() => setIsPortalAccessModalOpen(false)}
        title="Create Client Portal Access"
      >
        {portalAccessSuccess ? (
          <div className="space-y-4">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 space-y-1.5">
              <div className="font-semibold text-emerald-800">Portal Access Created</div>
              <div>
                <span className="font-medium">Email:</span> {portalAccessSuccess.email}
              </div>
              <div>
                <span className="font-medium">Password:</span> {portalAccessSuccess.password}
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setIsPortalAccessModalOpen(false)}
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
              if (!selectedCustomerDetails?.customer || !portalPassword.trim()) return;
              setPortalAccessSubmitting(true);
              setPortalAccessError(null);
              try {
                const res = await crmApi.createPortalAccess(selectedCustomerDetails.customer.id, {
                  password: portalPassword.trim(),
                });
                setSelectedCustomerDetails((prev: any) =>
                  prev
                    ? {
                        ...prev,
                        customer: {
                          ...prev.customer,
                          has_portal_access: true,
                          portal_access_status: 'active',
                        },
                      }
                    : prev
                );
                setPortalAccessSuccess({
                  email: res.data.email,
                  password: res.data.password,
                });
              } catch (err: any) {
                setPortalAccessError(err.response?.data?.detail || 'Failed to create portal access');
              } finally {
                setPortalAccessSubmitting(false);
              }
            }}
            className="space-y-4"
          >
            {selectedCustomerDetails?.customer && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
                <div className="font-semibold text-slate-900">{selectedCustomerDetails.customer.company_name}</div>
                <div className="text-slate-500 mt-0.5">{selectedCustomerDetails.customer.email}</div>
              </div>
            )}
            {portalAccessError && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                {portalAccessError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Initial Password
              </label>
              <input
                type="text"
                required
                value={portalPassword}
                onChange={(e) => setPortalPassword(e.target.value)}
                placeholder="Enter initial password"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsPortalAccessModalOpen(false)}
                className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={portalAccessSubmitting}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold"
              >
                {portalAccessSubmitting ? 'Creating...' : 'Create Access'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        isOpen={isRevokePortalModalOpen}
        onClose={() => setIsRevokePortalModalOpen(false)}
        title="Revoke Client Portal Access"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Are you sure you want to revoke Client Portal access for{' '}
            <span className="font-semibold text-slate-900">
              {selectedCustomerDetails?.customer?.company_name}
            </span>
            ? They will no longer be able to log in to the Client Portal.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsRevokePortalModalOpen(false)}
              className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={revokePortalSubmitting}
              onClick={async () => {
                if (!selectedCustomerDetails?.customer) return;
                setRevokePortalSubmitting(true);
                try {
                  await crmApi.revokePortalAccess(selectedCustomerDetails.customer.id);
                  setSelectedCustomerDetails((prev: any) =>
                    prev
                      ? {
                          ...prev,
                          customer: {
                            ...prev.customer,
                            has_portal_access: false,
                            portal_access_status: 'revoked',
                          },
                        }
                      : prev
                  );
                  setIsRevokePortalModalOpen(false);
                } catch (err: any) {
                  alert(err.response?.data?.detail || 'Failed to revoke portal access');
                } finally {
                  setRevokePortalSubmitting(false);
                }
              }}
              className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold"
            >
              {revokePortalSubmitting ? 'Revoking...' : 'Revoke Access'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
