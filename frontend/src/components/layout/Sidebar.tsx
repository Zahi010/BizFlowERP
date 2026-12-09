import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  FileCheck2,
  Receipt,
  UserCog,
  BarChart3,
  Bell,
  Settings,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  PlusCircle,
  Clock,
  CheckCircle,
  FileText,
  DollarSign,
  TrendingDown,
  TrendingUp,
  PhoneCall,
  UserPlus,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  setActiveView,
  isOpen,
}) => {
  const { user } = useAuth();
  const isAccountant = user?.role?.name === 'Accountant';
  const isEmployee = user?.role?.name === 'Consultant';
  const [crmOpen, setCrmOpen] = useState(true);
  const [servicesOpen, setServicesOpen] = useState(true);
  const [financeOpen, setFinanceOpen] = useState(true);

  const isCurrent = (view: string) => activeView === view;
  const isParentActive = (prefix: string) => activeView.startsWith(prefix);

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-slate-900 border-r border-slate-800 text-slate-300 transition-all duration-300 ease-in-out ${
        isOpen ? 'w-64' : 'w-0 -translate-x-full lg:w-20 lg:translate-x-0'
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center px-5 border-b border-slate-800/80 justify-between">
        <div className="flex items-center space-x-3 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white font-black text-lg shadow-md shadow-blue-500/20">
            B
          </div>
          {isOpen && (
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-wider text-white">BIZFLOW</span>
              <span className="text-[10px] font-medium tracking-tight text-slate-400">
                Corporate Services ERP
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {/* 1. Dashboard */}
        <button
          onClick={() => setActiveView('dashboard')}
          className={`w-full flex items-center rounded-lg px-3 py-2 text-xs font-medium transition-all ${
            isCurrent('dashboard')
              ? 'bg-blue-600 text-white shadow-sm font-semibold'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Dashboard"
        >
          <LayoutDashboard className="w-4 h-4 shrink-0 mr-3" />
          {isOpen && <span>Dashboard</span>}
        </button>

        {/* 2. CRM Section */}
        <div>
          <button
            onClick={() => {
              if (!isOpen) return;
              setCrmOpen(!crmOpen);
            }}
            className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
              isParentActive('crm')
                ? 'text-white bg-slate-800/60 font-semibold'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center">
              <Users className="w-4 h-4 shrink-0 mr-3 text-blue-400" />
              {isOpen && <span>CRM</span>}
            </div>
            {isOpen && (crmOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />)}
          </button>

          {isOpen && crmOpen && (
            <div className="mt-1 pl-7 space-y-0.5 border-l border-slate-800 ml-4">
              <button
                onClick={() => setActiveView('crm_leads')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('crm_leads')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <UserPlus className="w-3 h-3 mr-2" /> Leads
              </button>
              <button
                onClick={() => setActiveView('crm_customers')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('crm_customers')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <Users className="w-3 h-3 mr-2" /> Customers
              </button>
              <button
                onClick={() => setActiveView('crm_followups')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('crm_followups')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <PhoneCall className="w-3 h-3 mr-2" /> Follow-ups
              </button>
            </div>
          )}
        </div>

        {/* 3. Service Management (Hidden for Accountant) */}
        {!isAccountant && (
        <div>
          <button
            onClick={() => {
              if (!isOpen) return;
              setServicesOpen(!servicesOpen);
            }}
            className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
              isParentActive('services')
                ? 'text-white bg-slate-800/60 font-semibold'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center">
              <Briefcase className="w-4 h-4 shrink-0 mr-3 text-emerald-400" />
              {isOpen && <span>Service Management</span>}
            </div>
            {isOpen && (servicesOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />)}
          </button>

          {isOpen && servicesOpen && (
            <div className="mt-1 pl-7 space-y-0.5 border-l border-slate-800 ml-4">
              <button
                onClick={() => setActiveView('services')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('services')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <Briefcase className="w-3 h-3 mr-2" /> All Services
              </button>
              <button
                onClick={() => setActiveView('services_new')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('services_new')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <PlusCircle className="w-3 h-3 mr-2" /> New Application
              </button>
              <button
                onClick={() => setActiveView('services_pending')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('services_pending')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <Clock className="w-3 h-3 mr-2 text-amber-400" /> Pending Applications
              </button>
              <button
                onClick={() => setActiveView('services_completed')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('services_completed')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <CheckCircle className="w-3 h-3 mr-2 text-emerald-400" /> Completed Applications
              </button>
            </div>
          )}
        </div>
        )}

        {/* 4. Document Management */}
        <button
          onClick={() => setActiveView('documents')}
          className={`w-full flex items-center rounded-lg px-3 py-2 text-xs font-medium transition-all ${
            isCurrent('documents')
              ? 'bg-blue-600 text-white shadow-sm font-semibold'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Document Management"
        >
          <FileCheck2 className="w-4 h-4 shrink-0 mr-3 text-indigo-400" />
          {isOpen && <span>Document Management</span>}
        </button>

        {/* 5. Finance Section */}
        <div>
          <button
            onClick={() => {
              if (!isOpen) return;
              setFinanceOpen(!financeOpen);
            }}
            className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
              isParentActive('finance')
                ? 'text-white bg-slate-800/60 font-semibold'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center">
              <Receipt className="w-4 h-4 shrink-0 mr-3 text-amber-400" />
              {isOpen && <span>Finance</span>}
            </div>
            {isOpen && (financeOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />)}
          </button>

          {isOpen && financeOpen && (
            <div className="mt-1 pl-7 space-y-0.5 border-l border-slate-800 ml-4">
              <button
                onClick={() => setActiveView('finance_quotations')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('finance_quotations')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <FileText className="w-3 h-3 mr-2" /> Quotations
              </button>
              <button
                onClick={() => setActiveView('finance_invoices')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('finance_invoices')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <Receipt className="w-3 h-3 mr-2" /> Invoices
              </button>
              <button
                onClick={() => setActiveView('finance_payments')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('finance_payments')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <DollarSign className="w-3 h-3 mr-2 text-emerald-400" /> Payments
              </button>
              {!isEmployee && (
              <>
              <button
                onClick={() => setActiveView('finance_expenses')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('finance_expenses')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <TrendingDown className="w-3 h-3 mr-2 text-rose-400" /> Expenses
              </button>
              <button
                onClick={() => setActiveView('finance_pl')}
                className={`w-full flex items-center rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isCurrent('finance_pl')
                    ? 'text-blue-400 bg-slate-800 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <TrendingUp className="w-3 h-3 mr-2 text-emerald-400" /> Profit &amp; Loss
              </button>
              </>
              )}
            </div>
          )}
        </div>

        {/* 6. Employee Management (Hidden for Accountant and Employee) */}
        {!isAccountant && !isEmployee && (
        <button
          onClick={() => setActiveView('employees')}
          className={`w-full flex items-center rounded-lg px-3 py-2 text-xs font-medium transition-all ${
            isCurrent('employees')
              ? 'bg-blue-600 text-white shadow-sm font-semibold'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Employee Management"
        >
          <UserCog className="w-4 h-4 shrink-0 mr-3 text-cyan-400" />
          {isOpen && <span>Employee Management</span>}
        </button>
        )}

        {/* 7. Reports */}
        <button
          onClick={() => setActiveView('reports')}
          className={`w-full flex items-center rounded-lg px-3 py-2 text-xs font-medium transition-all ${
            isCurrent('reports')
              ? 'bg-blue-600 text-white shadow-sm font-semibold'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Reports"
        >
          <BarChart3 className="w-4 h-4 shrink-0 mr-3 text-purple-400" />
          {isOpen && <span>Reports & Analytics</span>}
        </button>

        {/* 8. Notifications */}
        <button
          onClick={() => setActiveView('notifications')}
          className={`w-full flex items-center rounded-lg px-3 py-2 text-xs font-medium transition-all ${
            isCurrent('notifications')
              ? 'bg-blue-600 text-white shadow-sm font-semibold'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Notifications"
        >
          <Bell className="w-4 h-4 shrink-0 mr-3 text-amber-300" />
          {isOpen && <span>Notifications</span>}
        </button>

        {/* 9. Settings (Hidden for Accountant and Employee) */}
        {!isAccountant && !isEmployee && (
        <button
          onClick={() => setActiveView('settings')}
          className={`w-full flex items-center rounded-lg px-3 py-2 text-xs font-medium transition-all ${
            isCurrent('settings')
              ? 'bg-blue-600 text-white shadow-sm font-semibold'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Settings"
        >
          <Settings className="w-4 h-4 shrink-0 mr-3 text-slate-400" />
          {isOpen && <span>Settings</span>}
        </button>
        )}
      </div>

      {/* System Status Pill Footer */}
      {isOpen && (
        <div className="p-3 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center space-x-2 text-[11px] text-slate-400">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-medium text-slate-300">BizFlow Enterprise v1.0</span>
          </div>
        </div>
      )}
    </aside>
  );
};
