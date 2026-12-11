import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Calendar, Clock, User, X } from 'lucide-react';
import { useBookEase } from '../context/BookEaseContext';
import { AppointmentStatus, PaymentMethod } from '../types';
import { formatCurrency, formatTimeDisplay } from '../utils/formatters';
import { getAvailableTimeSlots } from '../utils/scheduling';

export const AppointmentModal: React.FC = () => {
  const {
    appointmentModalState,
    closeAppointmentModal,
    appointments,
    customers,
    services,
    staff,
    settings,
    createAppointment,
    updateAppointment,
    pushToast,
  } = useBookEase();

  const { open, mode, appointment, prefill } = appointmentModalState;

  const [customerId, setCustomerId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [duration, setDuration] = useState(60);
  const [price, setPrice] = useState(0);
  const [status, setStatus] = useState<AppointmentStatus>('confirmed');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Card');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return;
    setFormError('');

    if (mode === 'edit' && appointment) {
      setCustomerId(appointment.customerId);
      setServiceId(appointment.serviceId);
      setStaffId(appointment.staffId);
      setDate(appointment.date);
      setStartTime(appointment.startTime);
      setDuration(appointment.duration);
      setPrice(appointment.price);
      setStatus(appointment.status);
      setNotes(appointment.notes);
    } else {
      const initialService =
        services.find((s) => s.id === prefill?.serviceId) ||
        services.find((s) => s.available) ||
        services[0];
      const matchingStaff =
        staff.find((st) => st.id === prefill?.staffId) ||
        staff.find((st) => initialService?.assignedStaffIds.includes(st.id)) ||
        staff[0];

      setCustomerId(prefill?.customerId || customers[0]?.id || '');
      setServiceId(initialService?.id || '');
      setStaffId(matchingStaff?.id || '');
      setDate(prefill?.date || new Date().toISOString().slice(0, 10));
      setStartTime(prefill?.startTime || '10:00');
      setDuration(initialService?.duration || settings.defaultDuration);
      setPrice(initialService?.price || 0);
      setStatus(settings.autoConfirmBookings ? 'confirmed' : 'pending');
      setPaymentMethod('Card');
      setNotes('');
    }
  }, [open, mode, appointment, prefill, customers, services, staff, settings]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId),
    [services, serviceId]
  );

  const selectedStaff = useMemo(
    () => staff.find((s) => s.id === staffId),
    [staff, staffId]
  );

  const eligibleStaff = useMemo(() => {
    if (!selectedService) return staff;
    const assigned = staff.filter((s) => selectedService.assignedStaffIds.includes(s.id));
    return assigned.length > 0 ? assigned : staff;
  }, [selectedService, staff]);

  const timeSlots = useMemo(() => {
    if (!date) return [];
    return getAvailableTimeSlots(
      appointments,
      selectedStaff,
      date,
      duration,
      settings.slotInterval,
      mode === 'edit' ? appointment?.id : undefined
    );
  }, [appointments, selectedStaff, date, duration, settings.slotInterval, mode, appointment]);

  if (!open) return null;

  const handleServiceChange = (newServiceId: string) => {
    setServiceId(newServiceId);
    const srv = services.find((s) => s.id === newServiceId);
    if (srv) {
      setDuration(srv.duration);
      setPrice(srv.price);
      if (srv.assignedStaffIds.length > 0 && !srv.assignedStaffIds.includes(staffId)) {
        setStaffId(srv.assignedStaffIds[0]);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!customerId || !serviceId || !staffId || !date || !startTime) {
      setFormError('Please complete all required booking fields.');
      return;
    }

    if (mode === 'edit' && appointment) {
      const res = updateAppointment(appointment.id, {
        customerId,
        serviceId,
        staffId,
        date,
        startTime,
        duration,
        price,
        status,
        notes,
      });
      if (!res.ok) {
        setFormError(res.error || 'Unable to update appointment.');
        return;
      }
      pushToast({
        type: 'success',
        title: 'Appointment updated',
        description: `${appointment.referenceCode} rescheduled for ${date} at ${formatTimeDisplay(startTime)}`,
      });
      closeAppointmentModal();
    } else {
      const res = createAppointment(
        {
          customerId,
          serviceId,
          staffId,
          date,
          startTime,
          duration,
          price,
          status,
          notes,
        },
        paymentMethod
      );
      if (!res.ok) {
        setFormError(res.error || 'Could not create appointment due to a scheduling conflict.');
        return;
      }
      pushToast({
        type: 'success',
        title: 'Booking confirmed',
        description: `${res.appointment?.referenceCode} scheduled on ${date} at ${formatTimeDisplay(startTime)}`,
      });
      closeAppointmentModal();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apt-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-[#F9F8FF]">
          <div>
            <h2 id="apt-modal-title" className="text-lg font-semibold text-[#0F172A]">
              {mode === 'edit' ? `Edit Appointment · ${appointment?.referenceCode}` : 'Quick Appointment'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'edit'
                ? 'Modify specialist, time slot, status, or session notes.'
                : 'Schedule a booking with automatic staff conflict verification.'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAppointmentModal}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {formError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Customer *
              </label>
              <div className="relative">
                <User className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#6D28D9]"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Service *
              </label>
              <select
                value={serviceId}
                onChange={(e) => handleServiceChange(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#6D28D9]"
              >
                {services
                  .filter((s) => s.available || s.id === serviceId)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.duration}m · {formatCurrency(s.price, settings.currencySymbol)})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Assigned Specialist *
              </label>
              <select
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#6D28D9]"
              >
                {eligibleStaff.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} — {st.role}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Date *
              </label>
              <div className="relative">
                <Calendar className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#6D28D9] tabular-nums"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#6D28D9]" />
                Select Time Slot *
              </label>
              <span className="text-xs text-slate-500">
                {selectedStaff ? `${selectedStaff.workingHoursStart}–${selectedStaff.workingHoursEnd}` : ''}
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-40 overflow-y-auto p-1">
              {timeSlots.map((slot) => {
                const isSelected = startTime === slot.time;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    title={slot.reason || `Book ${slot.time}`}
                    onClick={() => setStartTime(slot.time)}
                    className={`px-2 py-2 rounded-lg text-xs font-mono tabular-nums transition-colors border ${
                      isSelected
                        ? 'bg-[#6D28D9] text-white border-[#6D28D9] font-medium'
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Duration (min)
              </label>
              <input
                type="number"
                min={15}
                max={240}
                step={15}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value) || 30)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#6D28D9]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Price ({settings.currencySymbol})
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value) || 0)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#6D28D9]"
              />
            </div>

            {mode === 'edit' ? (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Booking Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as AppointmentStatus)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#6D28D9]"
                >
                  <option value="confirmed">Confirmed</option>
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#6D28D9]"
                >
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Session Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferences, preparation reminders, or special instructions..."
              className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#6D28D9] resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={closeAppointmentModal}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-xl transition-colors"
            >
              {mode === 'edit' ? 'Save Changes' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
