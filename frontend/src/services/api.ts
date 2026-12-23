import axios from 'axios';

// When deployed on Vercel as a monorepo, API_BASE_URL is empty ('') so calls hit same-origin /api/...
// If deployed separately (Vite frontend on Vercel, backend on external host), set VITE_API_URL in environment variables
export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bizflow_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    if (typeof (config.headers as any).delete === 'function') {
      (config.headers as any).delete('Content-Type');
    } else {
      delete config.headers['Content-Type'];
    }
  }
  return config;
});

// High-performance client-side in-memory cache
interface CacheItem {
  response: any;
  timestamp: number;
}

const apiCache = new Map<string, CacheItem>();
const inFlightRequests = new Map<string, Promise<any>>();
const DEFAULT_TTL_MS = 60 * 1000; // 60 seconds

export const clearApiCache = (pattern?: string) => {
  if (!pattern) {
    apiCache.clear();
    return;
  }
  for (const key of Array.from(apiCache.keys())) {
    if (key.includes(pattern)) {
      apiCache.delete(key);
    }
  }
};

export const cachedGet = async (url: string, config?: any, ttlMs: number = DEFAULT_TTL_MS) => {
  const cacheKey = `${url}?${JSON.stringify(config?.params || {})}`;
  const now = Date.now();
  const cached = apiCache.get(cacheKey);

  if (cached && now - cached.timestamp < ttlMs) {
    return cached.response;
  }

  // Deduplicate concurrent requests
  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const promise = api.get(url, config)
    .then((res) => {
      apiCache.set(cacheKey, { response: res, timestamp: Date.now() });
      inFlightRequests.delete(cacheKey);
      return res;
    })
    .catch((err) => {
      inFlightRequests.delete(cacheKey);
      throw err;
    });

  inFlightRequests.set(cacheKey, promise);
  return promise;
};

api.interceptors.response.use(
  (response) => {
    // Automatically purge related caches on successful mutations
    const method = response.config?.method?.toLowerCase();
    if (method && method !== 'get') {
      const url = response.config?.url || '';
      if (url.includes('/api/crm')) clearApiCache('/api/crm');
      if (url.includes('/api/finance')) clearApiCache('/api/finance');
      if (url.includes('/api/services')) clearApiCache('/api/services');
      if (url.includes('/api/documents')) clearApiCache('/api/documents');
      if (url.includes('/api/employees')) clearApiCache('/api/employees');
      if (url.includes('/api/notifications')) clearApiCache('/api/notifications');
      clearApiCache('/api/dashboard');
      clearApiCache('/api/reports');
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/api/auth/login')) {
      localStorage.removeItem('bizflow_token');
      clearApiCache();
    }
    return Promise.reject(error);
  }
);

// Authentication
export const authApi = {
  login: (data: any) => api.post('/api/auth/login', data),
  getMe: () => api.get('/api/auth/me'),
  getDemoUsers: () => api.get('/api/auth/demo-users'),
  switchDemoUser: (userId: number) => api.post(`/api/auth/switch-demo/${userId}`),
  forgotPassword: (email: string) => api.post('/api/auth/forgot-password', { email }),
  resetPassword: (data: { email: string; code: string; new_password: string }) =>
    api.post('/api/auth/reset-password', data),
};

// Dashboard
export const dashboardApi = {
  getStats: (period?: string) => cachedGet('/api/dashboard/stats', { params: { period } }),
};

// CRM
export const crmApi = {
  // Leads
  getLeads: (params?: any) => cachedGet('/api/crm/leads', { params }),
  createLead: (data: any) => api.post('/api/crm/leads', data),
  updateLead: (id: number, data: any) => api.put(`/api/crm/leads/${id}`, data),
  deleteLead: (id: number) => api.delete(`/api/crm/leads/${id}`),
  convertLead: (id: number) => api.post(`/api/crm/leads/${id}/convert`),

  // Customers
  getCustomers: (params?: any) => cachedGet('/api/crm/customers', { params }),
  getCustomerDetails: (id: number) => cachedGet(`/api/crm/customers/${id}`),
  createCustomer: (data: any) => api.post('/api/crm/customers', data),
  updateCustomer: (id: number, data: any) => api.put(`/api/crm/customers/${id}`, data),
  deleteCustomer: (id: number) => api.delete(`/api/crm/customers/${id}`),
  createPortalAccess: (id: number, data?: { password?: string }) =>
    api.post(`/api/crm/customers/${id}/portal-access`, data || {}),
  revokePortalAccess: (id: number) => api.delete(`/api/crm/customers/${id}/portal-access`),
  restorePortalAccess: (id: number) => api.post(`/api/crm/customers/${id}/portal-access/restore`),

  // Follow-ups
  getFollowUps: (params?: any) => cachedGet('/api/crm/followups', { params }),
  createFollowUp: (data: any) => api.post('/api/crm/followups', data),
  updateFollowUp: (id: number, data: any) => api.put(`/api/crm/followups/${id}`, data),
  toggleFollowUp: (id: number) => api.post(`/api/crm/followups/${id}/toggle-complete`),
  deleteFollowUp: (id: number) => api.delete(`/api/crm/followups/${id}`),
};

