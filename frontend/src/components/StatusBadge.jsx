import React from 'react';
import { Clock, CheckCircle2, BadgeCheck, XCircle } from 'lucide-react';

const STATUS_MAP = {
  PENDING: {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-700 ring-amber-200',
    Icon: Clock,
  },
  CONFIRMED: {
    label: 'Confirmed',
    className: 'bg-sky-50 text-sky-700 ring-sky-200',
    Icon: CheckCircle2,
  },
  COMPLETED: {
    label: 'Completed',
    className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    Icon: BadgeCheck,
  },
  CANCELLED: {
    label: 'Cancelled',
    className: 'bg-rose-50 text-rose-700 ring-rose-200',
    Icon: XCircle,
  },
};

export default function StatusBadge({ status }) {
  const config = STATUS_MAP[status] || STATUS_MAP.PENDING;
  const { label, className, Icon } = config;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ring-inset ${className}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
}
