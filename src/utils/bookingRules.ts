/**
 * Pure booking rules and scheduling logic for PhysioAtlas2025.
 * Strictly decoupled from React components for fast, deterministic unit testing.
 */

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';

export interface TimeSlot {
  time: string; // e.g. "09:00"
  endTime: string; // e.g. "09:45"
  isAvailable: boolean;
  reason?: string;
}

export interface ExistingAppointment {
  id: string;
  physiotherapistId: string;
  date: string; // "YYYY-MM-DD"
  time: string; // "HH:MM"
  durationMinutes: number;
  status: AppointmentStatus;
}

export interface AvailabilityWindow {
  dayOfWeek: number; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  startTime: string; // "09:00"
  endTime: string; // "17:00"
  breakStart?: string; // "13:00"
  breakEnd?: string; // "14:00"
}

/**
 * Converts "HH:MM" into total minutes from midnight.
 */
export function timeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(':').map(Number);
  if (isNaN(hours) || isNaN(minutes)) {
    throw new Error(`Invalid time format: ${timeStr}`);
  }
  return hours * 60 + minutes;
}

/**
 * Converts minutes from midnight into "HH:MM".
 */
export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

/**
 * Generates an appointment reference code (e.g., PA-2025-A8F2)
 */
export function generateReferenceCode(prefix = 'PA-2025'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let randomPart = '';
  for (let i = 0; i < 5; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${randomPart}`;
}

/**
 * Validates if an appointment date and time is valid and in the future.
 */
export function validateBookingDateTime(
  dateStr: string,
  timeStr: string,
  now: Date = new Date(),
  minAdvanceHours = 2,
  maxAdvanceDays = 60
): { valid: boolean; error?: string } {
  // Check date string format YYYY-MM-DD
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { valid: false, error: 'Invalid date format. Expected YYYY-MM-DD.' };
  }
  // Check time string format HH:MM
  if (!/^\d{2}:\d{2}$/.test(timeStr)) {
    return { valid: false, error: 'Invalid time format. Expected HH:MM.' };
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const [hours, minutes] = timeStr.split(':').map(Number);

  const bookingDate = new Date(year, month - 1, day, hours, minutes, 0, 0);

  if (isNaN(bookingDate.getTime())) {
    return { valid: false, error: 'Malformed date or time value.' };
  }

  const minBookingTime = new Date(now.getTime() + minAdvanceHours * 60 * 60 * 1000);
  if (bookingDate < minBookingTime) {
    return { valid: false, error: `Bookings require at least ${minAdvanceHours} hours advance notice.` };
  }

  const maxBookingTime = new Date(now.getTime() + maxAdvanceDays * 24 * 60 * 60 * 1000);
  if (bookingDate > maxBookingTime) {
    return { valid: false, error: `Bookings cannot be scheduled more than ${maxAdvanceDays} days in advance.` };
  }

  return { valid: true };
}

/**
 * Checks if two time intervals overlap on the same day.
 */
export function intervalsOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number
): boolean {
  return Math.max(startA, startB) < Math.min(endA, endB);
}

/**
 * Checks if a requested slot conflicts with any existing active appointments.
 */
export function hasBookingConflict(
  physiotherapistId: string,
  date: string,
  startTime: string,
  durationMinutes: number,
  existingAppointments: ExistingAppointment[],
  excludeAppointmentId?: string
): boolean {
  const reqStart = timeToMinutes(startTime);
  const reqEnd = reqStart + durationMinutes;

  return existingAppointments.some((appt) => {
    if (excludeAppointmentId && appt.id === excludeAppointmentId) {
      return false;
    }
    // Cancelled appointments do not block slots
    if (appt.status === 'cancelled') {
      return false;
    }
    if (appt.physiotherapistId !== physiotherapistId) {
      return false;
    }
    if (appt.date !== date) {
      return false;
    }

    const apptStart = timeToMinutes(appt.time);
    const apptEnd = apptStart + (appt.durationMinutes || 45);

    return intervalsOverlap(reqStart, reqEnd, apptStart, apptEnd);
  });
}

/**
 * Computes available slots for a physiotherapist on a given date.
 */
export function computeAvailableSlots(
  date: string,
  schedule: AvailabilityWindow,
  existingAppointments: ExistingAppointment[],
  physiotherapistId: string,
  slotDurationMinutes = 45,
  slotIntervalMinutes = 45
): TimeSlot[] {
  const slots: TimeSlot[] = [];
  const windowStart = timeToMinutes(schedule.startTime);
  const windowEnd = timeToMinutes(schedule.endTime);
  const breakStart = schedule.breakStart ? timeToMinutes(schedule.breakStart) : -1;
  const breakEnd = schedule.breakEnd ? timeToMinutes(schedule.breakEnd) : -1;

  for (let current = windowStart; current + slotDurationMinutes <= windowEnd; current += slotIntervalMinutes) {
    const slotStartStr = minutesToTime(current);
    const slotEndStr = minutesToTime(current + slotDurationMinutes);

    // Check if slot falls inside lunch/break
    let isInsideBreak = false;
    if (breakStart !== -1 && breakEnd !== -1) {
      if (intervalsOverlap(current, current + slotDurationMinutes, breakStart, breakEnd)) {
        isInsideBreak = true;
      }
    }

    if (isInsideBreak) {
      slots.push({
        time: slotStartStr,
        endTime: slotEndStr,
        isAvailable: false,
        reason: 'Staff break / lunch',
      });
      continue;
    }

    // Check conflict with existing appointments
    const conflict = hasBookingConflict(
      physiotherapistId,
      date,
      slotStartStr,
      slotDurationMinutes,
      existingAppointments
    );

    slots.push({
      time: slotStartStr,
      endTime: slotEndStr,
      isAvailable: !conflict,
      reason: conflict ? 'Already booked' : undefined,
    });
  }

  return slots;
}

/**
 * State machine transition validator for appointment status.
 */
export function isValidStatusTransition(
  current: AppointmentStatus,
  target: AppointmentStatus
): boolean {
  if (current === target) return true;

  const allowedTransitions: Record<AppointmentStatus, AppointmentStatus[]> = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['completed', 'cancelled', 'no-show'],
    completed: [], // terminal state
    cancelled: [], // terminal state
    'no-show': [], // terminal state
  };

  return allowedTransitions[current].includes(target);
}

/**
 * Evaluates cancellation policy: determines if cancellation is within the free window (>=24 hours).
 */
export function evaluateCancellationPolicy(
  appointmentDateStr: string,
  appointmentTimeStr: string,
  now: Date = new Date()
): { isLateCancellation: boolean; hoursNotice: number } {
  const [year, month, day] = appointmentDateStr.split('-').map(Number);
  const [hours, minutes] = appointmentTimeStr.split(':').map(Number);
  const apptTime = new Date(year, month - 1, day, hours, minutes).getTime();
  const diffHours = (apptTime - now.getTime()) / (1000 * 60 * 60);

  return {
    isLateCancellation: diffHours < 24,
    hoursNotice: Math.round(diffHours * 10) / 10,
  };
}
