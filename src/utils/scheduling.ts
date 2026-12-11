import { Appointment, StaffMember } from '../types';

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  reason?: string;
  conflictingAppointment?: Appointment;
}

export function checkStaffConflict(
  appointments: Appointment[],
  staffId: string,
  date: string,
  startTime: string,
  duration: number,
  excludeAppointmentId?: string
): ConflictCheckResult {
  const startMin = timeToMinutes(startTime);
  const endMin = startMin + duration;

  const conflict = appointments.find((apt) => {
    if (apt.id === excludeAppointmentId) return false;
    if (apt.staffId !== staffId) return false;
    if (apt.date !== date) return false;
    if (apt.status === 'cancelled') return false;

    const aptStart = timeToMinutes(apt.startTime);
    const aptEnd = aptStart + apt.duration;
    return startMin < aptEnd && endMin > aptStart;
  });

  if (conflict) {
    return {
      hasConflict: true,
      conflictingAppointment: conflict,
      reason: `Conflicts with ${conflict.referenceCode} (${conflict.startTime})`,
    };
  }

  return { hasConflict: false };
}

export function isStaffWorkingAt(
  staff: StaffMember | undefined,
  date: string,
  startTime: string,
  duration: number
): { ok: boolean; reason?: string } {
  if (!staff) return { ok: false, reason: 'Staff member not found' };
  if (staff.availability === 'On Leave') {
    return { ok: false, reason: `${staff.name} is currently on leave` };
  }

  const dt = parseISODate(date);
  const dayOfWeek = dt.getDay();
  if (!staff.workingDays.includes(dayOfWeek)) {
    return { ok: false, reason: `${staff.name} does not work on this day` };
  }

  const startMin = timeToMinutes(startTime);
  const endMin = startMin + duration;
  const workStart = timeToMinutes(staff.workingHoursStart);
  const workEnd = timeToMinutes(staff.workingHoursEnd);

  if (startMin < workStart || endMin > workEnd) {
    return {
      ok: false,
      reason: `Outside working hours (${staff.workingHoursStart}–${staff.workingHoursEnd})`,
    };
  }

  return { ok: true };
}

export interface TimeSlotOption {
  time: string;
  available: boolean;
  reason?: string;
}

export function getAvailableTimeSlots(
  appointments: Appointment[],
  staff: StaffMember | undefined,
  date: string,
  duration: number,
  intervalMinutes: number,
  excludeAppointmentId?: string
): TimeSlotOption[] {
  const slots: TimeSlotOption[] = [];
  const dayStart = 8 * 60; // 08:00
  const dayEnd = 19 * 60;  // 19:00

  for (let mins = dayStart; mins + duration <= dayEnd; mins += intervalMinutes) {
    const time = minutesToTime(mins);
    const workCheck = isStaffWorkingAt(staff, date, time, duration);
    if (!workCheck.ok) {
      slots.push({ time, available: false, reason: workCheck.reason });
      continue;
    }

    const conflict = staff
      ? checkStaffConflict(appointments, staff.id, date, time, duration, excludeAppointmentId)
      : { hasConflict: false };

    if (conflict.hasConflict) {
      slots.push({ time, available: false, reason: conflict.reason });
    } else {
      slots.push({ time, available: true });
    }
  }

  return slots;
}
