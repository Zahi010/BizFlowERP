import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  Calendar,
  Filter,
  TrendingUp,
  Users,
  Briefcase,
  AlertTriangle,
  FileSpreadsheet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import { reportsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface ReportsViewProps {
  onNavigate?: (view: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const isConsultant = user?.role?.name === 'Consultant';
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('FY2026-27');

  const fetchAnalytics = async (selectedPeriod?: string) => {
    setLoading(true);
    try {
      const activePeriod = selectedPeriod || period;
      const res = await reportsApi.getAnalytics(activePeriod);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(period);
  }, [period]);

  const exportCSV = (dataArr: any[], filename: string) => {
    if (!dataArr || dataArr.length === 0) return;
    const headers = Object.keys(dataArr[0]).join(',');
    const rows = dataArr.map((row) =>
      Object.values(row)
        .map((val) => `"${val}"`)
        .join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const PIE_COLORS = ['#3B82F6', '#10B981', '#6366F1', '#F59E0B', '#EC4899', '#8B5CF6', '#14B8A6'];

  if (loading || !data) {
    return (
      <div className="flex h-96 items-center justify-center text-sm text-slate-500">
        Aggregating enterprise analytical data...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Reports & Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Operational turnaround benchmarks, conversion funnels, receivables aging & workload analytics.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1 bg-slate-100 rounded-lg p-1 text-xs">
            {['This Month', 'Last Quarter', 'FY2026-27'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  period === p
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            onClick={() => exportCSV(data?.employee_workload || [], 'BizFlow_Operational_Report')}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          {!isConsultant && onNavigate && (
            <button
              onClick={() => onNavigate('finance_pl')}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0 border border-blue-200"
            >
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span>Profit &amp; Loss Statement</span>
            </button>
          )}
        </div>
      </div>

      {/* Top 3 Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Lead-To-Client Conversion
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600">{data?.conversion_rate}%</div>
          <div className="text-xs text-slate-500 mt-1">Based on CRM stage progressions</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Total Outstanding Receivables
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-600">
            ₹
            {(
              (data?.invoice_aging || []).reduce((acc: number, curr: any) => acc + curr.amount, 0)
            ).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-1">Sum across overdue/unpaid invoices</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Service Lines Handled
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">
            {(data?.applications_by_category || []).length} Categories
          </div>
          <div className="text-xs text-slate-500 mt-1">Corporate, Tax, Visa & Licensing</div>
        </div>
      </div>

      {/* Row 1: Lead Conversion Funnel & Service Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lead Funnel */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">CRM Lead Pipeline Funnel</h3>
              <p className="text-xs text-slate-500">Distribution of prospective inquiries by stage</p>
            </div>
            <button
              onClick={() => exportCSV(data.conversion_funnel, 'Lead_Funnel_Report')}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              Export
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.conversion_funnel}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip
                  formatter={(val: any) => [`${val} Leads`, 'Count']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Applications by Category */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Service Category Distribution</h3>
              <p className="text-xs text-slate-500">Volume of active applications per practice area</p>
            </div>
            <button
              onClick={() => exportCSV(data.applications_by_category, 'Service_Category_Distribution')}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              Export
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.applications_by_category}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="count"
                  nameKey="category"
                >
                  {(data.applications_by_category || []).map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any) => [`${val} Applications`, name]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '10px' }}
                  layout="horizontal"
                  align="center"
                  verticalAlign="bottom"
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Outstanding Receivables Aging & Staff Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Receivables Aging */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Outstanding Invoices Aging Analysis</h3>
              <p className="text-xs text-slate-500">Aging buckets of receivables (INR)</p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.invoice_aging}
                margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="bracket" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Due Amount']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="amount" fill="#F43F5E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Staff Workload Table */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Associate Workload Allocation</h3>
              <p className="text-xs text-slate-500">Active vs completed cases by consultant</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase text-[10px]">
                  <th className="py-2.5">Associate</th>
                  <th className="py-2.5">Department</th>
                  <th className="py-2.5 text-center">Active Cases</th>
                  <th className="py-2.5 text-center">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.employee_workload || []).map((emp: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2.5 font-semibold text-slate-900">{emp.employee}</td>
                    <td className="py-2.5 text-slate-500 text-[11px]">{emp.department}</td>
                    <td className="py-2.5 text-center">
                      <span className="rounded-full bg-blue-100 text-blue-700 px-2 py-0.5 font-bold">
                        {emp.active_applications}
                      </span>
                    </td>
                    <td className="py-2.5 text-center">
                      <span className="rounded-full bg-emerald-100 text-emerald-700 px-2 py-0.5 font-bold">
                        {emp.completed_applications}
                      </span>
                    </td>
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
