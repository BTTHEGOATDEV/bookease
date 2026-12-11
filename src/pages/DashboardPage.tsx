import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Ban,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { StaffAvatar } from '../components/StaffAvatar';
import { StatusLabel } from '../components/StatusLabel';
import { useBookEase } from '../context/BookEaseContext';
import { addDaysISO, TODAY_ISO } from '../data/seedData';
import {
  formatCurrency,
  formatShortDate,
  formatTimeDisplay,
} from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const {
    appointments,
    customers,
    services,
    staff,
    payments,
    settings,
    navigateTo,
    openEditAppointmentModal,
    openCreateAppointmentModal,
  } = useBookEase();

  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  const metrics = useMemo(() => {
    const todayApts = appointments.filter(
      (a) => a.date === TODAY_ISO && a.status !== 'cancelled'
    );
    const upcomingApts = appointments.filter(
      (a) =>
        (a.date > TODAY_ISO || (a.date === TODAY_ISO && a.status === 'confirmed')) &&
        a.status !== 'cancelled' &&
        a.status !== 'completed'
    );
    const completedCount = appointments.filter((a) => a.status === 'completed').length;
    const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;
    const todayRevenue = payments
      .filter((p) => p.date === TODAY_ISO && p.status === 'Paid')
      .reduce((sum, p) => sum + p.amount, 0);

    return {
      todayCount: todayApts.length,
      upcomingCount: upcomingApts.length,
      completedCount,
      cancelledCount,
      totalCustomers: customers.length,
      todayRevenue,
    };
  }, [appointments, customers.length, payments]);

  // 7-day appointment trend centered around today (-4 to +2 days)
  const trendData = useMemo(() => {
    const base = new Date();
    return [-4, -3, -2, -1, 0, 1, 2].map((offset) => {
      const iso = addDaysISO(base, offset);
      const dayApts = appointments.filter((a) => a.date === iso);
      const active = dayApts.filter((a) => a.status !== 'cancelled').length;
      const completed = dayApts.filter((a) => a.status === 'completed').length;
      const revenue = dayApts
        .filter((a) => a.status !== 'cancelled')
        .reduce((s, a) => s + a.price, 0);
      return {
        iso,
        label: offset === 0 ? 'Today' : formatShortDate(iso),
        active,
        completed,
        revenue,
      };
    });
  }, [appointments]);

  const maxTrendValue = Math.max(4, ...trendData.map((d) => d.active));

  const recentBookings = useMemo(() => {
    return [...appointments]
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.startTime.localeCompare(a.startTime);
      })
      .slice(0, 6);
  }, [appointments]);

  const statItems = [
    {
      label: "Today's Appointments",
      value: String(metrics.todayCount),
      sub: 'Active on schedule',
      icon: CalendarCheck,
      tone: 'bg-[#EDE9FE] text-[#5B21B6]',
    },
    {
      label: 'Upcoming Bookings',
      value: String(metrics.upcomingCount),
      sub: 'Confirmed & pending',
      icon: Clock,
      tone: 'bg-[#EFF6FF] text-[#1D4ED8]',
    },
    {
      label: 'Completed',
      value: String(metrics.completedCount),
      sub: 'Sessions delivered',
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Cancelled',
      value: String(metrics.cancelledCount),
      sub: 'Voided slots',
      icon: Ban,
      tone: 'bg-slate-100 text-slate-600',
    },
    {
      label: 'Total Customers',
      value: String(metrics.totalCustomers),
      sub: 'Registered profiles',
      icon: Users,
      tone: 'bg-[#F5F3FF] text-[#6D28D9]',
    },
    {
      label: "Today's Revenue",
      value: formatCurrency(metrics.todayRevenue, settings.currencySymbol),
      sub: 'Settled payments today',
      icon: Wallet,
      tone: 'bg-[#EFF6FF] text-[#0F172A]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Studio Welcome & Quick Calendar Anchor */}
      <section className="rounded-2xl bg-gradient-to-r from-[#F5F3FF] via-white to-[#EFF6FF] border border-slate-200/80 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-semibold text-[#6D28D9]">Studio Snapshot</p>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            {metrics.todayCount} appointments scheduled for today
          </h1>
          <p className="text-sm text-slate-600">
            Jump into the live multi-specialist calendar to inspect open slots, assign staff, or reschedule sessions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => openCreateAppointmentModal({ date: TODAY_ISO })}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Quick Book
          </button>
          <button
            type="button"
            onClick={() => navigateTo('calendar')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Calendar className="h-4 w-4" />
            <span>Open Calendar</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* 6 KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="bg-white border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{item.label}</span>
                <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#0F172A] tabular-nums tracking-tight">
                  {item.value}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">{item.sub}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Middle Row: Appointment Trends Chart + Staff Availability */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Appointment Trends */}
        <section className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#6D28D9]" />
                <h2 className="text-base font-semibold text-[#0F172A]">Appointment Trends</h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                7-day booking volume &amp; projected daily value
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#7C3AED]" />
                Total Booked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#93C5FD]" />
                Completed
              </span>
            </div>
          </div>

          {/* Crisp SVG/Flex Bar Visualization */}
          <div className="relative h-56 flex items-end justify-between gap-3 pt-6 pb-2 border-b border-slate-100">
            {trendData.map((day, idx) => {
              const totalPct = (day.active / maxTrendValue) * 100;
              const compPct = (day.completed / maxTrendValue) * 100;
              const isHovered = hoveredBarIndex === idx;
              const isToday = day.iso === TODAY_ISO;

              return (
                <div
                  key={day.iso}
                  onMouseEnter={() => setHoveredBarIndex(idx)}
                  onMouseLeave={() => setHoveredBarIndex(null)}
                  className="flex-1 h-full flex flex-col items-center justify-end group relative"
                >
                  {isHovered && (
                    <div className="absolute -top-2 z-10 bg-[#0F172A] text-white text-[11px] rounded-lg px-2.5 py-1.5 shadow-md whitespace-nowrap pointer-events-none">
                      <p className="font-semibold">{day.label}</p>
                      <p className="tabular-nums text-slate-200">
                        {day.active} bookings · {formatCurrency(day.revenue, settings.currencySymbol)}
                      </p>
                    </div>
                  )}

                  <div className="w-full max-w-[44px] h-40 flex items-end justify-center gap-1.5">
                    <div
                      style={{ height: `${Math.max(8, totalPct)}%` }}
                      className={`w-4 sm:w-5 rounded-t-lg transition-all ${
                        isToday ? 'bg-[#6D28D9]' : 'bg-[#8B5CF6]/85 group-hover:bg-[#6D28D9]'
                      }`}
                    />
                    <div
                      style={{ height: `${day.completed > 0 ? Math.max(8, compPct) : 0}%` }}
                      className="w-3 sm:w-4 rounded-t-lg bg-[#93C5FD]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-3 pt-2.5">
            {trendData.map((day) => (
              <div
                key={day.iso}
                className={`flex-1 text-center text-xs tabular-nums ${
                  day.iso === TODAY_ISO ? 'font-semibold text-[#6D28D9]' : 'text-slate-500'
                }`}
              >
                {day.label}
              </div>
            ))}
          </div>
        </section>

        {/* Staff Availability Snapshot */}
        <section className="bg-white border border-slate-200/80 rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Staff Availability</h2>
              <p className="text-xs text-slate-500 mt-0.5">Live specialist roster</p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('staff')}
              className="text-xs font-medium text-[#6D28D9] hover:underline whitespace-nowrap"
            >
              Manage team
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {staff.map((member) => {
              const countToday = appointments.filter(
                (a) =>
                  a.staffId === member.id &&
                  a.date === TODAY_ISO &&
                  a.status !== 'cancelled'
              ).length;

              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-slate-100"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <StaffAvatar src={member.avatar} name={member.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] truncate">
                        {member.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{member.role}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-semibold ${
                        member.availability === 'Available'
                          ? 'text-emerald-700'
                          : member.availability === 'Busy'
                          ? 'text-amber-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {member.availability}
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {countToday} today
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Bookings Table */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Recent Bookings</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest scheduled and completed appointments across your studio
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('appointments')}
            className="text-xs font-semibold text-[#6D28D9] hover:underline whitespace-nowrap"
          >
            View all appointments
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-[#FAF9FF] text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-6">Reference</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Service</th>
                <th className="py-3 px-4">Specialist</th>
                <th className="py-3 px-4">Date &amp; Time</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recentBookings.map((apt) => {
                const customer = customers.find((c) => c.id === apt.customerId);
                const service = services.find((s) => s.id === apt.serviceId);
                const member = staff.find((s) => s.id === apt.staffId);

                return (
                  <tr
                    key={apt.id}
                    onClick={() => openEditAppointmentModal(apt)}
                    className="hover:bg-[#F9F8FF] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-6 font-mono text-xs font-medium text-[#6D28D9] tabular-nums">
                      {apt.referenceCode}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#0F172A]">
                      {customer?.name}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{service?.name}</td>
                    <td className="py-3 px-4">
                      {member && (
                        <div className="flex items-center gap-2">
                          <StaffAvatar src={member.avatar} name={member.name} size="xs" />
                          <span className="text-slate-700 text-xs">{member.name}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatShortDate(apt.date)} · {formatTimeDisplay(apt.startTime)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                      {formatCurrency(apt.price, settings.currencySymbol)}
                    </td>
                    <td className="py-3 px-6 text-right">
                      <div className="inline-flex justify-end">
                        <StatusLabel status={apt.status} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
