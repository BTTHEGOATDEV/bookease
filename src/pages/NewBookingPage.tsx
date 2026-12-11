import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { StaffAvatar } from '../components/StaffAvatar';
import { useBookEase } from '../context/BookEaseContext';
import { TODAY_ISO } from '../data/seedData';
import { Appointment, PaymentMethod } from '../types';
import {
  formatCurrency,
  formatReadableDate,
  formatTimeDisplay,
  getEndTime,
} from '../utils/formatters';
import { getAvailableTimeSlots } from '../utils/scheduling';

export const NewBookingPage: React.FC = () => {
  const {
    appointments,
    customers,
    services,
    staff,
    settings,
    bookingPrefill,
    clearBookingPrefill,
    createAppointment,
    addCustomer,
    navigateTo,
    pushToast,
  } = useBookEase();

  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [serviceId, setServiceId] = useState(services[0]?.id || '');
  const [staffId, setStaffId] = useState(staff[0]?.id || '');
  const [date, setDate] = useState(TODAY_ISO);
  const [startTime, setStartTime] = useState('');
  const [duration, setDuration] = useState(services[0]?.duration || 60);
  const [price, setPrice] = useState(services[0]?.price || 0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Card');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Quick-add customer inline toggle
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [newCusName, setNewCusName] = useState('');
  const [newCusEmail, setNewCusEmail] = useState('');
  const [newCusPhone, setNewCusPhone] = useState('');

  // Confirmation state
  const [confirmedBooking, setConfirmedBooking] = useState<Appointment | null>(null);

  useEffect(() => {
    if (bookingPrefill) {
      if (bookingPrefill.date) setDate(bookingPrefill.date);
      if (bookingPrefill.startTime) setStartTime(bookingPrefill.startTime);
      if (bookingPrefill.staffId) setStaffId(bookingPrefill.staffId);
      if (bookingPrefill.customerId) setCustomerId(bookingPrefill.customerId);
      if (bookingPrefill.serviceId) {
        const srv = services.find((s) => s.id === bookingPrefill.serviceId);
        if (srv) {
          setServiceId(srv.id);
          setDuration(srv.duration);
          setPrice(srv.price);
        }
      }
      clearBookingPrefill();
    }
  }, [bookingPrefill, clearBookingPrefill, services]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId),
    [services, serviceId]
  );

  const selectedStaff = useMemo(
    () => staff.find((s) => s.id === staffId),
    [staff, staffId]
  );

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === customerId),
    [customers, customerId]
  );

  const eligibleStaff = useMemo(() => {
    if (!selectedService) return staff;
    const assigned = staff.filter((s) => selectedService.assignedStaffIds.includes(s.id));
    return assigned.length > 0 ? assigned : staff;
  }, [selectedService, staff]);

  const availableSlots = useMemo(() => {
    return getAvailableTimeSlots(
      appointments,
      selectedStaff,
      date,
      duration,
      settings.slotInterval
    );
  }, [appointments, selectedStaff, date, duration, settings.slotInterval]);

  // Auto-select first open slot if current startTime becomes invalid
  useEffect(() => {
    const currentValid = availableSlots.find((s) => s.time === startTime && s.available);
    if (!currentValid) {
      const firstOpen = availableSlots.find((s) => s.available);
      setStartTime(firstOpen ? firstOpen.time : '');
    }
  }, [availableSlots, startTime]);

  const handleServiceSelect = (id: string) => {
    setServiceId(id);
    const srv = services.find((s) => s.id === id);
    if (srv) {
      setDuration(srv.duration);
      setPrice(srv.price);
      if (srv.assignedStaffIds.length > 0 && !srv.assignedStaffIds.includes(staffId)) {
        setStaffId(srv.assignedStaffIds[0]);
      }
    }
  };

  const handleQuickAddCustomer = () => {
    if (!newCusName.trim() || !newCusPhone.trim()) {
      setErrorMsg('Please provide at least a name and phone number for the new customer.');
      return;
    }
    const created = addCustomer({
      name: newCusName.trim(),
      email: newCusEmail.trim() || `${newCusName.trim().toLowerCase().replace(/\s+/g, '.')}@email.com`,
      phone: newCusPhone.trim(),
      notes: 'Added via New Booking studio.',
    });
    setCustomerId(created.id);
    setAddingCustomer(false);
    setNewCusName('');
    setNewCusEmail('');
    setNewCusPhone('');
    setErrorMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!customerId || !serviceId || !staffId || !date || !startTime) {
      setErrorMsg('Please select a customer, service, specialist, date, and available time slot.');
      return;
    }

    const res = createAppointment(
      {
        customerId,
        serviceId,
        staffId,
        date,
        startTime,
        duration,
        price,
        status: settings.autoConfirmBookings ? 'confirmed' : 'pending',
        notes,
      },
      paymentMethod
    );

    if (!res.ok || !res.appointment) {
      setErrorMsg(res.error || 'Booking conflict detected for this specialist.');
      return;
    }

    pushToast({
      type: 'success',
      title: 'Booking confirmed',
      description: `${res.appointment.referenceCode} scheduled for ${formatShortInfo(
        date,
        startTime
      )}`,
    });
    setConfirmedBooking(res.appointment);
  };

  function formatShortInfo(d: string, t: string) {
    return `${formatReadableDate(d)} at ${formatTimeDisplay(t)}`;
  }

  if (confirmedBooking) {
    const bookedCustomer = customers.find((c) => c.id === confirmedBooking.customerId);
    const bookedService = services.find((s) => s.id === confirmedBooking.serviceId);
    const bookedStaff = staff.find((s) => s.id === confirmedBooking.staffId);

    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200/80 rounded-2xl p-8 text-center shadow-xs">
        <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <p className="mt-4 text-xs font-mono font-semibold text-[#6D28D9]">
          Reference {confirmedBooking.referenceCode}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#0F172A]">
          Appointment Confirmed
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Your booking is locked into the live studio calendar with zero staff conflicts.
        </p>

        <div className="mt-6 rounded-2xl bg-[#FAF9FF] border border-slate-200/80 p-5 text-left space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Customer</span>
            <span className="font-semibold text-[#0F172A]">{bookedCustomer?.name}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Service</span>
            <span className="font-semibold text-[#0F172A]">{bookedService?.name}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Specialist</span>
            <span className="font-semibold text-[#0F172A]">{bookedStaff?.name}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Date &amp; Time</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">
              {formatReadableDate(confirmedBooking.date)} ·{' '}
              {formatTimeDisplay(confirmedBooking.startTime)} –{' '}
              {formatTimeDisplay(
                getEndTime(confirmedBooking.startTime, confirmedBooking.duration)
              )}
            </span>
          </div>
          <div className="pt-3 border-t border-slate-200/70 flex justify-between text-sm">
            <span className="text-slate-500">Total Fee</span>
            <span className="font-bold font-mono tabular-nums text-[#6D28D9]">
              {formatCurrency(confirmedBooking.price, settings.currencySymbol)}
            </span>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigateTo('calendar')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors"
          >
            <Calendar className="h-4 w-4" />
            <span>View on Calendar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmedBooking(null);
              setNotes('');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#0F172A] text-sm font-medium transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Book Another</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('appointments')}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-[#0F172A]"
          >
            Go to Appointments
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      {/* Left 2 Columns: Booking Builder */}
      <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6 space-y-6">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Create New Booking</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a client, service, specialist, and an open time slot.
          </p>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 1. Customer */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">
              1. Customer Selection
            </label>
            <button
              type="button"
              onClick={() => setAddingCustomer((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D28D9] hover:underline"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {addingCustomer ? 'Select existing customer' : 'Add new customer'}
            </button>
          </div>

          {addingCustomer ? (
            <div className="rounded-xl border border-[#DDD6FE] bg-[#FAF9FF] p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Full name *"
                  value={newCusName}
                  onChange={(e) => setNewCusName(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
                />
                <input
                  type="tel"
                  placeholder="Phone number *"
                  value={newCusPhone}
                  onChange={(e) => setNewCusPhone(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
                />
                <input
                  type="email"
                  placeholder="Email address"
                  value={newCusEmail}
                  onChange={(e) => setNewCusEmail(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddingCustomer(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleQuickAddCustomer}
                  className="px-3.5 py-1.5 rounded-lg bg-[#6D28D9] text-white text-xs font-medium"
                >
                  Save Customer
                </button>
              </div>
            </div>
          ) : (
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#6D28D9]"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.phone}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* 2. Service & Specialist */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              2. Service Selection
            </label>
            <select
              value={serviceId}
              onChange={(e) => handleServiceSelect(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#6D28D9]"
            >
              {services
                .filter((s) => s.available)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {formatCurrency(s.price, settings.currencySymbol)} ({s.duration}m)
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              3. Specialist
            </label>
            <select
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#6D28D9]"
            >
              {eligibleStaff.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.availability})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 3. Date & Time Slots */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                4. Date
              </label>
              <input
                type="date"
                value={date}
                min={settings.allowSameDayBooking ? TODAY_ISO : undefined}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#6D28D9]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Duration (min)
              </label>
              <input
                type="number"
                min={15}
                max={240}
                step={15}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value) || 30)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Price ({settings.currencySymbol})
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value) || 0)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl tabular-nums"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#6D28D9]" />
                5. Available Time Slots
              </label>
              <span className="text-xs text-slate-500">
                {availableSlots.filter((s) => s.available).length} slots open
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {availableSlots.map((slot) => {
                const isSelected = startTime === slot.time;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    title={slot.reason || `Select ${slot.time}`}
                    onClick={() => setStartTime(slot.time)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-mono tabular-nums border transition-colors ${
                      isSelected
                        ? 'bg-[#6D28D9] text-white border-[#6D28D9] font-semibold'
                        : slot.available
                        ? 'bg-white text-[#0F172A] border-slate-200 hover:border-[#7C3AED] hover:bg-[#F5F3FF]'
                        : 'bg-slate-50 text-slate-300 border-slate-100 line-through cursor-not-allowed'
                    }`}
                  >
                    {slot.time}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4. Payment Method & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Expected Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl"
            >
              <option value="Card">Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Booking Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Client preferences, prep notes..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* Right Column: Live Summary & Conflict Guard */}
      <aside className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 sticky top-24">
        <div>
          <p className="text-xs font-semibold text-[#6D28D9]">Live Summary</p>
          <h2 className="text-lg font-bold text-[#0F172A] mt-0.5">Booking Overview</h2>
        </div>

        {selectedStaff && (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#FAF9FF] border border-slate-200/70">
            <StaffAvatar src={selectedStaff.avatar} name={selectedStaff.name} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0F172A] truncate">
                {selectedStaff.name}
              </p>
              <p className="text-xs text-slate-500 truncate">{selectedStaff.role}</p>
            </div>
          </div>
        )}

        <div className="space-y-3 text-sm border-t border-b border-slate-100 py-4">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Customer</span>
            <span className="font-medium text-[#0F172A] text-right">
              {selectedCustomer?.name || '—'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Service</span>
            <span className="font-medium text-[#0F172A] text-right">
              {selectedService?.name || '—'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Date</span>
            <span className="font-medium text-[#0F172A] tabular-nums">
              {date ? formatReadableDate(date) : '—'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Time</span>
            <span className="font-medium text-[#0F172A] tabular-nums">
              {startTime
                ? `${formatTimeDisplay(startTime)} – ${formatTimeDisplay(
                    getEndTime(startTime, duration)
                  )}`
                : 'Select slot'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Duration</span>
            <span className="font-medium text-[#0F172A] tabular-nums">{duration} mins</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-600">Total Amount</span>
          <span className="text-xl font-bold font-mono tabular-nums text-[#0F172A]">
            {formatCurrency(price, settings.currencySymbol)}
          </span>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] p-3 text-xs text-[#1E3A8A]">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-[#1D4ED8]" />
          <span>
            Conflict guard active: overlapping times for {selectedStaff?.name || 'the specialist'} are automatically blocked.
          </span>
        </div>

        <button
          type="submit"
          disabled={!startTime}
          className="w-full py-3 px-4 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold transition-colors"
        >
          Confirm Appointment
        </button>
      </aside>
    </form>
  );
};
