import React, { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, TrendingUp, XCircle } from 'lucide-react';
import { StaffAvatar } from '../components/StaffAvatar';
import { useBookEase } from '../context/BookEaseContext';
import { addDaysISO, TODAY_ISO } from '../data/seedData';
import { formatCurrency, formatShortDate } from '../utils/formatters';

type ReportWindow = '7d' | '30d' | 'all';

export const ReportsPage: React.FC = () => {
  const { appointments, services, staff, payments, settings } = useBookEase();
  const [windowRange, setWindowRange] = useState<ReportWindow>('all');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const filteredAppointments = useMemo(() => {
    if (windowRange === 'all') return appointments;
    const base = new Date();
    const minDate = addDaysISO(base, windowRange === '7d' ? -7 : -30);
    return appointments.filter((a) => a.date >= minDate);
  }, [appointments, windowRange]);

  const summary = useMemo(() => {
    const total = filteredAppointments.length;
    const completed = filteredAppointments.filter((a) => a.status === 'completed').length;
    const cancelled = filteredAppointments.filter((a) => a.status === 'cancelled').length;
    const active = filteredAppointments.filter((a) => a.status !== 'cancelled');
    const revenue = active.reduce((sum, a) => sum + a.price, 0);
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const cancellationRate = total > 0 ? Math.round((cancelled / total) * 100) : 0;
    const paidTotal = payments
      .filter((p) => p.status === 'Paid')
      .reduce((sum, p) => sum + p.amount, 0);

    return {
      total,
      completed,
      cancelled,
      revenue,
      paidTotal,
      completionRate,
      cancellationRate,
    };
  }, [filteredAppointments, payments]);

  // Daily Booking & Revenue Trend across last 7 days + next 2 days
  const trendBars = useMemo(() => {
    const base = new Date();
    return [-6, -5, -4, -3, -2, -1, 0, 1, 2].map((offset) => {
      const iso = addDaysISO(base, offset);
      const dayApts = filteredAppointments.filter((a) => a.date === iso);
      const rev = dayApts
        .filter((a) => a.status !== 'cancelled')
        .reduce((s, a) => s + a.price, 0);
      return {
        iso,
        label: offset === 0 ? 'Today' : formatShortDate(iso),
        count: dayApts.filter((a) => a.status !== 'cancelled').length,
        cancelled: dayApts.filter((a) => a.status === 'cancelled').length,
        revenue: rev,
      };
    });
  }, [filteredAppointments]);

  const maxRev = Math.max(50000, ...trendBars.map((b) => b.revenue));

  // Popular Services ranking
  const popularServices = useMemo(() => {
    const map = new Map<string, { count: number; revenue: number }>();
    filteredAppointments.forEach((a) => {
      if (a.status === 'cancelled') return;
      const prev = map.get(a.serviceId) || { count: 0, revenue: 0 };
      map.set(a.serviceId, { count: prev.count + 1, revenue: prev.revenue + a.price });
    });

    return services
      .map((srv) => {
        const stats = map.get(srv.id) || { count: 0, revenue: 0 };
        return { service: srv, ...stats };
      })
      .sort((a, b) => b.count - a.count || b.revenue - a.revenue)
      .slice(0, 6);
  }, [filteredAppointments, services]);

  const maxServiceCount = Math.max(1, ...popularServices.map((s) => s.count));

  // Staff Performance
  const staffPerformance = useMemo(() => {
    return staff
      .map((member) => {
        const memberApts = filteredAppointments.filter((a) => a.staffId === member.id);
        const nonCancelled = memberApts.filter((a) => a.status !== 'cancelled');
        const completed = memberApts.filter((a) => a.status === 'completed').length;
        const revenue = nonCancelled.reduce((s, a) => s + a.price, 0);
        const rate =
          memberApts.length > 0 ? Math.round((completed / memberApts.length) * 100) : 0;
        return {
          member,
          totalBookings: nonCancelled.length,
          completed,
          revenue,
          rate,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }, [filteredAppointments, staff]);

  return (
    <div className="space-y-6">
      {/* Header + Timeframe Filter */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Reports &amp; Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Performance metrics, service demand, and revenue velocity
          </p>
        </div>
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
          {(
            [
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' },
              { id: 'all', label: 'All Session Data' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setWindowRange(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                windowRange === tab.id
                  ? 'bg-white text-[#4C1D95] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Top Rates & Revenue Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Projected Revenue</span>
            <TrendingUp className="h-4 w-4 text-[#6D28D9]" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-2">
            {formatCurrency(summary.revenue, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            Collected: {formatCurrency(summary.paidTotal, settings.currencySymbol)}
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Bookings</span>
            <BarChart3 className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-2">
            {summary.total}
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {summary.completed} completed sessions
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Completion Rate</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-2">
            {summary.completionRate}%
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              style={{ width: `${summary.completionRate}%` }}
              className="h-full bg-emerald-500 rounded-full"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Cancellation Rate</span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-700 mt-2">
            {summary.cancellationRate}%
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              style={{ width: `${summary.cancellationRate}%` }}
              className="h-full bg-rose-400 rounded-full"
            />
          </div>
        </div>
      </section>

      {/* Charts Row: Revenue & Booking Trends + Popular Services */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Revenue & Booking Trends */}
        <section className="lg:col-span-3 bg-white border border-slate-200/80 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Revenue &amp; Booking Trends
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily revenue volume across recent &amp; upcoming dates
              </p>
            </div>
          </div>

          <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 pt-8 pb-2 border-b border-slate-100">
            {trendBars.map((bar, idx) => {
              const pct = (bar.revenue / maxRev) * 100;
              const isToday = bar.iso === TODAY_ISO;
              const isHovered = hoveredIdx === idx;
              return (
                <div
                  key={bar.iso}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex-1 h-full flex flex-col items-center justify-end relative"
                >
                  {isHovered && (
                    <div className="absolute -top-2 z-10 bg-[#0F172A] text-white text-[11px] rounded-lg px-2.5 py-1.5 shadow-md whitespace-nowrap pointer-events-none">
                      <p className="font-semibold">{bar.label}</p>
                      <p className="tabular-nums text-slate-200">
                        {formatCurrency(bar.revenue, settings.currencySymbol)} · {bar.count} bookings
                      </p>
                    </div>
                  )}

                  <div
                    style={{ height: `${bar.revenue > 0 ? Math.max(10, pct) : 4}%` }}
                    className={`w-full max-w-[38px] rounded-t-xl transition-colors ${
                      isToday
                        ? 'bg-gradient-to-t from-[#6D28D9] to-[#8B5CF6]'
                        : bar.revenue > 0
                        ? 'bg-[#C4B5FD] hover:bg-[#7C3AED]'
                        : 'bg-slate-100'
                    }`}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-2 pt-2.5">
            {trendBars.map((bar) => (
              <div
                key={bar.iso}
                className={`flex-1 text-center text-[11px] tabular-nums truncate ${
                  bar.iso === TODAY_ISO ? 'font-semibold text-[#6D28D9]' : 'text-slate-500'
                }`}
              >
                {bar.label}
              </div>
            ))}
          </div>
        </section>

        {/* Most Popular Services */}
        <section className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-[#0F172A]">Most Popular Services</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            Ranked by active bookings &amp; total value
          </p>

          <div className="space-y-4">
            {popularServices.map(({ service, count, revenue }) => {
              const pct = Math.round((count / maxServiceCount) * 100);
              return (
                <div key={service.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#0F172A] truncate">
                      {service.name}
                    </span>
                    <span className="font-mono text-slate-600 tabular-nums shrink-0">
                      {count} · {formatCurrency(revenue, settings.currencySymbol)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div
                      style={{ width: `${Math.max(8, pct)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#60A5FA]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Staff Performance Leaderboard */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-[#0F172A]">Staff Performance</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Specialist booking volume, completion consistency, and revenue contribution
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-[#FAF9FF] text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-6">Specialist</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-right">Bookings</th>
                <th className="py-3 px-4 text-right">Completed</th>
                <th className="py-3 px-4 text-right">Completion Rate</th>
                <th className="py-3 px-6 text-right">Revenue Generated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {staffPerformance.map((row) => (
                <tr key={row.member.id} className="hover:bg-[#FAF9FF]">
                  <td className="py-3.5 px-6">
                    <div className="flex items-center gap-3">
                      <StaffAvatar src={row.member.avatar} name={row.member.name} size="sm" />
                      <span className="font-semibold text-[#0F172A]">{row.member.name}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500">{row.member.role}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-[#0F172A]">
                    {row.totalBookings}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-emerald-700">
                    {row.completed}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                    {row.rate}%
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono text-xs font-bold tabular-nums text-[#6D28D9]">
                    {formatCurrency(row.revenue, settings.currencySymbol)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
