import React, { useMemo, useState } from 'react';
import {
  Ban,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Filter,
  Mail,
  Phone,
  Plus,
  User,
  X,
} from 'lucide-react';
import { StaffAvatar } from '../components/StaffAvatar';
import { STATUS_CONFIG, StatusLabel } from '../components/StatusLabel';
import { useBookEase } from '../context/BookEaseContext';
import { formatDateISO, TODAY_ISO } from '../data/seedData';
import { Appointment, AppointmentStatus } from '../types';
import {
  formatCurrency,
  formatReadableDate,
  formatTimeDisplay,
  getEndTime,
} from '../utils/formatters';
import { isStaffWorkingAt, parseISODate, timeToMinutes } from '../utils/scheduling';

type CalendarViewMode = 'day' | 'week' | 'month';

const START_HOUR = 8;
const END_HOUR = 19;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
const DAY_ROW_HEIGHT = 68; // px per hour in Day view
const WEEK_ROW_HEIGHT = 60; // px per hour in Week view

function getWeekDays(anchorDate: Date): Date[] {
  const dt = new Date(anchorDate);
  const day = dt.getDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diffToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(dt);
    d.setDate(dt.getDate() + i);
    return d;
  });
}

function getMonthGridDays(anchorDate: Date): { date: Date; inMonth: boolean }[] {
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startDay = firstOfMonth.getDay(); // 0=Sun
  const offset = startDay === 0 ? 6 : startDay - 1; // Monday-start
  const gridStart = new Date(year, month, 1 - offset);

  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    return { date: d, inMonth: d.getMonth() === month };
  });
}

