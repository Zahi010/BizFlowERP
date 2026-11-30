import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  UploadCloud,
  Search,
  Filter,
  Download,
  Trash2,
  AlertTriangle,
  Calendar,
  Building,
  CheckCircle,
  Clock,
  XCircle,
  FileText,
  Eye,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import { documentsApi, crmApi, servicesApi, downloadFileBlob } from '../services/api';
import { DocumentItem, Customer, ServiceApplication } from '../types';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { TableSkeleton } from '../components/common/TableSkeleton';

export const DocumentsView: React.FC = () => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [applications, setApplications] = useState<ServiceApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [expiringOnly, setExpiringOnly] = useState(false);

  // Upload Modal
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    category: 'Incorporation Cert',
    customer_id: undefined as number | undefined,
    application_id: undefined as number | undefined,
    verification_status: 'Uploaded',
    expiry_date: '',
    notes: '',
  });

  // Verification status changer
  const [verifyingDoc, setVerifyingDoc] = useState<DocumentItem | null>(null);
  const [newVerificationStatus, setNewVerificationStatus] = useState('Verified');
  const [verificationNotes, setVerificationNotes] = useState('');

  const CATEGORIES = [
    'Incorporation Cert',
    'MOA/AOA',
    'Board Resolution',
    'Identity Proof',
    'Address Proof',
    'PAN/GST Document',
    'Government Approval',
    'Application Form',
    'Power of Attorney',
    'Other',
  ];

  const VERIFICATION_STATUSES = [
    'Uploaded',
    'Under Verification',
    'Verified',
    'Rejected',
    'Expired',
  ];

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [docsRes, custsRes, appsRes] = await Promise.all([
        documentsApi.getDocuments({ expiring_soon_only: expiringOnly }),
        crmApi.getCustomers(),
        servicesApi.getApplications(),
      ]);
      setDocuments(docsRes.data);
      setCustomers(custsRes.data);
      setApplications(appsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [expiringOnly]);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      alert('Please select a file to upload');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('title', uploadForm.title);
    formData.append('category', uploadForm.category);
    if (uploadForm.customer_id) formData.append('customer_id', uploadForm.customer_id.toString());
    if (uploadForm.application_id)
      formData.append('application_id', uploadForm.application_id.toString());
    formData.append('verification_status', uploadForm.verification_status);
    if (uploadForm.expiry_date) formData.append('expiry_date', uploadForm.expiry_date);
    if (uploadForm.notes) formData.append('notes', uploadForm.notes);

    try {
      await documentsApi.uploadDocument(formData);
      setIsUploadModalOpen(false);
      setSelectedFile(null);
      setUploadForm({
        title: '',
        category: 'Incorporation Cert',
        customer_id: undefined,
        application_id: undefined,
        verification_status: 'Uploaded',
        expiry_date: '',
        notes: '',
      });
      loadData();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Error uploading document');
    }
  };

  const handleUpdateVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingDoc) return;
    const formData = new FormData();
    formData.append('status', newVerificationStatus);
    formData.append('notes', verificationNotes);

    try {
      await documentsApi.updateVerification(verifyingDoc.id, formData);
      setVerifyingDoc(null);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteDoc = async (id: number) => {
    if (!confirm('Are you sure you want to permanently delete this document?')) return;
    try {
      await documentsApi.deleteDocument(id);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredDocs = documents.filter((doc) => {
    const matchSearch =
      search === '' ||
      doc.title.toLowerCase().includes(search.toLowerCase()) ||
      doc.document_code.toLowerCase().includes(search.toLowerCase()) ||
      doc.file_name.toLowerCase().includes(search.toLowerCase()) ||
      (doc.customer_name && doc.customer_name.toLowerCase().includes(search.toLowerCase()));

    const matchCat = categoryFilter === 'All' || doc.category === categoryFilter;
    const matchStatus = statusFilter === 'All' || doc.verification_status === statusFilter;

    return matchSearch && matchCat && matchStatus;
  });

  const expiringCount = documents.filter((d) => d.is_expiring_soon).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Document Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Encrypted client repository for KYC dossiers, certificates, board resolutions & statutory approvals.
          </p>
        </div>

        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0"
        >
          <UploadCloud className="w-4 h-4" />
          <span>Upload Document</span>
        </button>
      </div>

      {/* Expiry Alert Banner */}
      {expiringCount > 0 && (
        <div className="flex items-center justify-between p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
          <div className="flex items-center space-x-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold">Compliance Alert:</span>{' '}
              <span>{expiringCount} document(s) have either expired or will expire within 30 days.</span>
            </div>
          </div>
          <button
            onClick={() => setExpiringOnly(!expiringOnly)}
            className="px-2.5 py-1 bg-amber-600 text-white rounded-md font-semibold text-[11px] hover:bg-amber-700 transition-colors"
          >
            {expiringOnly ? 'Show All Documents' : 'Filter Expiring Only'}
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, ref code, or client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-blue-500"
          />
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center space-x-1 text-xs">
            <span className="text-slate-400">Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 focus:outline-hidden"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-1 text-xs">
            <span className="text-slate-400">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 focus:outline-hidden"
            >
              <option value="All">All Statuses</option>
              {VERIFICATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Documents Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Document Ref</th>
                <th className="py-3 px-4">Document Title & File</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Associated Client</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <TableSkeleton columns={7} rows={6} />
              ) : filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No documents matching the selected filters.
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-600">
                      {doc.document_code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{doc.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {doc.file_name} • {(doc.file_size / 1024).toFixed(0)} KB
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 font-medium">
                        {doc.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {doc.customer_name || '-'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={doc.verification_status} size="sm" />
                    </td>
                    <td className="py-3 px-4">
                      {doc.expiry_date ? (
                        <div
                          className={`font-medium ${
                            doc.is_expiring_soon ? 'text-amber-600 font-bold' : 'text-slate-600'
                          }`}
                        >
                          {doc.expiry_date}
                          {doc.is_expiring_soon && (
                            <span className="block text-[10px] text-rose-500">Expiring / Expired</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">N/A</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <a
                        href={documentsApi.getDownloadUrl(doc.id)}
                        download={doc.file_name}
                        onClick={(e) => {
                          e.preventDefault();
                          downloadFileBlob(documentsApi.getDownloadUrl(doc.id), doc.file_name);
                        }}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer"
                        title="Download Document"
                      >
                        <Download className="w-3.5 h-3.5" /> Download
                      </a>
                      <button
                        onClick={() => {
                          setVerifyingDoc(doc);
                          setNewVerificationStatus(doc.verification_status);
                          setVerificationNotes(doc.notes || '');
                        }}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded"
                        title="Change Verification Status"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded"
                        title="Delete Document"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================= MODAL: UPLOAD DOCUMENT ======================= */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        title="Upload Corporate Document"
        subtitle="Secure upload supporting PDF, JPG, PNG, DOC, XLSX files up to 15MB"
        maxWidth="xl"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Document Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Certificate of Incorporation / Form INC-22"
              value={uploadForm.title}
              onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Document Category *</label>
              <select
                value={uploadForm.category}
                onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Associated Client</label>
              <select
                value={uploadForm.customer_id || ''}
                onChange={(e) =>
                  setUploadForm({
                    ...uploadForm,
                    customer_id: e.target.value ? parseInt(e.target.value) : undefined,
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                <option value="">-- General / No Client Link --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company_name} ({c.customer_code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Link to Application (Optional)
              </label>
              <select
                value={uploadForm.application_id || ''}
                onChange={(e) =>
                  setUploadForm({
                    ...uploadForm,
                    application_id: e.target.value ? parseInt(e.target.value) : undefined,
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                <option value="">-- None --</option>
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.application_number} ({a.service_name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Expiry Date (For Licenses/Passports)
              </label>
              <input
                type="date"
                value={uploadForm.expiry_date}
                onChange={(e) => setUploadForm({ ...uploadForm, expiry_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          {/* File Picker Box */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Choose File *</label>
            <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-xl p-4 text-center cursor-pointer transition-colors bg-slate-50/50">
              <input
                type="file"
                required
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setSelectedFile(e.target.files[0]);
                    if (!uploadForm.title) {
                      setUploadForm({ ...uploadForm, title: e.target.files[0].name.split('.')[0] });
                    }
                  }
                }}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              <p className="mt-1 text-[11px] text-slate-400">PDF, PNG, JPG, DOCX, XLSX up to 15MB</p>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Compliance Notes</label>
            <textarea
              rows={2}
              value={uploadForm.notes}
              onChange={(e) => setUploadForm({ ...uploadForm, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              placeholder="e.g. Attested copy received from Dubai Chamber of Commerce..."
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              Upload & Secure
            </button>
          </div>
        </form>
      </Modal>

      {/* ======================= MODAL: UPDATE VERIFICATION ======================= */}
      {verifyingDoc && (
        <Modal
          isOpen={!!verifyingDoc}
          onClose={() => setVerifyingDoc(null)}
          title="Update Verification Status"
          subtitle={`Audit status for ${verifyingDoc.title}`}
          maxWidth="md"
        >
          <form onSubmit={handleUpdateVerification} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Verification Decision
              </label>
              <select
                value={newVerificationStatus}
                onChange={(e) => setNewVerificationStatus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 bg-white"
              >
                {VERIFICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Audit Notes</label>
              <textarea
                rows={3}
                value={verificationNotes}
                onChange={(e) => setVerificationNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                placeholder="Mention reasons for rejection or verification remarks..."
              />
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setVerifyingDoc(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
              >
                Save Status
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
