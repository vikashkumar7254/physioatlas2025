import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidEmail,
  isValidMobileNumber,
  isValidPhone,
  isValidPersonName,
  limitMobileNumberInput,
  validateClinicianSchedule,
} from './inputValidation.js';

test('validates email format and length', () => {
  assert.equal(isValidEmail('doctor@example.com'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail(`a${'x'.repeat(250)}@example.com`), false);
});

test('requires exactly 10 digits for a mobile number', () => {
  assert.equal(isValidMobileNumber('9876543210'), true);
  assert.equal(isValidMobileNumber('+91 (98765) 43210'), false);
  assert.equal(isValidMobileNumber('123456789'), false);
  assert.equal(isValidMobileNumber('12345678901'), false);
  assert.equal(isValidMobileNumber('call-me-now'), false);
  assert.equal(isValidMobileNumber(''), false);
  assert.equal(isValidPhone(''), true);
  assert.equal(isValidPhone('9876543210'), true);
  assert.equal(isValidPhone('12345678901'), false);
});

test('limits mobile input to 10 national digits and handles a pasted +91 prefix', () => {
  assert.equal(limitMobileNumberInput('98765432109876'), '9876543210');
  assert.equal(limitMobileNumberInput('+91 98765 43210'), '9876543210');
  assert.equal(limitMobileNumberInput('+919876543210'), '9876543210');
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
