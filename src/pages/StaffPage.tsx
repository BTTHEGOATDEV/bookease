import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Edit3,
  Mail,
  Phone,
  Plus,
  X,
} from 'lucide-react';
import { StaffAvatar } from '../components/StaffAvatar';
import { StatusLabel } from '../components/StatusLabel';
import { useBookEase } from '../context/BookEaseContext';
import { TODAY_ISO } from '../data/seedData';
import { StaffAvailabilityStatus, StaffMember } from '../types';
import {
  formatReadableDate,
  formatTimeDisplay,
} from '../utils/formatters';

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const StaffPage: React.FC = () => {
  const {
    staff,
    services,
    appointments,
    customers,
    updateStaffAvailability,
    updateStaffMember,
    addStaffMember,
    navigateTo,
  } = useBookEase();

  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [workStart, setWorkStart] = useState('09:00');
  const [workEnd, setWorkEnd] = useState('18:00');
  const [availability, setAvailability] = useState<StaffAvailabilityStatus>('Available');
  const [workingDays, setWorkingDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [assignedServiceIds, setAssignedServiceIds] = useState<string[]>([]);
  const [formError, setFormError] = useState('');

  const selectedStaff = useMemo(
    () => staff.find((s) => s.id === selectedStaffId) || null,
    [staff, selectedStaffId]
  );

  const selectedStaffSchedule = useMemo(() => {
    if (!selectedStaff) return [];
    return appointments
      .filter((a) => a.staffId === selectedStaff.id && a.date >= TODAY_ISO)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.startTime.localeCompare(b.startTime);
      });
  }, [appointments, selectedStaff]);

  const openAddModal = () => {
    setEditingStaff(null);
    setName('');
    setRole('');
    setEmail('');
    setPhone('');
    setBio('');
    setWorkStart('09:00');
    setWorkEnd('18:00');
    setAvailability('Available');
    setWorkingDays([1, 2, 3, 4, 5]);
    setAssignedServiceIds(services[0] ? [services[0].id] : []);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (member: StaffMember) => {
    setEditingStaff(member);
    setName(member.name);
    setRole(member.role);
    setEmail(member.email);
    setPhone(member.phone);
    setBio(member.bio);
    setWorkStart(member.workingHoursStart);
    setWorkEnd(member.workingHoursEnd);
    setAvailability(member.availability);
    setWorkingDays(member.workingDays);
    setAssignedServiceIds(member.assignedServiceIds);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !role.trim() || !email.trim()) {
      setFormError('Name, job role, and email are required.');
      return;
    }

    if (editingStaff) {
      updateStaffMember(editingStaff.id, {
        name: name.trim(),
        role: role.trim(),
        email: email.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
        workingHoursStart: workStart,
        workingHoursEnd: workEnd,
        availability,
        workingDays,
        assignedServiceIds,
      });
    } else {
      addStaffMember({
        name: name.trim(),
        role: role.trim(),
        email: email.trim(),
        phone: phone.trim() || '+234 800 000 0000',
        avatar: '',
        bio: bio.trim() || 'Dedicated BookEase specialist.',
        workingHoursStart: workStart,
        workingHoursEnd: workEnd,
        workingDays,
        availability,
        assignedServiceIds,
        accentColor: 'lavender',
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Staff &amp; Specialists</h1>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {staff.length} specialists ·{' '}
            {staff.filter((s) => s.availability === 'Available').length} currently available
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Add Staff Member</span>
        </button>
      </section>

      {/* Staff Roster Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {staff.map((member) => {
          const memberServices = services.filter((s) =>
            member.assignedServiceIds.includes(s.id)
          );
          const todayBooked = appointments.filter(
            (a) =>
              a.staffId === member.id &&
              a.date === TODAY_ISO &&
              a.status !== 'cancelled'
          ).length;

          return (
            <article
              key={member.id}
              className="bg-white border border-slate-200/80 hover:border-[#C4B5FD] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="flex items-center gap-3.5 min-w-0 cursor-pointer"
                    onClick={() => setSelectedStaffId(member.id)}
                  >
                    <StaffAvatar src={member.avatar} name={member.name} size="lg" />
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-[#0F172A] truncate">
                        {member.name}
                      </h2>
                      <p className="text-xs font-medium text-[#6D28D9] truncate">
                        {member.role}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditModal(member)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-[#F5F3FF] hover:text-[#6D28D9]"
                    aria-label={`Edit ${member.name}`}
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {member.bio}
                </p>

                <div className="grid grid-cols-2 gap-3 text-xs bg-[#FAF9FF] border border-slate-200/60 rounded-xl p-3">
                  <div>
                    <p className="text-slate-400">Working Hours</p>
                    <p className="font-mono font-medium text-[#0F172A] tabular-nums mt-0.5">
                      {member.workingHoursStart} – {member.workingHoursEnd}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Today&apos;s Load</p>
                    <p className="font-semibold text-[#0F172A] tabular-nums mt-0.5">
                      {todayBooked} appointments
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium text-slate-400 mb-1">
                    Assigned Services
                  </p>
                  <p className="text-xs text-slate-700 truncate">
                    {memberServices.map((s) => s.name).join(' · ') || 'No services assigned'}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <select
                  value={member.availability}
                  onChange={(e) =>
                    updateStaffAvailability(
                      member.id,
                      e.target.value as StaffAvailabilityStatus
                    )
                  }
                  aria-label={`Availability for ${member.name}`}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border focus:outline-none ${
                    member.availability === 'Available'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : member.availability === 'Busy'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  <option value="Available">Available</option>
                  <option value="Busy">Busy</option>
                  <option value="On Leave">On Leave</option>
                </select>

                <button
                  type="button"
                  onClick={() => setSelectedStaffId(member.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#6D28D9] hover:bg-[#F5F3FF] transition-colors"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>View Schedule</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Staff Schedule Slide-Over */}
      {selectedStaff && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            className="fixed inset-0 bg-[#0F172A]/35 backdrop-blur-[1px]"
            onClick={() => setSelectedStaffId(null)}
          />
          <aside className="relative z-50 w-full max-w-lg bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 bg-[#FAF9FF] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <StaffAvatar src={selectedStaff.avatar} name={selectedStaff.name} size="md" />
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">
                    {selectedStaff.name}
                  </h2>
                  <p className="text-xs text-[#6D28D9] font-medium">{selectedStaff.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStaffId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="rounded-xl border border-slate-200/80 p-4 space-y-2 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {selectedStaff.email}
                </p>
                <p className="flex items-center gap-2 tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {selectedStaff.phone}
                </p>
                <p className="flex items-center gap-2 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {selectedStaff.workingHoursStart} – {selectedStaff.workingHoursEnd} (
                  {selectedStaff.workingDays.map((d) => WEEKDAY_NAMES[d]).join(', ')})
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Upcoming Appointment Schedule
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const sid = selectedStaff.id;
                      setSelectedStaffId(null);
                      navigateTo('new-booking', { staffId: sid });
                    }}
                    className="text-xs font-semibold text-[#6D28D9] hover:underline"
                  >
                    + Book slot
                  </button>
                </div>

                {selectedStaffSchedule.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-xl">
                    No upcoming bookings assigned.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedStaffSchedule.map((apt) => {
                      const cus = customers.find((c) => c.id === apt.customerId);
                      const srv = services.find((s) => s.id === apt.serviceId);
                      return (
                        <div
                          key={apt.id}
                          className="rounded-xl border border-slate-200/80 p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0F172A] truncate">
                              {cus?.name}
                            </p>
                            <p className="text-xs text-slate-500 truncate">{srv?.name}</p>
                            <p className="text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
                              {formatReadableDate(apt.date)} · {formatTimeDisplay(apt.startTime)} (
                              {apt.duration}m)
                            </p>
                          </div>
                          <StatusLabel status={apt.status} compact />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Add / Edit Staff Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-[#FAF9FF] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">
                {editingStaff ? 'Edit Specialist Profile' : 'Add Staff Member'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {formError && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Job Role *
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Shift Start
                  </label>
                  <input
                    type="time"
                    value={workStart}
                    onChange={(e) => setWorkStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Shift End
                  </label>
                  <input
                    type="time"
                    value={workEnd}
                    onChange={(e) => setWorkEnd(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Status
                  </label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value as StaffAvailabilityStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  >
                    <option value="Available">Available</option>
                    <option value="Busy">Busy</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Working Days
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_NAMES.map((dayName, idx) => {
                    const active = workingDays.includes(idx);
                    return (
                      <button
                        key={dayName}
                        type="button"
                        onClick={() =>
                          setWorkingDays((prev) =>
                            prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-[#EDE9FE] text-[#4C1D95] border-[#C4B5FD]'
                            : 'bg-white text-slate-500 border-slate-200'
                        }`}
                      >
                        {dayName}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Bio / Summary
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-xl"
                >
                  {editingStaff ? 'Save Profile' : 'Add Specialist'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
