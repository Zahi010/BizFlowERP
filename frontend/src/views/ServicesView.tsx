import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  Clock,
  CheckCircle,
  AlertCircle,
  User,
  Calendar,
  Building,
  FileText,
  DollarSign,
  ChevronRight,
  Filter,
  Eye,
  Edit2,
  Trash2,
  MessageSquare,
  History,
  ArrowRight,
  FileCheck2,
} from 'lucide-react';
import { servicesApi, crmApi, employeesApi } from '../services/api';
import { ServiceApplication, ServiceCategory, Customer, Employee } from '../types';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { TableSkeleton } from '../components/common/TableSkeleton';

interface ServicesViewProps {
  initialFilter?: 'all' | 'new' | 'pending' | 'completed';
  initialApplicationId?: number;
  onNavigate?: (view: string) => void;
}

export const ServicesView: React.FC<ServicesViewProps> = ({
  initialFilter = 'all',
  initialApplicationId,
  onNavigate,
}) => {
  const { user } = useAuth();
  const canDeleteApp = user?.role?.name === 'Administrator';
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'completed'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [applications, setApplications] = useState<ServiceApplication[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedPriority, setSelectedPriority] = useState<string>('All');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedAppDetails, setSelectedAppDetails] = useState<any>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingAppId, setEditingAppId] = useState<number | null>(null);

  // Status Update state
  const [newStatus, setNewStatus] = useState<string>('');
  const [statusComment, setStatusComment] = useState<string>('');

  // Form State
  const [form, setForm] = useState({
    customer_id: 1,
    service_category_id: 1,
    service_name: '',
    description: '',
    assigned_to_id: 1 as number | undefined,
    submission_date: new Date().toISOString().slice(0, 10),
    expected_completion_date: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
    priority: 'Medium',
    status: 'New',
    government_fees: 5000,
    professional_fees: 15000,
    notes: '',
  });

  const [editForm, setEditForm] = useState({
    service_name: '',
    assigned_to_id: 1,
    expected_completion_date: '',
    priority: 'Medium',
    government_fees: 5000,
    professional_fees: 15000,
    notes: '',
  });

  const APPLICATION_STATUSES = [
    'New',
    'Documents Pending',
    'Under Review',
    'Processing',
    'Waiting for Approval',
    'Completed',
    'Rejected',
    'Cancelled',
  ];

  const openCreateModal = () => {
    const defaultCat = categories[0];
    const defaultCust = customers[0];
    const defaultEmp = employees.find((e) => e.role === 'Consultant') || employees[0];
    setForm({
      customer_id: defaultCust?.id || 1,
      service_category_id: defaultCat?.id || 1,
      service_name: defaultCat?.name || 'Private Limited Company Incorporation',
      description: '',
      assigned_to_id: defaultEmp?.id || 1,
      submission_date: new Date().toISOString().slice(0, 10),
      expected_completion_date: new Date(
        Date.now() + (defaultCat?.default_turnaround_days || 10) * 86400000
      ).toISOString().slice(0, 10),
      priority: 'Medium',
      status: 'New',
      government_fees: defaultCat?.base_fee ? Math.round(defaultCat.base_fee * 0.3) : 5000,
      professional_fees: defaultCat?.base_fee || 15000,
      notes: '',
    });
    setIsCreateModalOpen(true);
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    if (initialFilter === 'new' && onNavigate) {
      onNavigate('services');
    }
  };

  useEffect(() => {
    if (initialFilter === 'pending') setActiveTab('pending');
    else if (initialFilter === 'completed') setActiveTab('completed');
    else if (initialFilter === 'new') {
      setActiveTab('all');
      openCreateModal();
    } else setActiveTab('all');
  }, [initialFilter, categories.length]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const results = await Promise.allSettled([
        servicesApi.getApplications({ status_filter: activeTab }),
        servicesApi.getCategories(),
        crmApi.getCustomers(),
        employeesApi.getEmployees(),
      ]);
      const apps = results[0].status === 'fulfilled' ? results[0].value.data : [];
      const cats = results[1].status === 'fulfilled' ? results[1].value.data : [];
      const custs = results[2].status === 'fulfilled' ? results[2].value.data : [];
      const emps = results[3].status === 'fulfilled' ? results[3].value.data : [];

      setApplications(apps);
      setCategories(cats);
      setCustomers(custs);
      setEmployees(emps);

      if (cats.length > 0 && (!form.service_name || form.service_name === '')) {
        const cat = cats[0];
        setForm((prev) => ({
          ...prev,
          service_category_id: prev.service_category_id || cat.id,
          service_name: prev.service_name || cat.name,
          professional_fees: prev.professional_fees || cat.base_fee,
          government_fees: prev.government_fees || Math.round(cat.base_fee * 0.3),
        }));
      }

      if (initialApplicationId) {
        openApplicationDetails(initialApplicationId);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const openApplicationDetails = async (id: number) => {
    try {
      const res = await servicesApi.getApplicationDetails(id);
      setSelectedAppDetails(res.data);
      setNewStatus(res.data.status);
      setStatusComment('');
      setIsDetailsModalOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const selectedCat = categories.find((c) => c.id === Number(form.service_category_id));
      const payload = {
        customer_id: Number(form.customer_id),
        service_category_id: Number(form.service_category_id),
        service_name: (form.service_name && form.service_name.trim()) || selectedCat?.name || 'Corporate Service Application',
        description: form.description || '',
        assigned_to_id: form.assigned_to_id ? Number(form.assigned_to_id) : undefined,
        submission_date: form.submission_date || undefined,
        expected_completion_date: form.expected_completion_date || undefined,
        priority: form.priority || 'Medium',
        status: form.status || 'New',
        government_fees: Number(form.government_fees) || 0,
        professional_fees: Number(form.professional_fees) || 0,
        notes: form.notes || '',
      };
      const res = await servicesApi.createApplication(payload);
      closeCreateModal();
      await loadData();
      alert(`Service Application ${res.data?.application_number || ''} initiated successfully!`);
    } catch (err: any) {
      console.error(err);
      const detail = err.response?.data?.detail;
      const errorMsg = typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
        ? detail.map((d: any) => d.msg).join(', ')
        : 'Error creating application';
      alert(`Failed to create application: ${errorMsg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedAppDetails) return;
    try {
      await servicesApi.updateApplication(selectedAppDetails.id, {
        status: newStatus,
        status_comment: statusComment,
      });
      // Refresh details
      const res = await servicesApi.getApplicationDetails(selectedAppDetails.id);
      setSelectedAppDetails(res.data);
      setStatusComment('');
      loadData();
    } catch (err) {
      console.error(err);
      alert('Error updating status');
    }
  };

  const openEditApplication = (app: ServiceApplication) => {
    setEditingAppId(app.id);
    setEditForm({
      service_name: app.service_name,
      assigned_to_id: app.assigned_to_id || (employees.find((e) => e.role === 'Consultant')?.id || employees[0]?.id || 1),
      expected_completion_date: app.expected_completion_date || '',
      priority: app.priority,
      government_fees: app.government_fees || 0,
      professional_fees: app.professional_fees || 0,
      notes: app.notes || '',
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEditApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAppId) return;
    try {
      await servicesApi.updateApplication(editingAppId, editForm);
      setIsEditModalOpen(false);
      setEditingAppId(null);
      loadData();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Error updating application');
    }
  };

  const handleDeleteApplication = async (id: number) => {
    if (!confirm('Are you sure you want to delete this service application?')) return;
    try {
      await servicesApi.deleteApplication(id);
      if (selectedAppDetails?.id === id) setIsDetailsModalOpen(false);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredApps = applications.filter((app) => {
    const matchSearch =
      search === '' ||
      app.application_number.toLowerCase().includes(search.toLowerCase()) ||
      app.service_name.toLowerCase().includes(search.toLowerCase()) ||
      (app.customer_company && app.customer_company.toLowerCase().includes(search.toLowerCase())) ||
      (app.customer_name && app.customer_name.toLowerCase().includes(search.toLowerCase()));

    const matchCategory =
      selectedCategory === 'All' || app.category_name === selectedCategory;

    const matchPriority =
      selectedPriority === 'All' || app.priority === selectedPriority;

    return matchSearch && matchCategory && matchPriority;
  });

  return (
    <div className="space-y-6">
      {/* Top Header & Tab Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center space-x-2 border-b sm:border-b-0 pb-2 sm:pb-0">
          <button
            onClick={() => setActiveTab('all')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>All Services</span>
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'pending'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Clock className="w-4 h-4 text-amber-300" />
            <span>Pending Applications</span>
          </button>
          <button
            onClick={() => setActiveTab('completed')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'completed'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            <span>Completed Applications</span>
          </button>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Application</span>
        </button>
      </div>

      {/* Filter Row */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by application #, client, service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-blue-500"
          />
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center space-x-1 text-xs">
            <span className="text-slate-400">Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 focus:outline-hidden"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-1 text-xs">
            <span className="text-slate-400">Priority:</span>
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 focus:outline-hidden"
            >
              <option value="All">All Priorities</option>
              {['Low', 'Medium', 'High', 'Urgent'].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Application ID</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Service & Category</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Consultant</th>
                <th className="py-3 px-4">Deadline</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <TableSkeleton columns={8} rows={6} />
              ) : filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No service applications found.
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-600">
                      {app.application_number}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{app.customer_company}</div>
                      <div className="text-[11px] text-slate-400">{app.customer_name}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{app.service_name}</div>
                      <div className="text-[10px] text-slate-400">{app.category_name}</div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={app.priority} size="sm" />
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={app.status} size="sm" />
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {app.assigned_to_name?.split(' ')[0]}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">
                      {app.expected_completion_date || '-'}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => openApplicationDetails(app.id)}
                        className="px-2 py-1 bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-600 hover:text-white rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                        title="View Status Timeline"
                      >
                        <History className="w-3.5 h-3.5" /> Timeline
                      </button>
                      <button
                        onClick={() => openEditApplication(app)}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                        title="Edit Application Details"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Edit
                      </button>
                      {canDeleteApp && (
                      <button
                        onClick={() => handleDeleteApplication(app.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded"
                        title="Delete"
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

      {/* ======================= MODAL: CREATE APPLICATION ======================= */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={closeCreateModal}
        title="Initiate Service Application"
        subtitle="Open a new compliance, visa, licensing or incorporation case"
        maxWidth="2xl"
      >
        <form onSubmit={handleCreateApplication} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Customer / Client *</label>
              <select
                required
                value={form.customer_id}
                onChange={(e) => setForm({ ...form, customer_id: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company_name} ({c.customer_code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Service Category *</label>
              <select
                required
                value={form.service_category_id}
                onChange={(e) => {
                  const catId = parseInt(e.target.value);
                  const selected = categories.find((c) => c.id === catId);
                  setForm({
                    ...form,
                    service_category_id: catId,
                    service_name: selected ? selected.name : form.service_name,
                    professional_fees: selected ? selected.base_fee : form.professional_fees,
                    government_fees: selected ? Math.round(selected.base_fee * 0.3) : form.government_fees,
                    expected_completion_date: selected
                      ? new Date(Date.now() + (selected.default_turnaround_days || 10) * 86400000).toISOString().slice(0, 10)
                      : form.expected_completion_date,
                  });
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Base ₹{c.base_fee.toLocaleString('en-IN')})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Service / Case Title</label>
            <input
              type="text"
              placeholder="e.g. Private Limited Company Incorporation with SPICe+"
              value={form.service_name}
              onChange={(e) => setForm({ ...form, service_name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
            />
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Defaults to category name if left blank.
            </span>
          </div>

          <div className={`grid ${user?.role?.name === 'Consultant' ? 'grid-cols-2' : 'grid-cols-3'} gap-3`}>
            {user?.role?.name !== 'Consultant' && (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Consultant</label>
                <select
                  value={form.assigned_to_id || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      assigned_to_id: e.target.value ? parseInt(e.target.value) : undefined,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
                >
                  <option value="">-- Unassigned --</option>
                  {employees.filter((emp) => emp.role === 'Consultant').map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name} ({emp.department})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {['Low', 'Medium', 'High', 'Urgent'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Target Completion</label>
              <input
                type="date"
                value={form.expected_completion_date}
                onChange={(e) => setForm({ ...form, expected_completion_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Statutory / Govt Fees (₹)</label>
              <input
                type="number"
                value={form.government_fees}
                onChange={(e) =>
                  setForm({ ...form, government_fees: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Professional Retainer (₹)</label>
              <input
                type="number"
                value={form.professional_fees}
                onChange={(e) =>
                  setForm({ ...form, professional_fees: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Scope & Instructions</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              placeholder="Provide specific filing parameters, jurisdictional details, or notes..."
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={closeCreateModal}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-xs disabled:opacity-50"
            >
              {isSubmitting ? 'Initiating...' : 'Initiate Application'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ======================= MODAL: APPLICATION DETAILS & TIMELINE ======================= */}
      {isDetailsModalOpen && selectedAppDetails && (
        <Modal
          isOpen={isDetailsModalOpen}
          onClose={() => setIsDetailsModalOpen(false)}
          title={`Application: ${selectedAppDetails.application_number}`}
          subtitle={`${selectedAppDetails.service_name} • ${selectedAppDetails.customer?.company_name}`}
          maxWidth="3xl"
        >
          <div className="space-y-6 text-xs">
            {/* Summary Header */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Current Status</span>
                <div className="mt-1">
                  <Badge status={selectedAppDetails.status} />
                </div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Priority</span>
                <div className="mt-1">
                  <Badge status={selectedAppDetails.priority} />
                </div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Assigned Case Worker</span>
                <div className="mt-1 font-semibold text-slate-800">
                  {selectedAppDetails.assigned_to?.name || 'Unassigned'}
                </div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Estimated Target</span>
                <div className="mt-1 font-semibold text-slate-800">
                  {selectedAppDetails.expected_completion_date || '-'}
                </div>
              </div>
            </div>

            {/* Quick Status Transition Panel */}
            <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <ArrowRight className="w-4 h-4 text-blue-600" /> Advance / Update Processing Status
                </span>
                <span className="text-[11px] text-slate-500">
                  Logged automatically in audit history
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    New Milestone
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-hidden"
                  >
                    {APPLICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Internal Remark / Client Update
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="e.g. Challan approved by ROC; waiting for digital signature certificate..."
                      value={statusComment}
                      onChange={(e) => setStatusComment(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={handleUpdateStatus}
                      className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shrink-0"
                    >
                      Update
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Timeline Visualizer */}
            <div>
              <h4 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-1.5">
                <History className="w-4 h-4 text-slate-600" /> Milestone Audit Trail & History
              </h4>
              <div className="border-l-2 border-slate-200 ml-3 space-y-4 pl-4">
                {selectedAppDetails.status_history.map((hist: any, index: number) => (
                  <div key={hist.id} className="relative">
                    <span
                      className={`absolute -left-[23px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                        index === 0 ? 'bg-blue-600 ring-4 ring-blue-100' : 'bg-slate-300'
                      }`}
                    />
                    <div className="bg-white p-3 rounded-lg border border-slate-100 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          {hist.from_status ? `${hist.from_status} → ` : ''}
                          <span className="text-blue-600">{hist.to_status}</span>
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(hist.created_at).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600 text-xs">{hist.comments || 'No remarks.'}</p>
                      <div className="mt-1 text-[10px] text-slate-400 font-medium">
                        Updated by: {hist.changed_by_name || 'System Admin'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Associated Documents */}
            <div>
              <h4 className="font-bold text-slate-900 text-sm mb-2 flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-emerald-600" /> Attached Application Files (
                {selectedAppDetails.documents.length})
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {selectedAppDetails.documents.length === 0 ? (
                  <div className="col-span-2 py-4 text-center text-slate-400 border border-slate-200 rounded-lg">
                    No documents attached directly to this application.
                  </div>
                ) : (
                  selectedAppDetails.documents.map((d: any) => (
                    <div
                      key={d.id}
                      className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between"
                    >
                      <div className="truncate pr-2">
                        <div className="font-medium text-slate-800 truncate">{d.title}</div>
                        <div className="text-[10px] text-slate-400">{d.category}</div>
                      </div>
                      <Badge status={d.verification_status} size="sm" />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* ======================= MODAL: EDIT APPLICATION ======================= */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Service Application"
        subtitle="Update assigned case manager, deadline, fees & remarks"
        maxWidth="xl"
      >
        <form onSubmit={handleSaveEditApplication} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Service Title *</label>
            <input
              type="text"
              required
              value={editForm.service_name}
              onChange={(e) => setEditForm({ ...editForm, service_name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Assigned Case Manager *</label>
              <select
                required
                value={editForm.assigned_to_id}
                onChange={(e) =>
                  setEditForm({ ...editForm, assigned_to_id: parseInt(e.target.value) })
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
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Priority Level</label>
              <select
                value={editForm.priority}
                onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {['Normal', 'Medium', 'High', 'Urgent'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Target Completion Date</label>
              <input
                type="date"
                value={editForm.expected_completion_date}
                onChange={(e) =>
                  setEditForm({ ...editForm, expected_completion_date: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Govt Fees (₹)</label>
              <input
                type="number"
                value={editForm.government_fees}
                onChange={(e) =>
                  setEditForm({ ...editForm, government_fees: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Professional Fees (₹)</label>
              <input
                type="number"
                value={editForm.professional_fees}
                onChange={(e) =>
                  setEditForm({ ...editForm, professional_fees: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Operational Notes</label>
            <textarea
              rows={3}
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              placeholder="Case-specific compliance remarks, portal credentials or client instructions..."
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
