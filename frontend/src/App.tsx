import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { GlobalSearchModal } from './components/common/GlobalSearchModal';

// Views
import { DashboardView } from './views/DashboardView';
import { CRMView } from './views/CRMView';
import { ServicesView } from './views/ServicesView';
import { DocumentsView } from './views/DocumentsView';
import { FinanceView } from './views/FinanceView';
import { EmployeesView } from './views/EmployeesView';
import { ReportsView } from './views/ReportsView';
import { NotificationsView } from './views/NotificationsView';
import { SettingsView } from './views/SettingsView';
import { LoginView } from './views/LoginView';
import { ClientPortalView } from './views/ClientPortalView';

const MainLayout: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeView, setActiveView] = useState('dashboard');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [navTargetId, setNavTargetId] = useState<number | undefined>(undefined);

  // Global Ctrl+K shortcut for quick search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-xs font-semibold text-slate-400">Loading BizFlow Enterprise ERP...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  // Dedicated portal experience for authenticated clients
  if (user.role?.name === 'Client') {
    return <ClientPortalView />;
  }

  const handleNavigate = (view: string, id?: number) => {
    setNavTargetId(id);
    setActiveView(view);
  };

  const renderActiveView = () => {
    if (activeView === 'dashboard') {
      return <DashboardView onNavigate={handleNavigate} />;
    }

    // CRM Sub-views
    if (activeView.startsWith('crm')) {
      const sub = activeView.includes('_') ? (activeView.split('_')[1] as any) : 'leads';
      return (
        <CRMView
          initialSubTab={sub}
          initialCustomerId={activeView === 'crm_customers' ? navTargetId : undefined}
          initialLeadId={activeView === 'crm_leads' ? navTargetId : undefined}
          onNavigate={handleNavigate}
        />
      );
    }

    // Services Sub-views
    if (activeView.startsWith('services')) {
      const filter = activeView.includes('_') ? (activeView.split('_')[1] as any) : 'all';
      return (
        <ServicesView
          key={activeView}
          initialFilter={filter}
          initialApplicationId={navTargetId}
          onNavigate={handleNavigate}
        />
      );
    }

    // Documents
    if (activeView === 'documents') {
      return <DocumentsView />;
    }

    // Finance Sub-views
    if (activeView.startsWith('finance')) {
      const sub = activeView.includes('_') ? (activeView.split('_')[1] as any) : 'invoices';
      return (
        <FinanceView
          initialSubTab={sub}
          initialInvoiceId={activeView === 'finance_invoices' ? navTargetId : undefined}
        />
      );
    }

    // Employees
    if (activeView === 'employees') {
      return <EmployeesView />;
    }

    // Reports
    if (activeView === 'reports') {
      return <ReportsView onNavigate={handleNavigate} />;
    }

    // Notifications
    if (activeView === 'notifications') {
      return <NotificationsView onNavigate={handleNavigate} />;
    }

    // Settings
    if (activeView === 'settings') {
      return <SettingsView />;
    }

    return <DashboardView onNavigate={handleNavigate} />;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Persistent Sidebar */}
      <Sidebar
        activeView={activeView}
        setActiveView={handleNavigate}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ease-in-out min-w-0 ${sidebarOpen ? 'lg:pl-64' : 'lg:pl-20'
          }`}
      >
        <Header
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          activeView={activeView}
          onOpenSearch={() => setIsSearchOpen(true)}
          onNavigate={handleNavigate}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {renderActiveView()}
        </main>
      </div>

      {/* Global Search Modal (Ctrl+K) */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={handleNavigate}
      />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}
