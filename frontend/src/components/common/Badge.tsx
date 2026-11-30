import React from 'react';

interface BadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ status, size = 'md' }) => {
  const getBadgeStyle = (val: string) => {
    const s = val.toLowerCase();
    
    // Success / Completed / Verified / Paid
    if (s.includes('completed') || s.includes('verified') || s.includes('paid') || s.includes('converted') || s.includes('accepted') || s === 'active') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/20';
    }
    // In Progress / Processing / Under Review / Under Verification / Partially Paid
    if (s.includes('processing') || s.includes('review') || s.includes('verification') || s.includes('partial') || s.includes('progress') || s.includes('sent') || s.includes('interested')) {
      return 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-600/20';
    }
    // Warning / Waiting / Pending / Contacted
    if (s.includes('pending') || s.includes('waiting') || s.includes('contacted') || s.includes('draft') || s === 'new') {
      return 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-600/20';
    }
    // High / Urgent Priority
    if (s === 'urgent') {
      return 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-600/20';
    }
    if (s === 'high') {
      return 'bg-orange-50 text-orange-700 border-orange-200 ring-orange-600/20';
    }
    // Danger / Overdue / Rejected / Expired / Lost / Cancelled
    if (s.includes('overdue') || s.includes('reject') || s.includes('expired') || s.includes('lost') || s.includes('cancel') || s === 'inactive') {
      return 'bg-red-50 text-red-700 border-red-200 ring-red-600/20';
    }
    // Default / Neutral
    return 'bg-slate-100 text-slate-700 border-slate-200 ring-slate-600/20';
  };

  const sizeClasses = size === 'sm' ? 'px-1.5 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center font-medium rounded-md border ring-1 ring-inset ${getBadgeStyle(
        status
      )} ${sizeClasses}`}
    >
      <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-current opacity-70"></span>
      {status}
    </span>
  );
};
