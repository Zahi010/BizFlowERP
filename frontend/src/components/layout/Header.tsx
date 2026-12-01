import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Bell,
  Menu,
  ChevronDown,
  UserCheck,
  LogOut,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ExternalLink,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { notificationsApi } from '../../services/api';
import { NotificationItem } from '../../types';

interface HeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  activeView: string;
  onOpenSearch: () => void;
  onNavigate: (view: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  sidebarOpen,
  setSidebarOpen,
  activeView,
  onOpenSearch,
  onNavigate,
}) => {
  const { user, login, logout, switchUser, demoUsers } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const res = await notificationsApi.getNotifications();
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch (err) {
      console.error('Error fetching notifications', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setShowNotifMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id: number) => {
    try {
      await notificationsApi.markAsRead(id);
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const getBreadcrumbs = () => {
    const parts = activeView.split('_');
    const main = parts[0];
    const sub = parts[1];

    const map: Record<string, string> = {
      dashboard: 'Dashboard',
      crm: 'CRM',
      leads: 'Leads',
      customers: 'Customers',
      followups: 'Follow-ups',
      services: 'Service Management',
      documents: 'Document Management',
      finance: 'Finance',
      quotations: 'Quotations',
      invoices: 'Invoices',
      payments: 'Payments',
      expenses: 'Expenses',
      employees: 'Employee Management',
      reports: 'Reports & Analytics',
      notifications: 'Notifications',
      settings: 'Settings',
    };

    return (
      <div className="flex items-center text-xs text-slate-500 font-medium space-x-1.5">
        <span className="text-slate-400">BizFlow ERP</span>
        <span>/</span>
        <span className="text-slate-700 capitalize font-semibold">{map[main] || main}</span>
        {sub && (
          <>
            <span>/</span>
            <span className="text-blue-600 font-semibold">{map[sub] || sub}</span>
          </>
        )}
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 sm:px-6">
      {/* Left: Sidebar Toggle & Breadcrumb */}
      <div className="flex items-center space-x-4">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          title="Toggle Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:block">{getBreadcrumbs()}</div>
      </div>

      {/* Right: Search, Notifications, Demo User Switcher */}
      <div className="flex items-center space-x-3">
        {/* Global Search Bar Trigger */}
        <button
          onClick={onOpenSearch}
          className="flex items-center space-x-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 hover:border-slate-300 hover:bg-slate-100 transition-colors w-40 sm:w-64 justify-between"
        >
          <span className="flex items-center space-x-2">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span className="truncate">Search records...</span>
          </span>
          <kbd className="hidden sm:inline-block rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 shadow-xs">
            Ctrl K
          </kbd>
        </button>

        {/* Quick Switch to Client Portal */}
        <button
          onClick={async () => {
            await login('client@nexatech.co.in', 'client123');
          }}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-all shadow-sm"
          title="Switch to Client Self-Service Portal (NexaTech Solutions)"
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Switch to Client Portal</span>
        </button>

        {/* Notifications Icon & Dropdown */}
        <div className="relative" ref={notifMenuRef}>
          <button
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-xs">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl py-2 z-50">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-semibold text-slate-800">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                      {unreadCount} unread
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No notifications right now.
                  </div>
                ) : (
                  notifications.slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 hover:bg-slate-50 transition-colors flex items-start justify-between ${
                        !n.is_read ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <div className="pr-2">
                        <div className="flex items-center space-x-1.5">
                          {!n.is_read && (
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                          )}
                          <span className="text-xs font-semibold text-slate-800">{n.title}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 line-clamp-2">{n.message}</p>
                      </div>
                      {!n.is_read && (
                        <button
                          onClick={() => handleMarkAsRead(n.id)}
                          title="Mark read"
                          className="text-slate-400 hover:text-blue-600 p-1"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-slate-100 px-4 py-2 text-center bg-slate-50/50">
                <button
                  onClick={() => {
                    setShowNotifMenu(false);
                    onNavigate('notifications');
                  }}
                  className="text-xs font-medium text-slate-600 hover:text-blue-600"
                >
                  View all in Notification Center →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu with Role Switcher */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center space-x-2.5 rounded-lg border border-slate-200 bg-white p-1.5 sm:px-2.5 hover:bg-slate-50 transition-colors"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white uppercase shadow-xs">
              {user?.full_name ? user.full_name[0] : 'U'}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-slate-800 leading-tight">
                {user?.full_name || 'Loading...'}
              </div>
              <div className="text-[10px] font-medium text-blue-600 flex items-center gap-1">
                <Shield className="w-2.5 h-2.5 inline" /> {user?.role?.name || 'Super Admin'}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white shadow-xl py-2 z-50">
              <div className="border-b border-slate-100 px-4 py-3">
                <div className="text-sm font-semibold text-slate-900">{user?.full_name}</div>
                <div className="text-xs text-slate-500">{user?.email}</div>
                <div className="mt-1.5 inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 border border-blue-200">
                  Role: {user?.role?.name || 'Super Admin'}
                </div>
              </div>

              {/* Fast Prototype Demo Role Switcher */}
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-100">
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <UserCheck className="w-3 h-3 text-slate-400" /> Switch Demo Role
                </div>
                <div className="space-y-1">
                  {demoUsers.map((du) => {
                    const isCurrent = du.id === user?.id;
                    return (
                      <button
                        key={du.id}
                        onClick={() => {
                          switchUser(du.id);
                          setShowUserMenu(false);
                        }}
                        className={`w-full text-left px-2 py-1.5 rounded-md text-xs flex items-center justify-between transition-colors ${
                          isCurrent
                            ? 'bg-blue-600 text-white font-semibold'
                            : 'hover:bg-slate-200/70 text-slate-700'
                        }`}
                      >
                        <span className="truncate">{du.full_name}</span>
                        <span className={`text-[10px] ${isCurrent ? 'text-blue-100' : 'text-slate-400'}`}>
                          {du.role}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-1">
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    onNavigate('settings');
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Company & System Settings
                </button>
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    logout();
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors flex items-center space-x-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
