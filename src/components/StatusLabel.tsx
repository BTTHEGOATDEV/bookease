import React from 'react';
import { AppointmentStatus } from '../types';
import { CheckCircle2, Clock, Ban, CalendarCheck } from 'lucide-react';

export const STATUS_CONFIG: Record<
  AppointmentStatus,
  {
    label: string;
    bg: string;
    text: string;
    border: string;
    cardBg: string;
    cardBorder: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  confirmed: {
    label: 'Confirmed',
    bg: 'bg-[#EDE9FE]',
    text: 'text-[#5B21B6]',
    border: 'border-[#DDD6FE]',
    cardBg: 'bg-[#F5F3FF]',
    cardBorder: 'border-[#C4B5FD]',
    icon: CalendarCheck,
  },
  pending: {
    label: 'Pending',
    bg: 'bg-[#EFF6FF]',
    text: 'text-[#1D4ED8]',
    border: 'border-[#BFDBFE]',
    cardBg: 'bg-[#EFF6FF]',
    cardBorder: 'border-[#93C5FD]',
    icon: Clock,
  },
  completed: {
    label: 'Completed',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    cardBg: 'bg-emerald-50/90',
    cardBorder: 'border-emerald-300',
    icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    bg: 'bg-slate-100',
    text: 'text-slate-500',
    border: 'border-slate-200',
    cardBg: 'bg-slate-100/80',
    cardBorder: 'border-slate-300',
    icon: Ban,
  },
};

export const StatusLabel: React.FC<{ status: AppointmentStatus; compact?: boolean }> = ({
  status,
  compact = false,
}) => {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
        compact ? 'text-[11px]' : 'text-xs'
      } ${cfg.text}`}
    >
      <Icon className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
      <span>{cfg.label}</span>
    </span>
  );
};