export const CalendarPage: React.FC = () => {
  const {
    appointments,
    customers,
    services,
    staff,
    payments,
    settings,
    openCreateAppointmentModal,
    openEditAppointmentModal,
    updateAppointmentStatus,
    requestConfirm,
    navigateTo,
  } = useBookEase();

  const [viewMode, setViewMode] = useState<CalendarViewMode>('day');
  const [selectedDateISO, setSelectedDateISO] = useState<string>(TODAY_ISO);
  const [miniMonthDate, setMiniMonthDate] = useState<Date>(() => parseISODate(TODAY_ISO));
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'all'>('all');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);

  const selectedDateObj = useMemo(() => parseISODate(selectedDateISO), [selectedDateISO]);

  const selectedAppointment = useMemo(
    () => appointments.find((a) => a.id === selectedAppointmentId) || null,
    [appointments, selectedAppointmentId]
  );

  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) => {
      if (staffFilter !== 'all' && a.staffId !== staffFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      return true;
    });
  }, [appointments, staffFilter, statusFilter]);

  const visibleStaff = useMemo(() => {
    if (staffFilter === 'all') return staff;
    return staff.filter((s) => s.id === staffFilter);
  }, [staff, staffFilter]);

  const weekDays = useMemo(() => getWeekDays(selectedDateObj), [selectedDateObj]);
  const monthGridDays = useMemo(() => getMonthGridDays(selectedDateObj), [selectedDateObj]);
  const miniGridDays = useMemo(() => getMonthGridDays(miniMonthDate), [miniMonthDate]);

  const appointmentDatesSet = useMemo(() => {
    const set = new Set<string>();
    appointments.forEach((a) => {
      if (a.status !== 'cancelled') set.add(a.date);
    });
    return set;
  }, [appointments]);

  const handleNavigate = (direction: -1 | 1) => {
    const d = new Date(selectedDateObj);
    if (viewMode === 'day') {
      d.setDate(d.getDate() + direction);
    } else if (viewMode === 'week') {
      d.setDate(d.getDate() + direction * 7);
    } else {
      d.setMonth(d.getMonth() + direction);
    }
    const iso = formatDateISO(d);
    setSelectedDateISO(iso);
    setMiniMonthDate(new Date(d.getFullYear(), d.getMonth(), 1));
  };

  const handleGoToday = () => {
    setSelectedDateISO(TODAY_ISO);
    setMiniMonthDate(parseISODate(TODAY_ISO));
  };

  const headerDateLabel = useMemo(() => {
    if (viewMode === 'day') {
      return selectedDateObj.toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
    if (viewMode === 'week') {
      const start = weekDays[0];
      const end = weekDays[6];
      const startStr = start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      const endStr = end.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      return `${startStr} – ${endStr}`;
    }
    return selectedDateObj.toLocaleDateString('en-GB', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewMode, selectedDateObj, weekDays]);

  const dayBookingsCount = useMemo(
    () =>
      filteredAppointments.filter(
        (a) => a.date === selectedDateISO && a.status !== 'cancelled'
      ).length,
    [filteredAppointments, selectedDateISO]
  );

  // Current time line position if selected date is today
  const nowMinutes = useMemo(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }, []);
  const showNowLine =
    nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60;

  // Helper for Week view overlapping appointment layout
  const layoutDayAppointmentsForWeek = (dayISO: string) => {
    const dayApts = filteredAppointments
      .filter((a) => a.date === dayISO)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    const placed: Array<{ apt: Appointment; col: number; totalCols: number }> = [];
    for (const apt of dayApts) {
      const s = timeToMinutes(apt.startTime);
      const e = s + apt.duration;
      const overlapping = dayApts.filter((other) => {
        const os = timeToMinutes(other.startTime);
        const oe = os + other.duration;
        return s < oe && e > os;
      });
      const col = overlapping.findIndex((o) => o.id === apt.id);
      placed.push({
        apt,
        col: Math.max(0, col),
        totalCols: Math.max(1, overlapping.length),
      });
    }
    return placed;
  };

  return (
    <div className="space-y-5">
      {/* Top Calendar Toolbar */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:px-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleGoToday}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
              selectedDateISO === TODAY_ISO
                ? 'bg-[#EDE9FE] text-[#4C1D95] border-[#DDD6FE]'
                : 'bg-white text-[#0F172A] border-slate-200 hover:bg-[#F5F3FF]'
            }`}
          >
            Today
          </button>

          <div className="flex items-center border border-slate-200 rounded-xl bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => handleNavigate(-1)}
              className="p-2 text-slate-600 hover:bg-[#F5F3FF] hover:text-[#4C1D95] transition-colors"
              aria-label="Previous period"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="w-px h-5 bg-slate-200" />
            <button
              type="button"
              onClick={() => handleNavigate(1)}
              className="p-2 text-slate-600 hover:bg-[#F5F3FF] hover:text-[#4C1D95] transition-colors"
              aria-label="Next period"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight truncate">
              {headerDateLabel}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {viewMode === 'day'
                ? `${dayBookingsCount} active ${dayBookingsCount === 1 ? 'appointment' : 'appointments'} scheduled`
                : `${filteredAppointments.filter((a) => a.status !== 'cancelled').length} active bookings in workspace`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Staff filter */}
          <div className="relative flex items-center">
            <Filter className="h-3.5 w-3.5 text-slate-400 absolute left-3 pointer-events-none" />
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              aria-label="Filter by staff"
              className="pl-8 pr-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20"
            >
              <option value="all">All Specialists ({staff.length})</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as AppointmentStatus | 'all')}
            aria-label="Filter by status"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* Segmented View Switcher */}
          <div
            className="inline-flex items-center p-1 bg-[#F1F5F9] rounded-xl border border-slate-200/60"
            role="tablist"
            aria-label="Calendar View Mode"
          >
            {(['day', 'week', 'month'] as CalendarViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === mode
                    ? 'bg-white text-[#4C1D95] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Split Workspace: Left Rail + Centerpiece Calendar */}
      <div className="flex flex-col xl:flex-row gap-5 items-start">
        {/* Left Rail */}
        <aside className="w-full xl:w-[280px] shrink-0 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-4">
          {/* Interactive Mini Month Calendar */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-[#0F172A]">
                {miniMonthDate.toLocaleDateString('en-GB', {
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setMiniMonthDate(
                      new Date(miniMonthDate.getFullYear(), miniMonthDate.getMonth() - 1, 1)
                    )
                  }
                  className="p-1 rounded-lg text-slate-500 hover:bg-[#F5F3FF] hover:text-[#6D28D9]"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMiniMonthDate(
                      new Date(miniMonthDate.getFullYear(), miniMonthDate.getMonth() + 1, 1)
                    )
                  }
                  className="p-1 rounded-lg text-slate-500 hover:bg-[#F5F3FF] hover:text-[#6D28D9]"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 text-center text-[11px] font-medium text-slate-400 mb-1.5">
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-1 text-center">
              {miniGridDays.map(({ date, inMonth }) => {
                const iso = formatDateISO(date);
                const isSelected = iso === selectedDateISO;
                const isToday = iso === TODAY_ISO;
                const hasBookings = appointmentDatesSet.has(iso);

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDateISO(iso)}
                    className={`relative h-8 w-8 mx-auto rounded-lg text-xs font-medium tabular-nums flex flex-col items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-[#6D28D9] text-white font-semibold'
                        : isToday
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                        : inMonth
                        ? 'text-slate-700 hover:bg-[#F5F3FF]'
                        : 'text-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span>{date.getDate()}</span>
                    {hasBookings && !isSelected && (
                      <span className="h-1 w-1 rounded-full bg-[#7C3AED] mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Staff Availability Quick Panel */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#0F172A]">Staff Availability</h2>
              {staffFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setStaffFilter('all')}
                  className="text-xs font-medium text-[#6D28D9] hover:underline"
                >
                  Show all
                </button>
              )}
            </div>

            <div className="space-y-2">
              {staff.map((member) => {
                const isFiltered = staffFilter === member.id;
                const memberTodayCount = appointments.filter(
                  (a) =>
                    a.staffId === member.id &&
                    a.date === selectedDateISO &&
                    a.status !== 'cancelled'
                ).length;
                const availColor =
                  member.availability === 'Available'
                    ? 'text-emerald-700'
                    : member.availability === 'Busy'
                    ? 'text-amber-700'
                    : 'text-slate-400';

                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() =>
                      setStaffFilter(isFiltered ? 'all' : member.id)
                    }
                    className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-colors border ${
                      isFiltered
                        ? 'bg-[#F5F3FF] border-[#C4B5FD]'
                        : 'bg-white border-transparent hover:bg-[#F8FAFC] hover:border-slate-200/70'
                    }`}
                  >
                    <StaffAvatar src={member.avatar} name={member.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#0F172A] truncate">
                        {member.name}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className={`font-medium ${availColor}`}>
                          {member.availability}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{memberTodayCount} booked</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100">
              <p className="text-[11px] font-medium text-slate-400 mb-2">Booking Status Key</p>
              <div className="grid grid-cols-2 gap-2">
                {(['confirmed', 'pending', 'completed', 'cancelled'] as AppointmentStatus[]).map(
                  (st) => (
                    <div key={st} className="flex items-center gap-1.5">
                      <StatusLabel status={st} compact />
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Centerpiece Calendar Viewport */}
        <div className="flex-1 min-w-0 w-full bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
          {/* DAY VIEW — Multi-Specialist Resource Columns */}
          {viewMode === 'day' && (
            <div className="overflow-x-auto">
              <div className="min-w-[760px]">
                {/* Specialist Column Header */}
                <div
                  className="grid border-b border-slate-200 bg-[#FAF9FF]"
                  style={{
                    gridTemplateColumns: `72px repeat(${visibleStaff.length}, minmax(155px, 1fr))`,
                  }}
                >
                  <div className="p-3 border-r border-slate-200/80 flex items-end justify-center text-[11px] font-medium text-slate-400">
                    WAT
                  </div>
                  {visibleStaff.map((member) => {
                    const count = filteredAppointments.filter(
                      (a) =>
                        a.staffId === member.id &&
                        a.date === selectedDateISO &&
                        a.status !== 'cancelled'
                    ).length;

                    return (
                      <div
                        key={member.id}
                        className="px-3 py-3 border-r last:border-r-0 border-slate-200/70 flex items-center gap-2.5"
                      >
                        <StaffAvatar src={member.avatar} name={member.name} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0F172A] truncate">
                            {member.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate tabular-nums">
                            {member.workingHoursStart}–{member.workingHoursEnd} · {count} appt
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Time Grid Body */}
                <div
                  className="grid relative"
                  style={{
                    gridTemplateColumns: `72px repeat(${visibleStaff.length}, minmax(155px, 1fr))`,
                    height: `${HOURS.length * DAY_ROW_HEIGHT}px`,
                  }}
                >
                  {/* Time Axis Column */}
                  <div className="border-r border-slate-200/80 bg-white select-none">
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: `${DAY_ROW_HEIGHT}px` }}
                        className="relative border-b border-slate-100 pr-2.5 text-right"
                      >
                        <span className="text-[11px] font-mono tabular-nums text-slate-400 -top-2 relative">
                          {`${String(hour).padStart(2, '0')}:00`}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Specialist Columns */}
                  {visibleStaff.map((member) => {
                    const memberApts = filteredAppointments.filter(
                      (a) => a.staffId === member.id && a.date === selectedDateISO
                    );

                    return (
                      <div
                        key={member.id}
                        className="relative border-r last:border-r-0 border-slate-200/70"
                      >
                        {/* Clickable 30-min Slot Grid */}
                        {HOURS.map((hour) => (
                          <div
                            key={hour}
                            style={{ height: `${DAY_ROW_HEIGHT}px` }}
                            className="border-b border-slate-100 flex flex-col"
                          >
                            {[0, 30].map((minOffset) => {
                              const slotTime = `${String(hour).padStart(2, '0')}:${String(
                                minOffset
                              ).padStart(2, '0')}`;
                              const workingCheck = isStaffWorkingAt(
                                member,
                                selectedDateISO,
                                slotTime,
                                30
                              );
                              return (
                                <button
                                  key={minOffset}
                                  type="button"
                                  disabled={!workingCheck.ok}
                                  onClick={() =>
                                    openCreateAppointmentModal({
                                      date: selectedDateISO,
                                      startTime: slotTime,
                                      staffId: member.id,
                                    })
                                  }
                                  title={
                                    workingCheck.ok
                                      ? `Book ${member.name} at ${slotTime}`
                                      : workingCheck.reason
                                  }
                                  className={`group flex-1 w-full text-left px-2 transition-colors ${
                                    minOffset === 0 ? 'border-b border-dashed border-slate-100' : ''
                                  } ${
                                    workingCheck.ok
                                      ? 'hover:bg-[#F5F3FF]/80 cursor-pointer'
                                      : 'bg-slate-50/75 cursor-not-allowed'
                                  }`}
                                >
                                  {workingCheck.ok && (
                                    <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 text-[11px] font-medium text-[#6D28D9]">
                                      <Plus className="h-3 w-3" />
                                      {slotTime}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ))}

                        {/* Positioned Appointment Cards */}
                        {memberApts.map((apt) => {
                          const startMin = timeToMinutes(apt.startTime);
                          const topPx =
                            ((startMin - START_HOUR * 60) / 60) * DAY_ROW_HEIGHT;
                          const heightPx = Math.max(
                            38,
                            (apt.duration / 60) * DAY_ROW_HEIGHT - 4
                          );
                          const cfg = STATUS_CONFIG[apt.status];
                          const customer = customers.find((c) => c.id === apt.customerId);
                          const service = services.find((s) => s.id === apt.serviceId);

                          return (
                            <button
                              key={apt.id}
                              type="button"
                              onClick={() => setSelectedAppointmentId(apt.id)}
                              style={{
                                top: `${topPx + 2}px`,
                                height: `${heightPx}px`,
                              }}
                              className={`absolute left-1.5 right-1.5 rounded-xl border ${cfg.cardBg} ${cfg.cardBorder} px-2.5 py-1.5 text-left shadow-xs hover:shadow-md transition-shadow overflow-hidden flex flex-col justify-between z-10`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[11px] font-mono tabular-nums font-medium text-slate-600">
                                    {apt.startTime}–{getEndTime(apt.startTime, apt.duration)}
                                  </span>
                                  <StatusLabel status={apt.status} compact />
                                </div>
                                <p className="text-xs font-semibold text-[#0F172A] truncate mt-0.5">
                                  {customer?.name || 'Client'}
                                </p>
                                {heightPx >= 54 && (
                                  <p className="text-[11px] text-slate-600 truncate">
                                    {service?.name}
                                  </p>
                                )}
                              </div>
                              {heightPx >= 72 && (
                                <p className="text-[11px] font-mono tabular-nums text-slate-500">
                                  {formatCurrency(apt.price, settings.currencySymbol)}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}

                  {/* Current Time Line */}
                  {selectedDateISO === TODAY_ISO && showNowLine && (
                    <div
                      className="absolute left-[72px] right-0 border-t-2 border-[#6D28D9] pointer-events-none z-20"
                      style={{
                        top: `${((nowMinutes - START_HOUR * 60) / 60) * DAY_ROW_HEIGHT}px`,
                      }}
                    >
                      <span className="absolute -left-2 -top-1.5 h-2.5 w-2.5 rounded-full bg-[#6D28D9]" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* WEEK VIEW — 7-Day Time Grid */}
          {viewMode === 'week' && (
            <div className="overflow-x-auto">
              <div className="min-w-[820px]">
                {/* Week Days Header */}
                <div
                  className="grid border-b border-slate-200 bg-[#FAF9FF]"
                  style={{ gridTemplateColumns: '68px repeat(7, minmax(110px, 1fr))' }}
                >
                  <div className="p-3 border-r border-slate-200/80 text-[11px] font-medium text-slate-400 flex items-end justify-center">
                    Time
                  </div>
                  {weekDays.map((day) => {
                    const iso = formatDateISO(day);
                    const isToday = iso === TODAY_ISO;
                    const isSelected = iso === selectedDateISO;
                    const count = filteredAppointments.filter(
                      (a) => a.date === iso && a.status !== 'cancelled'
                    ).length;

                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => {
                          setSelectedDateISO(iso);
                          setViewMode('day');
                        }}
                        className={`px-2 py-3 border-r last:border-r-0 border-slate-200/70 text-center transition-colors hover:bg-[#F5F3FF] ${
                          isToday ? 'bg-[#EFF6FF]' : isSelected ? 'bg-[#F5F3FF]/60' : ''
                        }`}
                      >
                        <p className="text-[11px] font-medium text-slate-500">
                          {day.toLocaleDateString('en-GB', { weekday: 'short' })}
                        </p>
                        <p
                          className={`text-sm font-bold tabular-nums mt-0.5 ${
                            isToday ? 'text-[#1D4ED8]' : 'text-[#0F172A]'
                          }`}
                        >
                          {day.getDate()}
                        </p>
                        <p className="text-[10px] text-slate-400 tabular-nums mt-0.5">
                          {count} booked
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Week Time Grid */}
                <div
                  className="grid relative"
                  style={{
                    gridTemplateColumns: '68px repeat(7, minmax(110px, 1fr))',
                    height: `${HOURS.length * WEEK_ROW_HEIGHT}px`,
                  }}
                >
                  <div className="border-r border-slate-200/80 bg-white select-none">
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: `${WEEK_ROW_HEIGHT}px` }}
                        className="border-b border-slate-100 pr-2 text-right"
                      >
                        <span className="text-[11px] font-mono tabular-nums text-slate-400 -top-2 relative">
                          {`${String(hour).padStart(2, '0')}:00`}
                        </span>
                      </div>
                    ))}
                  </div>

                  {weekDays.map((day) => {
                    const iso = formatDateISO(day);
                    const isToday = iso === TODAY_ISO;
                    const placed = layoutDayAppointmentsForWeek(iso);

                    return (
                      <div
                        key={iso}
                        className={`relative border-r last:border-r-0 border-slate-200/70 ${
                          isToday ? 'bg-[#F8FBFF]' : ''
                        }`}
                      >
                        {HOURS.map((hour) => {
                          const slotTime = `${String(hour).padStart(2, '0')}:00`;
                          return (
                            <button
                              key={hour}
                              type="button"
                              onClick={() =>
                                openCreateAppointmentModal({
                                  date: iso,
                                  startTime: slotTime,
                                  staffId: staffFilter !== 'all' ? staffFilter : undefined,
                                })
                              }
                              style={{ height: `${WEEK_ROW_HEIGHT}px` }}
                              className="group w-full block border-b border-slate-100 hover:bg-[#F5F3FF]/80 transition-colors text-left px-1.5"
                              title={`Book on ${iso} at ${slotTime}`}
                            >
                              <span className="opacity-0 group-hover:opacity-100 text-[10px] font-medium text-[#6D28D9]">
                                + {slotTime}
                              </span>
                            </button>
                          );
                        })}

                        {placed.map(({ apt, col, totalCols }) => {
                          const startMin = timeToMinutes(apt.startTime);
                          const topPx =
                            ((startMin - START_HOUR * 60) / 60) * WEEK_ROW_HEIGHT;
                          const heightPx = Math.max(
                            34,
                            (apt.duration / 60) * WEEK_ROW_HEIGHT - 3
                          );
                          const cfg = STATUS_CONFIG[apt.status];
                          const customer = customers.find((c) => c.id === apt.customerId);
                          const service = services.find((s) => s.id === apt.serviceId);
                          const widthPct = 100 / totalCols;
                          const leftPct = col * widthPct;

                          return (
                            <button
                              key={apt.id}
                              type="button"
                              onClick={() => setSelectedAppointmentId(apt.id)}
                              style={{
                                top: `${topPx + 2}px`,
                                height: `${heightPx}px`,
                                left: `calc(${leftPct}% + 2px)`,
                                width: `calc(${widthPct}% - 4px)`,
                              }}
                              className={`absolute rounded-lg border ${cfg.cardBg} ${cfg.cardBorder} px-1.5 py-1 text-left overflow-hidden shadow-xs hover:shadow-md transition-shadow z-10`}
                            >
                              <p className="text-[10px] font-mono tabular-nums text-slate-600 truncate">
                                {apt.startTime}
                              </p>
                              <p className="text-[11px] font-semibold text-[#0F172A] truncate">
                                {customer?.name}
                              </p>
                              {heightPx >= 46 && (
                                <p className="text-[10px] text-slate-500 truncate">
                                  {service?.name}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MONTH VIEW */}
          {viewMode === 'month' && (
            <div>
              <div className="grid grid-cols-7 border-b border-slate-200 bg-[#FAF9FF] text-center">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d} className="py-2.5 text-xs font-semibold text-slate-600">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 auto-rows-[minmax(120px,1fr)]">
                {monthGridDays.map(({ date, inMonth }, idx) => {
                  const iso = formatDateISO(date);
                  const isToday = iso === TODAY_ISO;
                  const isSelected = iso === selectedDateISO;
                  const dayApts = filteredAppointments
                    .filter((a) => a.date === iso)
                    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

                  const visibleApts = dayApts.slice(0, 3);
                  const extraCount = dayApts.length - visibleApts.length;

                  return (
                    <div
                      key={`${iso}-${idx}`}
                      className={`group border-b border-r border-slate-200/70 p-2 flex flex-col gap-1 transition-colors ${
                        !inMonth
                          ? 'bg-slate-50/60 text-slate-400'
                          : isToday
                          ? 'bg-[#EFF6FF]/60'
                          : isSelected
                          ? 'bg-[#F5F3FF]/50'
                          : 'bg-white hover:bg-[#FAF9FF]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDateISO(iso);
                            setViewMode('day');
                          }}
                          className={`h-6 w-6 rounded-lg text-xs font-semibold tabular-nums flex items-center justify-center transition-colors ${
                            isToday
                              ? 'bg-[#6D28D9] text-white'
                              : isSelected
                              ? 'bg-[#EDE9FE] text-[#4C1D95]'
                              : inMonth
                              ? 'text-[#0F172A] hover:bg-slate-100'
                              : 'text-slate-400'
                          }`}
                        >
                          {date.getDate()}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openCreateAppointmentModal({
                              date: iso,
                              staffId: staffFilter !== 'all' ? staffFilter : undefined,
                            })
                          }
                          className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#6D28D9] hover:bg-[#EDE9FE] transition-opacity"
                          title={`Add booking on ${iso}`}
                          aria-label={`Add booking on ${iso}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="space-y-1 mt-0.5">
                        {visibleApts.map((apt) => {
                          const cfg = STATUS_CONFIG[apt.status];
                          const customer = customers.find((c) => c.id === apt.customerId);
                          return (
                            <button
                              key={apt.id}
                              type="button"
                              onClick={() => setSelectedAppointmentId(apt.id)}
                              className={`w-full text-left px-1.5 py-1 rounded-md border text-[11px] truncate transition-shadow hover:shadow-xs ${cfg.cardBg} ${cfg.cardBorder}`}
                            >
                              <span className="font-mono tabular-nums text-slate-600 mr-1">
                                {apt.startTime}
                              </span>
                              <span className="font-medium text-[#0F172A]">
                                {customer?.name}
                              </span>
                            </button>
                          );
                        })}
                        {extraCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDateISO(iso);
                              setViewMode('day');
                            }}
                            className="w-full text-left px-1.5 py-0.5 text-[11px] font-medium text-[#6D28D9] hover:underline"
                          >
                            +{extraCount} more
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Appointment Detail Slide-Over Drawer */}
      {selectedAppointment && (
        <AppointmentDetailDrawer
          appointment={selectedAppointment}
          customer={customers.find((c) => c.id === selectedAppointment.customerId)}
          service={services.find((s) => s.id === selectedAppointment.serviceId)}
          staffMember={staff.find((s) => s.id === selectedAppointment.staffId)}
          payment={payments.find((p) => p.appointmentId === selectedAppointment.id)}
          currencySymbol={settings.currencySymbol}
          onClose={() => setSelectedAppointmentId(null)}
          onEdit={() => {
            openEditAppointmentModal(selectedAppointment);
            setSelectedAppointmentId(null);
          }}
          onComplete={() => {
            updateAppointmentStatus(selectedAppointment.id, 'completed');
          }}
          onConfirm={() => {
            updateAppointmentStatus(selectedAppointment.id, 'confirmed');
          }}
          onCancel={() => {
            requestConfirm({
              title: 'Cancel Appointment?',
              description: `Cancel booking ${selectedAppointment.referenceCode} scheduled for ${formatReadableDate(
                selectedAppointment.date
              )} at ${formatTimeDisplay(selectedAppointment.startTime)}?`,
              confirmLabel: 'Cancel Booking',
              tone: 'danger',
              onConfirm: () => {
                updateAppointmentStatus(selectedAppointment.id, 'cancelled');
              },
            });
          }}
          onViewCustomer={() => {
            setSelectedAppointmentId(null);
            navigateTo('customers');
          }}
        />
      )}
    </div>
  );
};

interface DrawerProps {
  appointment: Appointment;
  customer?: ReturnType<typeof useBookEase>['customers'][number];
  service?: ReturnType<typeof useBookEase>['services'][number];
  staffMember?: ReturnType<typeof useBookEase>['staff'][number];
  payment?: ReturnType<typeof useBookEase>['payments'][number];
  currencySymbol: string;
  onClose: () => void;
  onEdit: () => void;
  onComplete: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  onViewCustomer: () => void;
}

const AppointmentDetailDrawer: React.FC<DrawerProps> = ({
  appointment,
  customer,
  service,
  staffMember,
  payment,
  currencySymbol,
  onClose,
  onEdit,
  onComplete,
  onConfirm,
  onCancel,
  onViewCustomer,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0F172A]/35 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <aside
        className="relative z-50 w-full max-w-md bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label="Appointment Details"
      >
        <div className="px-6 py-4 border-b border-slate-100 bg-[#FAF9FF] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-mono font-semibold text-[#6D28D9]">
                {appointment.referenceCode}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <StatusLabel status={appointment.status} />
            </div>
            <h2 className="text-base font-bold text-[#0F172A] mt-1">
              {service?.name || 'Appointment'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
            aria-label="Close drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Date, Time & Price */}
          <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5 text-[#6D28D9]" />
                Date
              </p>
              <p className="text-sm font-semibold text-[#0F172A] mt-1">
                {formatReadableDate(appointment.date)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#6D28D9]" />
                Time & Duration
              </p>
              <p className="text-sm font-semibold text-[#0F172A] mt-1 tabular-nums">
                {formatTimeDisplay(appointment.startTime)} · {appointment.duration}m
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">Session Fee</p>
              <p className="text-sm font-bold font-mono tabular-nums text-[#0F172A] mt-1">
                {formatCurrency(appointment.price, currencySymbol)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">Payment</p>
              <p className="text-sm font-medium text-slate-700 mt-1">
                {payment ? `${payment.status} · ${payment.method}` : 'Pending'}
              </p>
            </div>
          </div>

          {/* Customer */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-slate-500">Customer</p>
              <button
                type="button"
                onClick={onViewCustomer}
                className="text-xs font-medium text-[#6D28D9] hover:underline"
              >
                View profile
              </button>
            </div>
            <div className="rounded-xl border border-slate-200/80 p-4 space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-semibold text-xs flex items-center justify-center">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {customer?.name || 'Unknown Customer'}
                  </p>
                  <p className="text-xs text-slate-500">{service?.category}</p>
                </div>
              </div>
              {customer && (
                <div className="pt-2 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {customer.email}
                  </p>
                  <p className="flex items-center gap-2 tabular-nums">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {customer.phone}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Assigned Staff */}
          {staffMember && (
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-2">Assigned Specialist</p>
              <div className="rounded-xl border border-slate-200/80 p-3.5 flex items-center gap-3">
                <StaffAvatar src={staffMember.avatar} name={staffMember.name} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] truncate">
                    {staffMember.name}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{staffMember.role}</p>
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-1.5">Booking Notes</p>
            <div className="rounded-xl border border-slate-200/80 p-3.5 text-sm text-slate-600 bg-white">
              {appointment.notes || 'No special notes added for this appointment.'}
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="p-5 border-t border-slate-100 bg-[#FAF9FF] space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            {appointment.status === 'pending' && (
              <button
                type="button"
                onClick={onConfirm}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold transition-colors"
              >
                <CheckCircle2 className="h-4 w-4" />
                Confirm
              </button>
            )}
            {(appointment.status === 'confirmed' || appointment.status === 'pending') && (
              <button
                type="button"
                onClick={onComplete}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark Completed
              </button>
            )}
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#0F172A] text-xs font-semibold transition-colors"
            >
              <Edit3 className="h-4 w-4" />
              Edit / Reschedule
            </button>
            {appointment.status !== 'cancelled' && appointment.status !== 'completed' && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-semibold transition-colors"
              >
                <Ban className="h-4 w-4" />
                Cancel Booking
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
