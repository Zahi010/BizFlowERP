import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  UserPlus,
  Briefcase,
  CheckCircle2,
  Clock,
  DollarSign,
  TrendingDown,
  Calendar,
  ArrowUpRight,
  ChevronRight,
  AlertCircle,
  FileText,
  PhoneCall,
  CheckSquare,
  Square,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { dashboardApi, employeesApi } from '../services/api';
import { Badge } from '../components/common/Badge';

interface DashboardViewProps {
  onNavigate: (view: string, id?: number) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const isConsultant = user?.role?.name === 'Consultant';
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState('FY2026-27');

  const fetchDashboardData = async (filterPeriod?: string) => {
    setLoading(true);
    try {
      const activePeriod = filterPeriod || timeFilter;
      const res = await dashboardApi.getStats(activePeriod);
      setData(res.data);
    } catch (err) {
      console.error('Error loading dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData(timeFilter);
  }, [timeFilter]);

  const handleToggleTask = async (taskId: number) => {
    try {
      await employeesApi.toggleTaskStatus(taskId);
      fetchDashboardData(timeFilter);
    } catch (err) {
      console.error(err);
    }
  };

  const STATUS_COLORS: Record<string, string> = {
    'Completed': '#10B981',
    'Processing': '#3B82F6',
    'Under Review': '#6366F1',
    'Waiting for Approval': '#F59E0B',
    'Documents Pending': '#EC4899',
    'New': '#06B6D4',
  };

  if (loading && !data) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex items-center space-x-2 text-slate-500 text-sm">
          <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
          <span>Calculating live enterprise statistics...</span>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome & Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Enterprise Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time corporate services performance, application pipeline & cash flow metrics.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 bg-slate-100 rounded-lg p-1 text-xs">
            {['This Month', 'Last Quarter', 'FY2026-27'].map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeFilter(tf)}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${timeFilter === tf
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                {tf}
              </button>
            ))}
          </div>
          <button
            onClick={() => fetchDashboardData()}
            title="Refresh Data"
            className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Total Customers */}
        <div
          onClick={() => onNavigate('crm_customers')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Total Clients
            </span>
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {kpis.total_customers || 0}
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-medium flex items-center">
            Active Accounts
          </div>
        </div>

        {/* Active Leads */}
        <div
          onClick={() => onNavigate('crm_leads')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Active Leads
            </span>
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <UserPlus className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{kpis.active_leads || 0}</div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">In CRM Pipeline</div>
        </div>

        {/* Active Applications */}
        <div
          onClick={() => onNavigate('services_pending')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              In Processing
            </span>
            <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {kpis.active_applications || 0}
          </div>
          <div className="mt-1 text-[11px] text-amber-600 font-medium">Pending Delivery</div>
        </div>

        {/* Completed Applications */}
        <div
          onClick={() => onNavigate('services_completed')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Delivered
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {kpis.completed_applications || 0}
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-medium">Successfully Closed</div>
        </div>

        {/* Total Revenue */}
        <div
          onClick={() => onNavigate('finance_payments')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Total Revenue
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-xl font-bold text-slate-900">
            ₹{(kpis.total_revenue || 0).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">Net Realized Cash</div>
        </div>

        {/* Pending Payments / Overdue */}
        <div
          onClick={() => onNavigate('finance_invoices')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-rose-400 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Receivables
            </span>
            <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-xl font-bold text-rose-600">
            ₹{(kpis.pending_payments || 0).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-rose-500 font-medium">Outstanding Invoices</div>
        </div>
      </div>

      {/* Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Overview (Area Chart) */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Financial Performance Overview</h3>
              <p className="text-xs text-slate-500">
                {isConsultant ? 'Monthly revenue collections from assigned cases (INR)' : 'Monthly revenue collections vs operating expenses (INR)'}
              </p>
            </div>
            <div className="flex items-center space-x-4 text-xs">
              <span className="flex items-center space-x-1.5">
                <span className="w-3 h-3 rounded-full bg-blue-600" />
                <span className="text-slate-600">Collections</span>
              </span>
              {!isConsultant && (
              <span className="flex items-center space-x-1.5">
                <span className="w-3 h-3 rounded-full bg-slate-300" />
                <span className="text-slate-600">Expenses</span>
              </span>
              )}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data?.revenue_chart || []}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#94A3B8" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#94A3B8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Collections"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRev)"
                />
                {!isConsultant && (
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#94A3B8"
                  strokeWidth={1.5}
                  fillOpacity={1}
                  fill="url(#colorExp)"
                />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Application Status Distribution (Donut Chart) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Application Pipeline</h3>
            <p className="text-xs text-slate-500">Live breakdown by processing milestone</p>
          </div>

          <div className="h-52 w-full my-auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.status_distribution || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="count"
                >
                  {(data?.status_distribution || []).map((entry: any, index: number) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={STATUS_COLORS[entry.name] || '#94A3B8'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any) => [`${val} Cases`, name]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
            {(data?.status_distribution || []).slice(0, 4).map((s: any) => (
              <div key={s.name} className="flex items-center space-x-1.5 truncate">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: STATUS_COLORS[s.name] || '#94A3B8' }}
                />
                <span className="text-slate-600 truncate">{s.name}</span>
                <span className="font-semibold text-slate-800 ml-auto">{s.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Operations Activity: Upcoming Deadlines & Pending Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Deadlines (Service Applications) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" /> Upcoming Service Milestones
              </h3>
              <p className="text-xs text-slate-500">Applications scheduled for immediate statutory completion</p>
            </div>
            <button
              onClick={() => onNavigate('services')}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium"
            >
              View all →
            </button>
          </div>

          <div className="space-y-3">
            {(data?.upcoming_deadlines || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No urgent deadlines approaching.</div>
            ) : (
              data?.upcoming_deadlines.map((app: any) => (
                <div
                  key={app.id}
                  onClick={() => onNavigate('services', app.id)}
                  className="p-3 rounded-lg border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-slate-900">{app.application_number}</span>
                      <Badge status={app.priority} size="sm" />
                      <Badge status={app.status} size="sm" />
                    </div>
                    <div className="text-xs font-medium text-slate-700 mt-1">{app.service_name}</div>
                    <div className="text-[11px] text-slate-400">{app.customer_name}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Target Date</div>
                    <div className="text-xs font-semibold text-amber-600">{app.expected_completion_date}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Operational Tasks */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-blue-600" /> Pending Operational Tasks
              </h3>
              <p className="text-xs text-slate-500">Action items assigned across operations team</p>
            </div>
            <button
              onClick={() => onNavigate('employees')}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium"
            >
              Task manager →
            </button>
          </div>

          <div className="space-y-2.5">
            {(data?.pending_tasks || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">All pending tasks resolved.</div>
            ) : (
              data?.pending_tasks.map((task: any) => (
                <div
                  key={task.id}
                  className="p-3 rounded-lg border border-slate-100 flex items-start justify-between hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start space-x-3">
                    <button
                      onClick={() => handleToggleTask(task.id)}
                      className="mt-0.5 text-slate-400 hover:text-blue-600"
                    >
                      <Square className="w-4 h-4" />
                    </button>
                    <div>
                      <div className="text-xs font-semibold text-slate-800">{task.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Assigned: <span className="font-medium text-slate-700">{task.assigned_to}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge status={task.priority} size="sm" />
                    <div className="text-[10px] text-slate-400 mt-1">Due {task.due_date}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Transactions & Recent Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Settlements (Payments) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Bank Settlements</h3>
              <p className="text-xs text-slate-500">Latest client payments received and reconciled</p>
            </div>
            <button
              onClick={() => onNavigate('finance_payments')}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium"
            >
              All payments →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase text-[10px]">
                  <th className="py-2">Receipt #</th>
                  <th className="py-2">Client</th>
                  <th className="py-2">Method</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recent_payments || []).map((pay: any) => (
                  <tr key={pay.id} className="hover:bg-slate-50">
                    <td className="py-2.5 font-medium text-blue-600">{pay.payment_number}</td>
                    <td className="py-2.5 font-medium text-slate-800 truncate max-w-[130px]">
                      {pay.customer_name}
                    </td>
                    <td className="py-2.5 text-slate-500">{pay.payment_method}</td>
                    <td className="py-2.5 font-bold text-emerald-600 text-right">
                      ₹{pay.amount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Client Onboarding */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Client Registrations</h3>
              <p className="text-xs text-slate-500">Corporate accounts onboarded into BizFlow</p>
            </div>
            <button
              onClick={() => onNavigate('crm_customers')}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium"
            >
              All customers →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase text-[10px]">
                  <th className="py-2">Client Code</th>
                  <th className="py-2">Company Name</th>
                  <th className="py-2">Type</th>
                  <th className="py-2 text-right">Onboarded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recent_customers || []).map((c: any) => (
                  <tr
                    key={c.id}
                    onClick={() => onNavigate('crm_customers', c.id)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-2.5 font-medium text-blue-600">{c.customer_code}</td>
                    <td className="py-2.5 font-semibold text-slate-800 truncate max-w-[150px]">
                      {c.company_name}
                    </td>
                    <td className="py-2.5">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 font-medium">
                        {c.customer_type}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-400 text-right">{c.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
