import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidEmail,
  isValidMobileNumber,
  isValidPersonName,
  validateClinicianSchedule,
} from './inputValidation.js';

test('validates email format and length', () => {
  assert.equal(isValidEmail('doctor@example.com'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail(`a${'x'.repeat(250)}@example.com`), false);
});

test('requires a valid mobile number with 7 to 15 digits', () => {
  assert.equal(isValidMobileNumber('+91 (98765) 43210'), true);
  assert.equal(isValidMobileNumber('123456'), false);
  assert.equal(isValidMobileNumber('1234567890123456'), false);
  assert.equal(isValidMobileNumber('call-me-now'), false);
  assert.equal(isValidMobileNumber(''), false);
});

test('validates clinician names without restricting international letters', () => {
  assert.equal(isValidPersonName('Dr. Maya Patel'), true);
  assert.equal(isValidPersonName('李医生'), true);
  assert.equal(isValidPersonName('A'), false);
  assert.equal(isValidPersonName('12345'), false);
});

test('validates clinician work days, shifts, and optional break times', () => {
  assert.equal(
    validateClinicianSchedule({
      workDays: [1, 2, 3],
      startTime: '09:00',
      endTime: '17:00',
      breakStart: '12:00',
      breakEnd: '13:00',
    }),
    null
  );
  assert.notEqual(
    validateClinicianSchedule({
      workDays: [],
      startTime: '09:00',
      endTime: '17:00',
      breakStart: '',
      breakEnd: '',
    }),
    null
  );
  assert.notEqual(
    validateClinicianSchedule({
      workDays: [1],
      startTime: '17:00',
      endTime: '09:00',
      breakStart: '',
      breakEnd: '',
    }),
    null
  );
  assert.notEqual(
    validateClinicianSchedule({
      workDays: [1, 1],
      startTime: '09:00',
      endTime: '17:00',
      breakStart: '',
      breakEnd: '',
    }),
    null
  );
});
