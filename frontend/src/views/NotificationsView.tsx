import React, { useState, useEffect } from 'react';
import {
  Bell,
  CheckCircle2,
  Check,
  AlertTriangle,
  Clock,
  Briefcase,
  FileText,
  DollarSign,
  UserPlus,
  Trash2,
} from 'lucide-react';
import { notificationsApi } from '../services/api';
import { NotificationItem } from '../types';

interface NotificationsViewProps {
  onNavigate: (view: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({ onNavigate }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<'All' | 'Unread'>('All');

  const fetchNotifs = async () => {
    try {
      const res = await notificationsApi.getNotifications();
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const handleMarkAsRead = async (id: number) => {
    try {
      await notificationsApi.markAsRead(id);
      fetchNotifs();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      fetchNotifs();
    } catch (err) {
      console.error(err);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'Lead':
        return <UserPlus className="w-4 h-4 text-blue-600" />;
      case 'Application':
        return <Briefcase className="w-4 h-4 text-purple-600" />;
      case 'Document':
        return <FileText className="w-4 h-4 text-amber-600" />;
      case 'Payment':
        return <DollarSign className="w-4 h-4 text-emerald-600" />;
      case 'Deadline':
        return <Clock className="w-4 h-4 text-rose-600" />;
      default:
        return <Bell className="w-4 h-4 text-slate-600" />;
    }
  };

  const filtered = notifications.filter((n) => {
    if (filter === 'Unread') return !n.is_read;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Notification Center</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time corporate alerts for lead assignments, statutory filing deadlines & invoice settlements.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Mark All as Read ({unreadCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 bg-white p-2.5 rounded-xl border border-slate-200 w-fit text-xs font-medium">
        <button
          onClick={() => setFilter('All')}
          className={`px-3 py-1 rounded-lg transition-colors ${
            filter === 'All' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          onClick={() => setFilter('Unread')}
          className={`px-3 py-1 rounded-lg transition-colors ${
            filter === 'Unread'
              ? 'bg-slate-900 text-white font-bold'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notification List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-400">
            No notifications in this filter view.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className={`p-4 flex items-start justify-between hover:bg-slate-50 transition-colors ${
                !item.is_read ? 'bg-blue-50/30' : ''
              }`}
            >
              <div className="flex items-start space-x-3.5 pr-4">
                <div className="p-2 rounded-lg bg-slate-100 shrink-0 mt-0.5">{getIcon(item.type)}</div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-900">{item.title}</span>
                    {!item.is_read && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                    )}
                    <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[10px] font-semibold text-slate-600">
                      {item.type}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700">{item.message}</p>
                  <span className="mt-1 text-[10px] text-slate-400 block">
                    {new Date(item.created_at).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>

              {!item.is_read && (
                <button
                  onClick={() => handleMarkAsRead(item.id)}
                  title="Mark as read"
                  className="px-2.5 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded font-semibold shrink-0"
                >
                  Mark read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
