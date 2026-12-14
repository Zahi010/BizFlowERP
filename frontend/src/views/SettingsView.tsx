import React, { useState, useEffect } from 'react';
import {
  Settings,
  Building,
  CreditCard,
  Percent,
  Save,
  CheckCircle,
  Briefcase,
  Plus,
  Edit2,
} from 'lucide-react';
import { settingsApi, servicesApi } from '../services/api';
import { CompanySetting, ServiceCategory } from '../types';
import { Modal } from '../components/common/Modal';

export const SettingsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'company' | 'categories' | 'email'>('company');
  const [emailPrefs, setEmailPrefs] = useState<any[]>([]);
  const [emailLogs, setEmailLogs] = useState<any[]>([]);
  const [testEmailAddr, setTestEmailAddr] = useState('');
  const [testEmailStatus, setTestEmailStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [company, setCompany] = useState<CompanySetting | null>(null);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Category modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ServiceCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    code: '',
    description: '',
    base_fee: 15000,
    default_turnaround_days: 7,
    is_active: true,
  });

  const loadData = async () => {
    try {
      const [compRes, catsRes] = await Promise.all([
        settingsApi.getCompany(),
        servicesApi.getCategories(),
      ]);
      setCompany(compRes.data);
      setCategories(catsRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      await settingsApi.updateCompany(company);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      alert('Error updating settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await servicesApi.updateCategory(editingCategory.id, categoryForm);
      } else {
        await servicesApi.createCategory(categoryForm);
      }
      setIsCategoryModalOpen(false);
      setEditingCategory(null);
      const res = await servicesApi.getCategories();
      setCategories(res.data);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Error saving category');
    }
  };

  if (!company) {
    return <div className="p-8 text-center text-xs text-slate-400">Loading settings...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900">System & Enterprise Settings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure entity profile, banking details, GST parameters & service catalogue.
          </p>
        </div>

        <div className="flex items-center space-x-2 border-b sm:border-b-0 pb-2 sm:pb-0">
          <button
            onClick={() => setActiveTab('company')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'company'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Company & Tax Profile
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'categories'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Service Categories
          </button>
          <button
            onClick={async () => {
              setActiveTab('email');
              try {
                const [pRes, lRes] = await Promise.all([
                  settingsApi.getEmailPreferences(),
                  settingsApi.getEmailLogs(25),
                ]);
                setEmailPrefs(pRes.data);
                setEmailLogs(lRes.data);
              } catch {
                // Non-admin users won't see email settings
              }
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'email'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Email Notifications
          </button>
        </div>
      </div>

      {/* ======================= TAB 1: COMPANY & TAX PROFILE ======================= */}
      {activeTab === 'company' && (
        <form onSubmit={handleSaveCompany} className="space-y-6">
          {/* Section 1: Entity Identifiers */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building className="w-4 h-4 text-blue-600" /> Corporate Legal Entity & Tax Identifiers
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Company Trading Name</label>
                <input
                  type="text"
                  required
                  value={company.company_name}
                  onChange={(e) => setCompany({ ...company, company_name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Legal Entity Name</label>
                <input
                  type="text"
                  required
                  value={company.legal_name}
                  onChange={(e) => setCompany({ ...company, legal_name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">GSTIN (India)</label>
                <input
                  type="text"
                  required
                  value={company.gstin}
                  onChange={(e) => setCompany({ ...company, gstin: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 uppercase font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Corporate PAN</label>
                <input
                  type="text"
                  required
                  value={company.pan}
                  onChange={(e) => setCompany({ ...company, pan: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 uppercase font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">MCA Corporate Identification Number (CIN)</label>
                <input
                  type="text"
                  value={company.cin || ''}
                  onChange={(e) => setCompany({ ...company, cin: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 uppercase font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Default GST Rate (%)</label>
                <input
                  type="number"
                  value={company.default_gst_rate}
                  onChange={(e) =>
                    setCompany({ ...company, default_gst_rate: parseFloat(e.target.value) || 18 })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Support Email</label>
                <input
                  type="email"
                  value={company.email}
                  onChange={(e) => setCompany({ ...company, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Hotline</label>
                <input
                  type="text"
                  value={company.phone}
                  onChange={(e) => setCompany({ ...company, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Website URL</label>
                <input
                  type="text"
                  value={company.website || ''}
                  onChange={(e) => setCompany({ ...company, website: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-slate-700 mb-1">Registered Office Address</label>
              <textarea
                rows={2}
                value={company.address}
                onChange={(e) => setCompany({ ...company, address: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          {/* Section 2: Banking & Invoicing Terms */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600" /> Bank Account & PDF Invoicing Defaults
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bank Name</label>
                <input
                  type="text"
                  value={company.bank_name || ''}
                  onChange={(e) => setCompany({ ...company, bank_name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Number</label>
                <input
                  type="text"
                  value={company.bank_account_no || ''}
                  onChange={(e) => setCompany({ ...company, bank_account_no: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">RTGS / NEFT IFSC Code</label>
                <input
                  type="text"
                  value={company.bank_ifsc || ''}
                  onChange={(e) => setCompany({ ...company, bank_ifsc: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 uppercase font-mono"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-slate-700 mb-1">Invoice Terms & Conditions</label>
              <textarea
                rows={3}
                value={company.invoice_terms || ''}
                onChange={(e) => setCompany({ ...company, invoice_terms: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 font-mono text-[11px]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3">
            {saveSuccess && (
              <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                <CheckCircle className="w-4 h-4" /> Settings updated successfully!
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
            </button>
          </div>
        </form>
      )}

      {/* ======================= TAB 2: SERVICE CATEGORIES ======================= */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => {
                setEditingCategory(null);
                setCategoryForm({
                  name: '',
                  code: '',
                  description: '',
                  base_fee: 15000,
                  default_turnaround_days: 7,
                  is_active: true,
                });
                setIsCategoryModalOpen(true);
              }}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Category Name</th>
                  <th className="py-3 px-4">Internal Code</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Standard Retainer Fee</th>
                  <th className="py-3 px-4">Turnaround SLA</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{cat.name}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{cat.code}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{cat.description}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      ₹{cat.base_fee.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{cat.default_turnaround_days} Days</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setEditingCategory(cat);
                          setCategoryForm({
                            name: cat.name,
                            code: cat.code,
                            description: cat.description || '',
                            base_fee: cat.base_fee,
                            default_turnaround_days: cat.default_turnaround_days,
                            is_active: cat.is_active,
                          });
                          setIsCategoryModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-blue-600 rounded"
                        title="Edit Category"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================= MODAL: CATEGORY ======================= */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title={editingCategory ? 'Edit Service Category' : 'Add Service Category'}
        subtitle="Manage available corporate services and standard turnaround times"
        maxWidth="md"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Category Name *</label>
            <input
              type="text"
              required
              value={categoryForm.name}
              onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Code *</label>
            <input
              type="text"
              required
              value={categoryForm.code}
              onChange={(e) => setCategoryForm({ ...categoryForm, code: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Base Fee (₹)</label>
              <input
                type="number"
                value={categoryForm.base_fee}
                onChange={(e) =>
                  setCategoryForm({ ...categoryForm, base_fee: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Turnaround Days</label>
              <input
                type="number"
                value={categoryForm.default_turnaround_days}
                onChange={(e) =>
                  setCategoryForm({
                    ...categoryForm,
                    default_turnaround_days: parseInt(e.target.value) || 1,
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={categoryForm.description}
              onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCategoryModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              Save Category
            </button>
          </div>
        </form>
      </Modal>

      {activeTab === 'email' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">SMTP Test Email</h3>
                <p className="text-xs text-slate-500">Verify Gmail SMTP connectivity using your configured App Password.</p>
              </div>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!testEmailAddr.trim()) return;
                setTestingEmail(true);
                setTestEmailStatus(null);
                try {
                  const res = await settingsApi.sendTestEmail(testEmailAddr.trim());
                  setTestEmailStatus({ ok: true, msg: res.data.message });
                  const lRes = await settingsApi.getEmailLogs(25);
                  setEmailLogs(lRes.data);
                } catch (err: any) {
                  setTestEmailStatus({ ok: false, msg: err.response?.data?.detail || 'Failed to send test email' });
                } finally {
                  setTestingEmail(false);
                }
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="email"
                required
                value={testEmailAddr}
                onChange={(e) => setTestEmailAddr(e.target.value)}
                placeholder="Enter recipient email (e.g. admin@example.com)"
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <button
                type="submit"
                disabled={testingEmail}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold"
              >
                {testingEmail ? 'Sending...' : 'Send Test Email'}
              </button>
            </form>
            {testEmailStatus && (
              <div
                className={`p-2.5 rounded-lg text-xs border ${
                  testEmailStatus.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {testEmailStatus.msg}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Email Notification Preferences</h3>
                <p className="text-xs text-slate-500">Enable or disable automated emails per business event.</p>
              </div>
              <button
                type="button"
                disabled={savingPrefs}
                onClick={async () => {
                  setSavingPrefs(true);
                  try {
                    const map: Record<string, boolean> = {};
                    emailPrefs.forEach((p) => {
                      map[p.event_type] = !!p.is_enabled;
                    });
                    const res = await settingsApi.updateEmailPreferences(map);
                    setEmailPrefs(res.data);
                  } finally {
                    setSavingPrefs(false);
                  }
                }}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold"
              >
                {savingPrefs ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {emailPrefs.map((pref) => (
                <label key={pref.event_type} className="py-2.5 flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">{pref.label}</div>
                    <div className="text-[11px] text-slate-500">Recipient: {pref.recipient_role}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!pref.is_enabled}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setEmailPrefs((prev) =>
                        prev.map((item) =>
                          item.event_type === pref.event_type ? { ...item, is_enabled: checked } : item
                        )
                      );
                    }}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Recent Email Delivery Logs</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Recipient</th>
                    <th className="py-2 pr-3 font-semibold">Event</th>
                    <th className="py-2 pr-3 font-semibold">Subject</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 font-semibold">Attempts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {emailLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-slate-400">
                        No email logs yet.
                      </td>
                    </tr>
                  ) : (
                    emailLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2 pr-3 text-slate-700">{log.recipient_email}</td>
                        <td className="py-2 pr-3 font-mono text-[11px] text-slate-500">{log.event_type}</td>
                        <td className="py-2 pr-3 text-slate-800">{log.subject}</td>
                        <td className="py-2 pr-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              log.status === 'sent'
                                ? 'bg-emerald-100 text-emerald-700'
                                : log.status === 'failed'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="py-2 text-slate-600">{log.attempts}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
