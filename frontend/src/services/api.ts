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
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/api/auth/login')) {
      localStorage.removeItem('bizflow_token');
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
};

// Dashboard
export const dashboardApi = {
  getStats: (period?: string) => api.get('/api/dashboard/stats', { params: { period } }),
};

// CRM
export const crmApi = {
  // Leads
  getLeads: (params?: any) => api.get('/api/crm/leads', { params }),
  createLead: (data: any) => api.post('/api/crm/leads', data),
  updateLead: (id: number, data: any) => api.put(`/api/crm/leads/${id}`, data),
  deleteLead: (id: number) => api.delete(`/api/crm/leads/${id}`),
  convertLead: (id: number) => api.post(`/api/crm/leads/${id}/convert`),

  // Customers
  getCustomers: (params?: any) => api.get('/api/crm/customers', { params }),
  getCustomerDetails: (id: number) => api.get(`/api/crm/customers/${id}`),
  createCustomer: (data: any) => api.post('/api/crm/customers', data),
  updateCustomer: (id: number, data: any) => api.put(`/api/crm/customers/${id}`, data),
  deleteCustomer: (id: number) => api.delete(`/api/crm/customers/${id}`),

  // Follow-ups
  getFollowUps: (params?: any) => api.get('/api/crm/followups', { params }),
  createFollowUp: (data: any) => api.post('/api/crm/followups', data),
  updateFollowUp: (id: number, data: any) => api.put(`/api/crm/followups/${id}`, data),
  toggleFollowUp: (id: number) => api.post(`/api/crm/followups/${id}/toggle-complete`),
  deleteFollowUp: (id: number) => api.delete(`/api/crm/followups/${id}`),
};

// Services
export const servicesApi = {
  getCategories: () => api.get('/api/services/categories'),
  createCategory: (data: any) => api.post('/api/services/categories', data),
  updateCategory: (id: number, data: any) => api.put(`/api/services/categories/${id}`, data),

  getApplications: (params?: any) => api.get('/api/services/applications', { params }),
  getApplicationDetails: (id: number) => api.get(`/api/services/applications/${id}`),
  createApplication: (data: any) => api.post('/api/services/applications', data),
  updateApplication: (id: number, data: any) => api.put(`/api/services/applications/${id}`, data),
  deleteApplication: (id: number) => api.delete(`/api/services/applications/${id}`),
};

// Documents
export const documentsApi = {
  getDocuments: (params?: any) => api.get('/api/documents', { params }),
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
  getQuotations: (params?: any) => api.get('/api/finance/quotations', { params }),
  getQuotationDetail: (id: number) => api.get(`/api/finance/quotations/${id}`),
  createQuotation: (data: any) => api.post('/api/finance/quotations', data),
  convertQuotationToInvoice: (id: number) => api.post(`/api/finance/quotations/${id}/convert-to-invoice`),
  deleteQuotation: (id: number) => api.delete(`/api/finance/quotations/${id}`),
  getQuotationPdfUrl: (id: number) => `${API_BASE_URL}/api/finance/quotations/${id}/pdf`,

  // Invoices
  getInvoices: (params?: any) => api.get('/api/finance/invoices', { params }),
  getInvoiceDetail: (id: number) => api.get(`/api/finance/invoices/${id}`),
  createInvoice: (data: any) => api.post('/api/finance/invoices', data),
  deleteInvoice: (id: number) => api.delete(`/api/finance/invoices/${id}`),
  getInvoicePdfUrl: (id: number) => `${API_BASE_URL}/api/finance/invoices/${id}/pdf`,

  // Payments
  getPayments: (params?: any) => api.get('/api/finance/payments', { params }),
  recordPayment: (data: any) => api.post('/api/finance/payments', data),

  // Expenses
  getExpenses: (params?: any) => api.get('/api/finance/expenses', { params }),
  createExpense: (data: any) => api.post('/api/finance/expenses', data),
  deleteExpense: (id: number) => api.delete(`/api/finance/expenses/${id}`),

  // Profit & Loss Statement
  getProfitAndLoss: (period?: string) => api.get('/api/finance/profit-and-loss', { params: { period } }),
};

// Employees
export const employeesApi = {
  getEmployees: (params?: any) => api.get('/api/employees', { params }),
  createEmployee: (data: any) => api.post('/api/employees', data),
  updateEmployee: (id: number, data: any) => api.put(`/api/employees/${id}`, data),
  getRoles: () => api.get('/api/employees/roles'),

  // Tasks
  getTasks: (params?: any) => api.get('/api/employees/tasks', { params }),
  createTask: (data: any) => api.post('/api/employees/tasks', data),
  toggleTaskStatus: (id: number) => api.put(`/api/employees/tasks/${id}/toggle-status`),
};

// Reports
export const reportsApi = {
  getAnalytics: (period?: string) => api.get('/api/reports/analytics', { params: { period } }),
};

// Notifications
export const notificationsApi = {
  getNotifications: () => api.get('/api/notifications'),
  markAsRead: (id: number) => api.put(`/api/notifications/${id}/read`),
  markAllAsRead: () => api.post('/api/notifications/mark-all-read'),
};

// Settings
export const settingsApi = {
  getCompany: () => api.get('/api/settings/company'),
  updateCompany: (data: any) => api.put('/api/settings/company', data),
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
