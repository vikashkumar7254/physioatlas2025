export const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
export const PHONE_REGEX = /^\d{10}$/;
export const MOBILE_NUMBER_LENGTH = 10;

export function isValidEmail(email: unknown): email is string {
  return typeof email === 'string' && email.trim().length <= 254 && EMAIL_REGEX.test(email.trim());
}

export function isValidPhone(phone: unknown): boolean {
  if (phone === undefined || phone === null || (typeof phone === 'string' && phone.trim() === '')) {
    return true;
  }
  return isValidMobileNumber(phone);
}

export function isValidMobileNumber(phone: unknown): boolean {
  return typeof phone === 'string' && PHONE_REGEX.test(phone.trim());
}

export function limitMobileNumberInput(value: string): string {
  const digits = value.replace(/\D/g, '');
  const hasIndiaCountryCode = /^\s*\+91/.test(value);
  return (hasIndiaCountryCode && digits.length > MOBILE_NUMBER_LENGTH
    ? digits.slice(-MOBILE_NUMBER_LENGTH)
    : digits
  ).slice(0, MOBILE_NUMBER_LENGTH);
}

export function isValidPersonName(name: unknown): name is string {
  return (
    typeof name === 'string' &&
    name.trim().length >= 2 &&
    name.trim().length <= 120 &&
    /\p{L}/u.test(name.trim())
  );
}

export function validateClinicianSchedule(schedule: unknown): string | null {
  if (!schedule || typeof schedule !== 'object') {
    return 'Enter the clinician’s working days and schedule.';
  }

  const candidate = schedule as Record<string, unknown>;
  const workDays = candidate.workDays;
  const startTime = candidate.startTime;
  const endTime = candidate.endTime;
  const breakStart = candidate.breakStart;
  const breakEnd = candidate.breakEnd;
  const validTime = (time: unknown): time is string =>
    typeof time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);

  if (
    !Array.isArray(workDays) ||
    workDays.length === 0 ||
    workDays.some((day) => !Number.isInteger(day) || day < 0 || day > 6) ||
    new Set(workDays).size !== workDays.length
  ) {
    return 'Choose one or more valid working days.';
  }

  if (!validTime(startTime) || !validTime(endTime) || startTime >= endTime) {
    return 'Enter a valid shift with the end time later than the start time.';
  }

  const hasBreakStart = typeof breakStart === 'string' && breakStart !== '';
  const hasBreakEnd = typeof breakEnd === 'string' && breakEnd !== '';
  if (hasBreakStart !== hasBreakEnd) {
    return 'Enter both lunch break times, or leave both blank.';
  }
  if (hasBreakStart) {
    if (
      !validTime(breakStart) ||
      !validTime(breakEnd) ||
      breakStart >= breakEnd ||
      breakStart < startTime ||
      breakEnd > endTime
    ) {
      return 'Lunch break must be a valid time within the clinician’s shift.';
    }
  }

  return null;
}
