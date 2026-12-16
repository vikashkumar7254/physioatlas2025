import test from 'node:test';
import assert from 'node:assert/strict';
import {
  timeToMinutes,
  minutesToTime,
  intervalsOverlap,
  hasBookingConflict,
  computeAvailableSlots,
  isValidStatusTransition,
  validateBookingDateTime,
  evaluateCancellationPolicy,
  ExistingAppointment,
  AvailabilityWindow,
} from './bookingRules.js';

test('timeToMinutes converts HH:MM string to total minutes correctly', () => {
  assert.equal(timeToMinutes('00:00'), 0);
  assert.equal(timeToMinutes('09:00'), 540);
  assert.equal(timeToMinutes('14:30'), 870);
  assert.equal(timeToMinutes('23:59'), 1439);
});

test('minutesToTime formats minutes into padded HH:MM string', () => {
  assert.equal(minutesToTime(0), '00:00');
  assert.equal(minutesToTime(540), '09:00');
  assert.equal(minutesToTime(870), '14:30');
});

test('intervalsOverlap correctly identifies overlapping and non-overlapping time spans', () => {
  // Overlapping cases
  assert.equal(intervalsOverlap(540, 585, 550, 595), true); // partial overlap
  assert.equal(intervalsOverlap(540, 600, 550, 590), true); // B contained in A
  assert.equal(intervalsOverlap(550, 590, 540, 600), true); // A contained in B
  // Non-overlapping (adjacent)
  assert.equal(intervalsOverlap(540, 585, 585, 630), false); // back to back
  assert.equal(intervalsOverlap(600, 645, 500, 545), false); // distinct
});

test('hasBookingConflict detects collision with active appointment', () => {
  const existing: ExistingAppointment[] = [
    {
      id: 'apt-1',
      physiotherapistId: 'physio-1',
      date: '2026-11-01',
      time: '10:00',
      durationMinutes: 45,
      status: 'confirmed',
    },
    {
      id: 'apt-2',
      physiotherapistId: 'physio-1',
      date: '2026-11-01',
      time: '14:00',
      durationMinutes: 45,
      status: 'cancelled', // cancelled should NOT cause conflict
    },
  ];

  // Direct collision with 10:00 - 10:45
  assert.equal(hasBookingConflict('physio-1', '2026-11-01', '10:00', 45, existing), true);
  assert.equal(hasBookingConflict('physio-1', '2026-11-01', '10:15', 45, existing), true);

  // No conflict: adjacent slot at 10:45
  assert.equal(hasBookingConflict('physio-1', '2026-11-01', '10:45', 45, existing), false);

  // No conflict with cancelled slot at 14:00
  assert.equal(hasBookingConflict('physio-1', '2026-11-01', '14:00', 45, existing), false);

  // Different physiotherapist has no conflict
  assert.equal(hasBookingConflict('physio-2', '2026-11-01', '10:00', 45, existing), false);

  // Different date has no conflict
  assert.equal(hasBookingConflict('physio-1', '2026-11-02', '10:00', 45, existing), false);
});

test('computeAvailableSlots marks lunch break and existing booking as unavailable', () => {
  const schedule: AvailabilityWindow = {
    dayOfWeek: 1,
    startTime: '09:00',
    endTime: '12:00',
    breakStart: '10:30',
    breakEnd: '11:15',
  };

  const existing: ExistingAppointment[] = [
    {
      id: 'apt-99',
      physiotherapistId: 'p1',
      date: '2026-11-05',
      time: '09:00',
      durationMinutes: 45,
      status: 'confirmed',
    },
  ];

  const slots = computeAvailableSlots('2026-11-05', schedule, existing, 'p1', 45, 45);

  // Total possible 45-min slots from 09:00 to 12:00:
  // 09:00 - 09:45 (booked)
  // 09:45 - 10:30 (available)
  // 10:30 - 11:15 (break)
  // 11:15 - 12:00 (available)
  assert.equal(slots.length, 4);

  assert.equal(slots[0].time, '09:00');
  assert.equal(slots[0].isAvailable, false);
  assert.equal(slots[0].reason, 'Already booked');

  assert.equal(slots[1].time, '09:45');
  assert.equal(slots[1].isAvailable, true);

  assert.equal(slots[2].time, '10:30');
  assert.equal(slots[2].isAvailable, false);
  assert.equal(slots[2].reason, 'Staff break / lunch');

  assert.equal(slots[3].time, '11:15');
  assert.equal(slots[3].isAvailable, true);
});

test('isValidStatusTransition validates state transitions correctly', () => {
  assert.equal(isValidStatusTransition('pending', 'confirmed'), true);
  assert.equal(isValidStatusTransition('pending', 'cancelled'), true);
  assert.equal(isValidStatusTransition('confirmed', 'completed'), true);
  assert.equal(isValidStatusTransition('confirmed', 'no-show'), true);

  // Illegal transitions
  assert.equal(isValidStatusTransition('completed', 'pending'), false);
  assert.equal(isValidStatusTransition('cancelled', 'confirmed'), false);
  assert.equal(isValidStatusTransition('pending', 'completed'), false);
});

test('validateBookingDateTime prevents past bookings and verifies advance notice', () => {
  const mockNow = new Date('2026-10-21T10:00:00Z');

  // Same day 1 hour later (less than 2 hours min) -> invalid
  const tooSoon = validateBookingDateTime('2026-10-21', '10:30', mockNow, 2);
  assert.equal(tooSoon.valid, false);

  // Past date -> invalid
  const inPast = validateBookingDateTime('2026-10-20', '15:00', mockNow, 2);
  assert.equal(inPast.valid, false);

  // Valid future date (2 days later)
  const validFuture = validateBookingDateTime('2026-10-23', '14:00', mockNow, 2);
  assert.equal(validFuture.valid, true);
});

test('evaluateCancellationPolicy detects free vs late cancellations', () => {
  const mockNow = new Date('2026-10-21T10:00:00Z');

  // 48 hours away: free cancellation
  const result48 = evaluateCancellationPolicy('2026-10-23', '10:00', mockNow);
  assert.equal(result48.isLateCancellation, false);

  // 12 hours away: late cancellation
  const result12 = evaluateCancellationPolicy('2026-10-21', '22:00', mockNow);
  assert.equal(result12.isLateCancellation, true);
});