// Services
export const servicesApi = {
  getCategories: () => cachedGet('/api/services/categories'),
  createCategory: (data: any) => api.post('/api/services/categories', data),
  updateCategory: (id: number, data: any) => api.put(`/api/services/categories/${id}`, data),

  getApplications: (params?: any) => cachedGet('/api/services/applications', { params }),
  getApplicationDetails: (id: number) => cachedGet(`/api/services/applications/${id}`),
  createApplication: (data: any) => api.post('/api/services/applications', data),
  updateApplication: (id: number, data: any) => api.put(`/api/services/applications/${id}`, data),
  deleteApplication: (id: number) => api.delete(`/api/services/applications/${id}`),
};

// Documents
export const documentsApi = {
  getDocuments: (params?: any) => cachedGet('/api/documents', { params }),
  uploadDocument: (formData: FormData) =>
    api.post('/api/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateVerification: (id: number, formData: FormData) =>
    api.put(`/api/documents/${id}/verification`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteDocument: (id: number) => api.delete(`/api/documents/${id}`),
  getDownloadUrl: (id: number) => {
    const token = localStorage.getItem('bizflow_token');
    return `${API_BASE_URL}/api/documents/${id}/download${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  },
};

// Finance
export const financeApi = {
  // Quotations
  getQuotations: (params?: any) => cachedGet('/api/finance/quotations', { params }),
  getQuotationDetail: (id: number) => cachedGet(`/api/finance/quotations/${id}`),
  createQuotation: (data: any) => api.post('/api/finance/quotations', data),
  convertQuotationToInvoice: (id: number) => api.post(`/api/finance/quotations/${id}/convert-to-invoice`),
  updateQuotationStatus: (id: number, status: string) => api.patch(`/api/finance/quotations/${id}/status`, { status }),
  deleteQuotation: (id: number) => api.delete(`/api/finance/quotations/${id}`),
  getQuotationPdfUrl: (id: number) => {
    const token = localStorage.getItem('bizflow_token');
    return `${API_BASE_URL}/api/finance/quotations/${id}/pdf${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  },

  // Invoices
  getInvoices: (params?: any) => cachedGet('/api/finance/invoices', { params }),
  getInvoiceDetail: (id: number) => cachedGet(`/api/finance/invoices/${id}`),
  createInvoice: (data: any) => api.post('/api/finance/invoices', data),
  deleteInvoice: (id: number) => api.delete(`/api/finance/invoices/${id}`),
  getInvoicePdfUrl: (id: number) => {
    const token = localStorage.getItem('bizflow_token');
    return `${API_BASE_URL}/api/finance/invoices/${id}/pdf${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  },

  // Payments
  getPayments: (params?: any) => cachedGet('/api/finance/payments', { params }),
  recordPayment: (data: any) => api.post('/api/finance/payments', data),
  uploadPaymentProof: (paymentId: number, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post(`/api/finance/payments/${paymentId}/proof`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getPaymentProof: (paymentId: number) => api.get(`/api/finance/payments/${paymentId}/proof`),
  getInvoiceUtrProof: (invoiceId: number) => api.get(`/api/finance/invoices/${invoiceId}/utr-proof`),
  acceptInvoiceUtr: (invoiceId: number) => api.post(`/api/finance/invoices/${invoiceId}/accept-utr`),
  rejectInvoiceUtr: (invoiceId: number, reason?: string) =>
    api.post(`/api/finance/invoices/${invoiceId}/reject-utr`, { reason }),

  // Expenses
  getExpenses: (params?: any) => cachedGet('/api/finance/expenses', { params }),
  createExpense: (data: any) => api.post('/api/finance/expenses', data),
  deleteExpense: (id: number) => api.delete(`/api/finance/expenses/${id}`),

  // Profit & Loss Statement
  getProfitAndLoss: (period?: string) => cachedGet('/api/finance/profit-and-loss', { params: { period } }),
};

// Employees
export const employeesApi = {
  getEmployees: (params?: any) => cachedGet('/api/employees', { params }),
  createEmployee: (data: any) => api.post('/api/employees', data),
  updateEmployee: (id: number, data: any) => api.put(`/api/employees/${id}`, data),
  toggleFreeze: (id: number) => api.post(`/api/employees/${id}/toggle-freeze`),
  deleteEmployee: (id: number) => api.delete(`/api/employees/${id}`),
  getRoles: () => cachedGet('/api/employees/roles'),

  // Tasks
  getTasks: (params?: any) => cachedGet('/api/employees/tasks', { params }),
  createTask: (data: any) => api.post('/api/employees/tasks', data),
  toggleTaskStatus: (id: number) => api.put(`/api/employees/tasks/${id}/toggle-status`),
};

// Reports
export const reportsApi = {
  getAnalytics: (period?: string) => cachedGet('/api/reports/analytics', { params: { period } }),
};

// Notifications
export const notificationsApi = {
  getNotifications: () => cachedGet('/api/notifications'),
  markAsRead: (id: number) => api.put(`/api/notifications/${id}/read`),
  markAllAsRead: () => api.post('/api/notifications/mark-all-read'),
};

// Settings
export const settingsApi = {
  getCompany: () => cachedGet('/api/settings/company'),
  updateCompany: (data: any) => api.put('/api/settings/company', data),
  getEmailPreferences: () => api.get('/api/settings/email-preferences'),
  updateEmailPreferences: (preferences: Record<string, boolean>) =>
    api.put('/api/settings/email-preferences', { preferences }),
  getEmailLogs: (limit = 30) => api.get('/api/settings/email-logs', { params: { limit } }),
  sendTestEmail: (to_email: string) => api.post('/api/settings/test-email', { to_email }),
};

// Client Portal API
export const portalApi = {
  getOverview: () => cachedGet('/api/portal/overview'),
  getApplications: () => cachedGet('/api/portal/applications'),
  createServiceRequest: (formData: FormData) => {
    clearApiCache('/api/portal');
    clearApiCache('/api/services');
    return api.post('/api/portal/service-requests', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getDocuments: () => cachedGet('/api/portal/documents'),
  uploadDocument: (formData: FormData) => {
    clearApiCache('/api/portal');
    clearApiCache('/api/documents');
    return api.post('/api/portal/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getInvoices: () => cachedGet('/api/portal/invoices'),
  getQuotations: () => cachedGet('/api/portal/quotations'),
  respondToQuotation: (id: number, action: 'accept' | 'reject') => {
    clearApiCache('/api/portal/quotations');
    clearApiCache('/api/finance/quotations');
    return api.post(`/api/portal/quotations/${id}/respond`, { action });
  },
  getPayments: () => cachedGet('/api/portal/payments'),
  submitPaymentUtr: (formData: FormData) => {
    clearApiCache('/api/portal');
    clearApiCache('/api/notifications');
    return api.post('/api/portal/payments/submit-utr', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getNotifications: () => cachedGet('/api/portal/notifications'),
  markNotificationRead: (id: number) => {
    clearApiCache('/api/portal/notifications');
    return api.put(`/api/portal/notifications/${id}/read`);
  },
  markAllNotificationsRead: () => {
    clearApiCache('/api/portal/notifications');
    return api.post('/api/portal/notifications/mark-all-read');
  },
  changePassword: (data: { current_password: string; new_password: string }) =>
    api.post('/api/portal/change-password', data),
};

// Search
export const searchApi = {
  search: (q: string) => api.get('/api/search', { params: { q } }),
};

export const downloadFileBlob = async (url: string, filename: string) => {
  try {
    const token = localStorage.getItem('bizflow_token');
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(url, { headers });
    if (!res.ok) {
      throw new Error(`Download failed with status ${res.status}`);
    }
    const blob = await res.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
    return true;
  } catch (err) {
    console.error('Blob download failed, opening direct URL fallback:', err);
    window.open(url, '_blank');
    return false;
  }
};

export default api;
