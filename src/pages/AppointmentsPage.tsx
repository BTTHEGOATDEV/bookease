import React, { useMemo, useState } from 'react';
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Plus,
  Search,
} from 'lucide-react';
import { StaffAvatar } from '../components/StaffAvatar';
import { StatusLabel } from '../components/StatusLabel';
import { useBookEase } from '../context/BookEaseContext';
import { TODAY_ISO } from '../data/seedData';
import { AppointmentStatus } from '../types';
import {
  formatCurrency,
  formatReadableDate,
  formatTimeDisplay,
} from '../utils/formatters';

type DateRangeFilter = 'all' | 'today' | 'upcoming' | 'past';

export const AppointmentsPage: React.FC = () => {
  const {
    appointments,
    customers,
    services,
    staff,
    settings,
    openCreateAppointmentModal,
    openEditAppointmentModal,
    updateAppointmentStatus,
    requestConfirm,
  } = useBookEase();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'all'>('all');
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('all');
  const [staffFilter, setStaffFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...appointments]
      .filter((apt) => {
        if (statusFilter !== 'all' && apt.status !== statusFilter) return false;
        if (staffFilter !== 'all' && apt.staffId !== staffFilter) return false;
        if (dateFilter === 'today' && apt.date !== TODAY_ISO) return false;
        if (dateFilter === 'upcoming' && apt.date < TODAY_ISO) return false;
        if (dateFilter === 'past' && apt.date >= TODAY_ISO) return false;

        if (!q) return true;
        const customer = customers.find((c) => c.id === apt.customerId);
        const service = services.find((s) => s.id === apt.serviceId);
        const member = staff.find((s) => s.id === apt.staffId);
        return (
          apt.referenceCode.toLowerCase().includes(q) ||
          (customer?.name.toLowerCase().includes(q) ?? false) ||
          (service?.name.toLowerCase().includes(q) ?? false) ||
          (member?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return a.startTime.localeCompare(b.startTime);
      });
  }, [appointments, customers, services, staff, search, statusFilter, staffFilter, dateFilter]);

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Appointments</h1>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Showing {filtered.length} of {appointments.length} total bookings
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreateAppointmentModal({ date: TODAY_ISO })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Create Appointment</span>
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'confirmed', 'pending', 'completed', 'cancelled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-[#EDE9FE] text-[#4C1D95]'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {st === 'all' ? 'All Statuses' : st}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, service, ref..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#6D28D9]"
              />
            </div>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateRangeFilter)}
              aria-label="Filter by date range"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="upcoming">Today &amp; Upcoming</option>
              <option value="past">Past</option>
            </select>

            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              aria-label="Filter by staff"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700"
            >
              <option value="all">All Staff</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Appointments Table */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-[#0F172A]">No matching appointments</p>
            <p className="text-xs text-slate-500 mt-1">
              Try adjusting your search query or status filters, or book a new slot.
            </p>
            <button
              type="button"
              onClick={() => openCreateAppointmentModal({ date: TODAY_ISO })}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6D28D9] text-white text-xs font-medium"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Appointment
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-[#FAF9FF] text-[11px] font-semibold text-slate-500">
                  <th className="py-3.5 px-5">Customer</th>
                  <th className="py-3.5 px-4">Service</th>
                  <th className="py-3.5 px-4">Assigned Staff</th>
                  <th className="py-3.5 px-4">Date &amp; Time</th>
                  <th className="py-3.5 px-4 text-right">Duration</th>
                  <th className="py-3.5 px-4 text-right">Price</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((apt) => {
                  const customer = customers.find((c) => c.id === apt.customerId);
                  const service = services.find((s) => s.id === apt.serviceId);
                  const member = staff.find((s) => s.id === apt.staffId);

                  return (
                    <tr key={apt.id} className="hover:bg-[#FAF9FF] transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#0F172A]">
                          {customer?.name || 'Customer'}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400">
                          {apt.referenceCode}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-slate-700 font-medium">{service?.name}</p>
                        <p className="text-[11px] text-slate-400">{service?.category}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        {member && (
                          <div className="flex items-center gap-2">
                            <StaffAvatar src={member.avatar} name={member.name} size="xs" />
                            <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
                              {member.name}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        <p className="font-medium text-[#0F172A]">
                          {formatReadableDate(apt.date)}
                        </p>
                        <p className="text-slate-500">{formatTimeDisplay(apt.startTime)}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {apt.duration} min
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                        {formatCurrency(apt.price, settings.currencySymbol)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel status={apt.status} />
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center justify-end gap-1.5">
                          {(apt.status === 'confirmed' || apt.status === 'pending') && (
                            <button
                              type="button"
                              onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                              title="Mark Completed"
                              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditAppointmentModal(apt)}
                            title="Reschedule / Edit"
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-[#EDE9FE] hover:text-[#5B21B6] transition-colors"
                          >
                            <CalendarClock className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditAppointmentModal(apt)}
                            title="Edit Appointment"
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          {apt.status !== 'cancelled' && apt.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm({
                                  title: 'Cancel Appointment?',
                                  description: `Are you sure you want to cancel ${apt.referenceCode} for ${
                                    customer?.name || 'this customer'
                                  }?`,
                                  confirmLabel: 'Cancel Booking',
                                  tone: 'danger',
                                  onConfirm: () => updateAppointmentStatus(apt.id, 'cancelled'),
                                })
                              }
                              title="Cancel Appointment"
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors"
                            >
                              <Ban className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
