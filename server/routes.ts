import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { AccessToken } from 'livekit-server-sdk';
import { db, verifyPassword, hashPassword, User } from './db.js';
import type { PhysiotherapistProfile, ServiceItem } from './db.js';
import {
  getSupabaseStatusSummary,
  getSupabaseAdminClient,
} from './supabase.js';
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  hashResetToken,
  timingSafeSecretMatch,
  validatePasswordStrength,
  isValidEmail,
  isValidPhone,
  sanitizeText,
  isSafeImageUrl,
  parseCookies,
  setAuthCookies,
  ensureCsrfCookie,
  clearAuthCookies,
  createRateLimiter,
} from './security.js';
import {
  isValidMobileNumber,
  isValidPersonName,
  validateClinicianSchedule,
} from '../src/utils/inputValidation.js';
import {
  computeAvailableSlots,
  hasBookingConflict,
  validateBookingDateTime,
  generateReferenceCode,
  isValidStatusTransition,
  evaluateCancellationPolicy,
  AppointmentStatus,
} from '../src/utils/bookingRules.js';

export const apiRouter = Router();

// Ensure persistence completes before JSON success responses are sent.
function withDb(handler: (req: Request, res: Response, next: NextFunction) => unknown | Promise<unknown>) {
  return async (req: Request, res: Response, next: NextFunction) => {
    let restoreJson: Response['json'] | undefined;
    try {
      await db.ensureReady();
      if (handler.length >= 3) {
        await handler(req, res, next);
        return;
      }

      const sendJson = res.json.bind(res);
      restoreJson = sendJson;
      let hasPendingJson = false;
      let pendingJson: unknown;
      res.json = ((body: unknown) => {
        hasPendingJson = true;
        pendingJson = body;
        return res;
      }) as Response['json'];

      await handler(req, res, next);
      await db.flush();
      res.json = sendJson;
      restoreJson = undefined;
      if (hasPendingJson) sendJson(pendingJson);
    } catch (err) {
      if (restoreJson) res.json = restoreJson;
      next(err);
    }
  };
}

async function fetchServiceBy(field: 'id' | 'slug', value: string): Promise<ServiceItem | null> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    throw new Error('Supabase admin client is unavailable.');
  }

  const { data, error } = await supabase
    .from('physioatlas_services')
    .select('data')
    .eq(field, value)
    .maybeSingle();
  if (error) {
    throw new Error(`Supabase read failed for physioatlas_services: ${error.message}`);
  }

  return data ? (data.data as ServiceItem) : null;
}

async function fetchPublicPhysiotherapists() {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    throw new Error('Supabase admin client is unavailable.');
  }

  const [{ data: users, error: usersError }, { data: profiles, error: profilesError }] =
    await Promise.all([
      supabase
        .from('physioatlas_users')
        .select('id, data')
        .eq('role', 'physiotherapist')
        .eq('status', 'active')
        .order('id'),
      supabase.from('physioatlas_physio_profiles').select('user_id, data'),
    ]);

  if (usersError) {
    throw new Error(`Supabase read failed for physiotherapists: ${usersError.message}`);
  }
  if (profilesError) {
    throw new Error(`Supabase read failed for physiotherapist profiles: ${profilesError.message}`);
  }

  const profilesByUserId = new Map(
    (profiles || []).map((row) => [row.user_id, row.data as PhysiotherapistProfile])
  );
  const defaultSchedule: PhysiotherapistProfile['schedule'] = {
    workDays: [],
    startTime: '',
    endTime: '',
    breakStart: '',
    breakEnd: '',
  };

  return (users || [])
    .filter((row) => !(row.data as User | undefined)?.isDeleted)
    .map((row) => {
    const user = row.data as User;
    const profile = profilesByUserId.get(row.id);
    return {
      id: row.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      title: profile?.title || 'Physiotherapist',
      bio: profile?.bio || '',
      licenseNumber: profile?.licenseNumber || '',
      specialties: profile?.specialties || [],
      experienceYears: profile?.experienceYears || 0,
      education: profile?.education || '',
      rating: profile?.rating || 0,
      photoUrl: profile?.photoUrl || '',
      schedule: profile?.schedule || defaultSchedule,
    };
    });
}

function serializeUser(u: User) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    status: u.status,
    isDeleted: Boolean(u.isDeleted),
    phone: u.phone,
    requiresPasswordSetup: Boolean(u.requiresPasswordSetup),
    createdAt: u.createdAt,
  };
}

function extractSessionToken(req: Request): string | null {
  const cookies = parseCookies(req);
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token && token !== 'null' && token !== 'undefined') {
      return token;
    }
  }
  return null;
}

async function resolveAuthenticatedUser(
  req: Request
): Promise<{ user: User; jti: string; exp: number } | null> {
  const token = extractSessionToken(req);
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const { user, sessionRevoked } = await db.getPersistedAuthState(payload.sub, payload.jti);
  if (sessionRevoked) return null;
  if (!user) return null;
  if (user.status === 'blocked' || user.isDeleted) return null;
  if ((user.tokenVersion ?? 1) !== payload.ver) return null;

  return { user, jti: payload.jti, exp: payload.exp };
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const resolved = await resolveAuthenticatedUser(req);
    if (!resolved) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    (req as any).user = resolved.user;
    (req as any).sessionMeta = { jti: resolved.jti, exp: resolved.exp };
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles: Array<User['role']>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as User | undefined;
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ error: 'Access denied: insufficient permissions' });
    }
    next();
  };
}

// Rate limiters
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  keyPrefix: 'auth',
  message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
});

const publicWriteLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 25,
  keyPrefix: 'pubwrite',
  message: 'Too many submissions from your network. Please wait a few minutes and try again.',
});

// --- Health & Public Clinic Settings ---
apiRouter.get(
  '/health',
  withDb((_req, res) => {
    res.json({
      status: 'healthy',
      app: 'PhysioAtlas2025',
      storageMode: db.getStorageMode(),
      supabase: getSupabaseStatusSummary(),
      timestamp: new Date().toISOString(),
    });
  })
);

apiRouter.get(
  '/supabase/status',
  withDb(async (_req, res) => {
    const summary = getSupabaseStatusSummary();
    const admin = getSupabaseAdminClient();
    if (!summary.configured || !admin) {
      return res.json({
        connected: false,
        storageMode: db.getStorageMode(),
        ...summary,
        tablesReady: false,
        sampleCheck: null,
      });
    }

    const tables = [
      'physioatlas_users',
      'physioatlas_patient_profiles',
      'physioatlas_physio_profiles',
      'physioatlas_services',
      'physioatlas_appointments',
      'physioatlas_notifications',
      'physioatlas_audit_logs',
      'physioatlas_settings',
      'physioatlas_revoked_sessions',
      'physioatlas_contact_submissions',
    ];
    const checks = await Promise.all(
      tables.map((table) => admin.from(table).select('*', { head: true, count: 'exact' }))
    );
    const tableError = checks.find((check) => check.error)?.error;

    res.json({
      connected: !tableError,
      storageMode: db.getStorageMode(),
      ...summary,
      tablesReady: !tableError,
      tableError: tableError?.message || null,
    });
  })
);

apiRouter.get(
  '/settings',
  withDb((_req, res) => {
    const s = db.getSettings();
    res.json({
      name: s.name,
      email: s.email,
      phone: s.phone,
      address: s.address,
      supportHours: s.supportHours,
      cancellationNoticeHours: s.cancellationNoticeHours,
      timezone: s.timezone,
    });
  })
);

function getConfiguredAdminPasscode(): string | null {
  const raw = process.env.ADMIN_PASSCODE?.trim();
  if (!raw || /^(MY_|YOUR[-_]|CHANGE_ME|placeholder)/i.test(raw)) {
    return null;
  }
  return raw;
}

// --- Auth Routes ---
apiRouter.get(
  '/auth/setup-status',
  withDb((req, res) => {
    ensureCsrfCookie(req, res);
    res.json({
      adminSetupRequired: db.isAdminSetupRequired(),
      passcodeRequired: Boolean(getConfiguredAdminPasscode()),
    });
  })
);

apiRouter.post(
  '/auth/setup-admin',
  authLimiter,
  withDb((req, res) => {
    if (!db.isAdminSetupRequired()) {
      return res.status(403).json({ error: 'Administrator setup has already been completed.' });
    }

    const expectedPasscode = getConfiguredAdminPasscode();
    if (!expectedPasscode && process.env.NODE_ENV === 'production') {
      return res.status(503).json({ error: 'Administrator setup is unavailable until ADMIN_PASSCODE is configured.' });
    }
    if (expectedPasscode) {
      const provided = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
      if (!provided || !timingSafeSecretMatch(provided, expectedPasscode)) {
        return res.status(403).json({ error: 'Invalid administrator setup passcode.' });
      }
    }

    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    const name = sanitizeText(req.body?.name, 120);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length < 2 || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Enter the administrator’s real name and a valid email address.' });
    }

    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      return res.status(400).json({ error: strength.error });
    }

    const existingConflict = db.getUserByEmail(email);
    if (existingConflict && existingConflict.role !== 'admin') {
      return res.status(409).json({ error: 'This email is already assigned to a non-admin account.' });
    }

    const admin = db.setupPrimaryAdmin(hashPassword(password), email, name);
    const { token } = signSessionToken(admin);
    setAuthCookies(req, res, token);

    res.status(201).json({
      success: true,
      user: serializeUser(admin),
    });
  })
);

apiRouter.post(
  '/auth/register',
  authLimiter,
  withDb((req, res) => {
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 24);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Full name is required (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Please provide a valid phone number.' });
    }

    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      return res.status(400).json({ error: strength.error });
    }

    const existing = db.getUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // Strict RBAC: open self-registration always creates a standard 'patient' account.
    const user = db.createUser({
      name,
      email,
      passwordHash: hashPassword(password),
      requiresPasswordSetup: false,
      phone,
      role: 'patient',
    });

    const { token } = signSessionToken(user);
    setAuthCookies(req, res, token);

    res.status(201).json({
      user: serializeUser(user),
    });
  })
);

apiRouter.post(
  '/auth/login',
  authLimiter,
  withDb((req, res) => {
    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.status === 'blocked' || user.isDeleted) {
      db.addAuditLog({
        actorId: user.id,
        actorEmail: user.email,
        action: 'USER_LOGIN_BLOCKED',
        resource: `User ${user.id}`,
        details: 'Login rejected because account is suspended/blocked.',
      });
      return res.status(403).json({
        error: user.isDeleted
          ? 'This account has been deactivated. Please contact clinic administration.'
          : 'This account has been suspended. Please contact clinic administration.',
      });
    }

    if (user.requiresPasswordSetup || !user.passwordHash) {
      return res.status(403).json({
        error:
          user.role === 'admin'
            ? 'Administrator credentials must be configured via Initial Admin Setup before signing in.'
            : 'Account password has not been set yet. Please use Password Reset or contact your administrator.',
      });
    }

    if (!verifyPassword(password, user.passwordHash)) {
      db.addAuditLog({
        actorId: user.id,
        actorEmail: user.email,
        action: 'USER_LOGIN_FAILED',
        resource: `User ${user.id}`,
        details: 'Failed password verification attempt.',
      });
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const { token } = signSessionToken(user);
    setAuthCookies(req, res, token);

    db.addAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      action: 'USER_LOGIN',
      resource: `User ${user.id}`,
      details: 'User authenticated successfully',
    });

    res.json({
      user: serializeUser(user),
    });
  })
);

apiRouter.get(
  '/auth/me',
  withDb(requireAuth),
  withDb((req, res) => {
    const user = (req as any).user as User;
    ensureCsrfCookie(req, res);
    res.json({
      user: serializeUser(user),
    });
  })
);

apiRouter.post(
  '/auth/logout',
  withDb(async (req, res) => {
    const resolved = await resolveAuthenticatedUser(req);
    if (resolved) {
      db.revokeSession(resolved.jti, resolved.exp * 1000);
      db.addAuditLog({
        actorId: resolved.user.id,
        actorEmail: resolved.user.email,
        action: 'USER_LOGOUT',
        resource: `User ${resolved.user.id}`,
        details: 'User signed out and session token revoked',
      });
    }
    clearAuthCookies(req, res);
    res.json({ success: true, message: 'Logged out successfully' });
  })
);

apiRouter.post(
  '/auth/change-password',
  authLimiter,
  withDb(requireAuth),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !verifyPassword(currentPassword, user.passwordHash)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return res.status(400).json({ error: strength.error });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'New password must be different from your current password.' });
    }

    const updated = db.setUserPassword(user.id, hashPassword(newPassword), user.id, user.email)!;
    const { token } = signSessionToken(updated);
    setAuthCookies(req, res, token);

    res.json({ success: true, message: 'Password updated successfully.' });
  })
);

apiRouter.post(
  '/auth/forgot-password',
  authLimiter,
  withDb((req, res) => {
    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }

    const rawResetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashResetToken(rawResetToken);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const user = db.setResetToken(email, tokenHash, expiresAt);
    if (user) {
      db.addAuditLog({
        actorId: user.id,
        actorEmail: user.email,
        action: 'USER_PASSWORD_RESET_REQUESTED',
        resource: `User ${user.id}`,
        details: 'Single-use 15-minute password reset token generated.',
      });
    }

    // Never leak whether email exists or include raw reset token in response
    res.json({
      success: true,
      message:
        'If an active account matches this email, password reset instructions have been issued. If you do not have email delivery configured, an administrator can generate a one-time reset code in the User Directory.',
    });
  })
);

apiRouter.post(
  '/auth/reset-password',
  authLimiter,
  withDb((req, res) => {
    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    const token = sanitizeText(req.body?.token, 200);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!isValidEmail(email) || !token) {
      return res.status(400).json({ error: 'Email and reset token are required.' });
    }

    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return res.status(400).json({ error: strength.error });
    }

    const user = db.getUserByEmail(email);
    if (
      !user ||
      user.status === 'blocked' ||
      !user.resetTokenHash ||
      !user.resetTokenExpiresAt ||
      new Date(user.resetTokenExpiresAt).getTime() < Date.now()
    ) {
      return res.status(400).json({ error: 'Invalid or expired password reset token.' });
    }

    const providedHash = hashResetToken(token);
    if (!timingSafeSecretMatch(providedHash, user.resetTokenHash)) {
      return res.status(400).json({ error: 'Invalid or expired password reset token.' });
    }

    db.setUserPassword(user.id, hashPassword(newPassword), user.id, user.email);

    res.json({
      success: true,
      message: 'Your password has been reset. Please sign in with your new password.',
    });
  })
);

// --- Services Routes ---
apiRouter.get(
  '/services',
  async (_req, res, next) => {
    try {
      const supabase = getSupabaseAdminClient();
      if (!supabase) {
        throw new Error('Supabase admin client is unavailable.');
      }

      const { data, error } = await supabase
        .from('physioatlas_services')
        .select('data')
        .order('slug');
      if (error) {
        throw new Error(`Supabase read failed for physioatlas_services: ${error.message}`);
      }

      res.set('Cache-Control', 'no-store');
      res.json((data || []).map((row) => row.data as ServiceItem));
    } catch (error) {
      next(error);
    }
  }
);

apiRouter.get(
  '/services/:slug',
  async (req, res, next) => {
    try {
      const slug = sanitizeText(req.params.slug, 120);
      const service = await fetchServiceBy('slug', slug);
      if (!service) {
        return res.status(404).json({ error: 'Service not found' });
      }
      res.set('Cache-Control', 'no-store');
      res.json(service);
    } catch (error) {
      next(error);
    }
  }
);

// --- Physiotherapists Routes ---
apiRouter.get(
  '/physiotherapists',
  async (_req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      res.json(await fetchPublicPhysiotherapists());
    } catch (error) {
      next(error);
    }
  }
);

apiRouter.get(
  '/physiotherapists/:id',
  async (req, res, next) => {
    try {
      const physioId = sanitizeText(req.params.id, 100);
      const physio = (await fetchPublicPhysiotherapists()).find((item) => item.id === physioId);
      if (!physio) {
        return res.status(404).json({ error: 'Physiotherapist not found' });
      }
      res.set('Cache-Control', 'no-store');
      res.json(physio);
    } catch (error) {
      next(error);
    }
  }
);

apiRouter.get(
  '/physiotherapists/:id/availability',
  withDb((req, res) => {
    const physioId = sanitizeText(req.params.id, 100);
    const dateStr = sanitizeText(req.query.date, 20);

    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return res.status(400).json({ error: 'Valid date query parameter is required (YYYY-MM-DD)' });
    }

    const physio = db.getPhysiotherapistById(physioId);
    if (!physio) {
      return res.status(404).json({ error: 'Physiotherapist not found' });
    }

    const [year, month, day] = dateStr.split('-').map(Number);
    const targetDate = new Date(year, month - 1, day);
    if (
      isNaN(targetDate.getTime()) ||
      targetDate.getFullYear() !== year ||
      targetDate.getMonth() !== month - 1 ||
      targetDate.getDate() !== day
    ) {
      return res.status(400).json({ error: 'Invalid calendar date provided.' });
    }

    const dayOfWeek = targetDate.getDay();
    if (!physio.schedule.workDays.includes(dayOfWeek)) {
      return res.json({
        date: dateStr,
        isWorkDay: false,
        slots: [],
        message: 'Physiotherapist is not scheduled on this day.',
      });
    }

    const existingAppts = db.getAppointments().map((a) => ({
      id: a.id,
      physiotherapistId: a.physiotherapistId,
      date: a.date,
      time: a.time,
      durationMinutes: a.durationMinutes,
      status: a.status,
    }));

    const slots = computeAvailableSlots(
      dateStr,
      {
        dayOfWeek,
        startTime: physio.schedule.startTime,
        endTime: physio.schedule.endTime,
        breakStart: physio.schedule.breakStart,
        breakEnd: physio.schedule.breakEnd,
      },
      existingAppts,
      physioId,
      45,
      45
    );

    res.json({
      date: dateStr,
      isWorkDay: true,
      slots,
    });
  })
);

// --- Appointments Routes ---
apiRouter.post(
  '/appointments',
  publicWriteLimiter,
  withDb(async (req, res) => {
    const serviceId = sanitizeText(req.body?.serviceId, 100);
    const physiotherapistId = sanitizeText(req.body?.physiotherapistId, 100);
    const date = sanitizeText(req.body?.date, 20);
    const time = sanitizeText(req.body?.time, 10);
    const rawConsultType = sanitizeText(req.body?.consultationType || 'video', 20);
    const consultationType: 'video' | 'in-person' | 'assessment' = ['video', 'in-person', 'assessment'].includes(
      rawConsultType
    )
      ? (rawConsultType as 'video' | 'in-person' | 'assessment')
      : 'video';
    const patientName = sanitizeText(req.body?.patientName, 120);
    const patientEmail = sanitizeText(req.body?.patientEmail, 254).toLowerCase();
    const patientPhone = sanitizeText(req.body?.patientPhone, 24);
    const patientNotes = sanitizeText(req.body?.patientNotes, 1500);
    const consentPrivacy = Boolean(req.body?.consentPrivacy);

    if (!serviceId || !physiotherapistId || !date || !time) {
      return res.status(400).json({ error: 'Missing required appointment fields' });
    }
    if (!patientName || patientName.length < 2 || !isValidEmail(patientEmail) || !patientPhone || !isValidPhone(patientPhone)) {
      return res.status(400).json({ error: 'Valid patient name, email, and phone number are required' });
    }
    if (!consentPrivacy) {
      return res.status(400).json({ error: 'Consent to privacy policy is required' });
    }

    const dateCheck = validateBookingDateTime(date, time);
    if (!dateCheck.valid) {
      return res.status(400).json({ error: dateCheck.error });
    }

    const service = await fetchServiceBy('id', serviceId);
    if (!service) {
      return res.status(404).json({ error: 'Selected service does not exist' });
    }

    const physio = db.getPhysiotherapistById(physiotherapistId);
    if (!physio) {
      return res.status(404).json({ error: 'Selected physiotherapist is unavailable or does not exist' });
    }

    // Verify clinician works on requested weekday & slot is open
    const [year, month, day] = date.split('-').map(Number);
    const dayOfWeek = new Date(year, month - 1, day).getDay();
    if (!physio.schedule.workDays.includes(dayOfWeek)) {
      return res.status(400).json({ error: 'Selected physiotherapist does not consult on this day.' });
    }

    const existingAppts = db.getAppointments().map((a) => ({
      id: a.id,
      physiotherapistId: a.physiotherapistId,
      date: a.date,
      time: a.time,
      durationMinutes: a.durationMinutes,
      status: a.status,
    }));

    const availableSlots = computeAvailableSlots(
      date,
      {
        dayOfWeek,
        startTime: physio.schedule.startTime,
        endTime: physio.schedule.endTime,
        breakStart: physio.schedule.breakStart,
        breakEnd: physio.schedule.breakEnd,
      },
      existingAppts,
      physiotherapistId,
      45,
      45
    );

    const matchingSlot = availableSlots.find((s) => s.time === time);
    if (!matchingSlot || !matchingSlot.isAvailable) {
      return res.status(409).json({
        error: 'The selected time slot is unavailable or outside clinician schedule. Please choose another slot.',
      });
    }

    const hasConflict = hasBookingConflict(
      physiotherapistId,
      date,
      time,
      service.durationMinutes || 45,
      existingAppts
    );

    if (hasConflict) {
      return res.status(409).json({
        error: 'The selected time slot is no longer available. Please choose another slot.',
      });
    }

    // Check authenticated caller first
    const resolved = await resolveAuthenticatedUser(req);
    let patientUser = resolved?.user || db.getUserByEmail(patientEmail);
    if (!patientUser) {
      // Create guest patient record without weak default password
      patientUser = db.createUser({
        name: patientName,
        email: patientEmail,
        phone: patientPhone,
        passwordHash: '',
        requiresPasswordSetup: true,
        role: 'patient',
      });
    } else if (patientUser.status === 'blocked') {
      return res.status(403).json({ error: 'This account is suspended and cannot schedule appointments.' });
    }

    const refCode = generateReferenceCode('PA');

    const appointment = db.createAppointment({
      referenceNumber: refCode,
      patientId: patientUser.id,
      patientName,
      patientEmail,
      patientPhone,
      physiotherapistId: physio.id,
      physiotherapistName: physio.name,
      serviceId: service.id,
      serviceName: service.name,
      date,
      time,
      durationMinutes: service.durationMinutes || 45,
      status: 'pending',
      consultationType,
      patientNotes,
    });

    res.status(201).json({
      success: true,
      appointment,
      referenceNumber: refCode,
      message: 'Appointment request received and awaiting clinic confirmation. No email has been sent.',
    });
  })
);

apiRouter.get(
  '/appointments/my',
  withDb(requireAuth),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const appointments = db.getAppointmentsForUser(user.id, user.role);
    res.json(appointments);
  })
);

apiRouter.get(
  '/appointments/:id',
  withDb(requireAuth),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const appt = db.getAppointmentById(sanitizeText(req.params.id, 100));

    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (user.role === 'patient' && appt.patientId !== user.id) {
      return res.status(403).json({ error: 'Access denied to this appointment' });
    }
    if (user.role === 'physiotherapist' && appt.physiotherapistId !== user.id) {
      return res.status(403).json({ error: 'Access denied to this appointment' });
    }

    res.json(appt);
  })
);

apiRouter.patch(
  '/appointments/:id/reschedule',
  withDb(requireAuth),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const newDate = sanitizeText(req.body?.newDate, 20);
    const newTime = sanitizeText(req.body?.newTime, 10);

    if (!newDate || !newTime) {
      return res.status(400).json({ error: 'New date and time are required' });
    }

    const appt = db.getAppointmentById(sanitizeText(req.params.id, 100));
    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (user.role === 'patient' && appt.patientId !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (user.role === 'physiotherapist' && appt.physiotherapistId !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (appt.status === 'completed' || appt.status === 'cancelled' || appt.status === 'no-show') {
      return res.status(400).json({ error: `Cannot reschedule a ${appt.status} appointment.` });
    }

    const dateCheck = validateBookingDateTime(newDate, newTime);
    if (!dateCheck.valid) {
      return res.status(400).json({ error: dateCheck.error });
    }

    const existingAppts = db.getAppointments().map((a) => ({
      id: a.id,
      physiotherapistId: a.physiotherapistId,
      date: a.date,
      time: a.time,
      durationMinutes: a.durationMinutes,
      status: a.status,
    }));

    const hasConflict = hasBookingConflict(
      appt.physiotherapistId,
      newDate,
      newTime,
      appt.durationMinutes,
      existingAppts,
      appt.id
    );

    if (hasConflict) {
      return res.status(409).json({ error: 'New time slot is already booked. Please choose another.' });
    }

    const updated = db.rescheduleAppointment(appt.id, newDate, newTime, user.id, user.email);
    res.json({ success: true, appointment: updated });
  })
);

apiRouter.patch(
  '/appointments/:id/cancel',
  withDb(requireAuth),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const reason = sanitizeText(req.body?.reason, 500);

    const appt = db.getAppointmentById(sanitizeText(req.params.id, 100));
    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (user.role === 'patient' && appt.patientId !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (user.role === 'physiotherapist' && appt.physiotherapistId !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (!isValidStatusTransition(appt.status, 'cancelled')) {
      return res.status(400).json({ error: `Cannot cancel an appointment with status: ${appt.status}` });
    }

    const cancellationPolicy = evaluateCancellationPolicy(appt.date, appt.time);

    const updated = db.updateAppointmentStatus(
      appt.id,
      'cancelled',
      user.id,
      user.email,
      reason || 'Requested cancellation'
    );

    res.json({
      success: true,
      appointment: updated,
      policyInfo: cancellationPolicy,
    });
  })
);

apiRouter.patch(
  '/appointments/:id/status',
  withDb(requireAuth),
  requireRole('physiotherapist', 'admin'),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const status = sanitizeText(req.body?.status, 30) as AppointmentStatus;
    const reason = sanitizeText(req.body?.reason, 500);

    const allowedStatuses: AppointmentStatus[] = ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid appointment status value.' });
    }

    const appt = db.getAppointmentById(sanitizeText(req.params.id, 100));
    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (user.role === 'physiotherapist' && appt.physiotherapistId !== user.id) {
      return res.status(403).json({ error: 'Access denied: you can only update your own assigned patients.' });
    }

    if (!isValidStatusTransition(appt.status, status)) {
      return res.status(400).json({ error: `Cannot transition from ${appt.status} to ${status}` });
    }

    const updated = db.updateAppointmentStatus(appt.id, status, user.id, user.email, reason || undefined);
    res.json({ success: true, appointment: updated });
  })
);

apiRouter.patch(
  '/appointments/:id/notes',
  withDb(requireAuth),
  requireRole('physiotherapist', 'admin'),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const rawNotes = req.body?.clinicalNotes ?? req.body?.notes;

    if (typeof rawNotes !== 'string') {
      return res.status(400).json({ error: 'clinicalNotes field is required' });
    }

    const appt = db.getAppointmentById(sanitizeText(req.params.id, 100));
    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (user.role === 'physiotherapist' && appt.physiotherapistId !== user.id) {
      return res.status(403).json({ error: 'Access denied: you can only edit notes for your assigned appointments.' });
    }

    const cleanNotes = sanitizeText(rawNotes, 10000);
    const updated = db.updateClinicalNotes(appt.id, cleanNotes, user.id, user.email);

    res.json({ success: true, appointment: updated });
  })
);

// --- Notifications Routes ---
apiRouter.get(
  '/notifications',
  withDb(requireAuth),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const notifs = db.getNotificationsForUser(user.id);
    res.json(notifs);
  })
);

apiRouter.patch(
  '/notifications/:id/read',
  withDb(requireAuth),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const updated = db.markNotificationAsRead(sanitizeText(req.params.id, 100), user.id);
    res.json({ success: !!updated });
  })
);

apiRouter.post(
  '/notifications/read-all',
  withDb(requireAuth),
  withDb((req, res) => {
    const user = (req as any).user as User;
    db.markAllNotificationsAsRead(user.id);
    res.json({ success: true });
  })
);

// --- Admin Routes (Strict RBAC) ---
apiRouter.get(
  '/admin/stats',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((_req, res) => {
    res.json(db.getAdminStats());
  })
);

apiRouter.get(
  '/admin/appointments',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((_req, res) => {
    res.json(db.getAppointments());
  })
);

apiRouter.get(
  '/admin/users',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((_req, res) => {
    const users = db.getUsers().map(serializeUser);
    res.json(users);
  })
);

apiRouter.post(
  '/admin/users',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const adminUser = (req as any).user as User;
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 24);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role = sanitizeText(req.body?.role, 30);

    if (!name || name.length < 2 || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Valid name and email are required.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Invalid phone format.' });
    }

    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      return res.status(400).json({ error: strength.error });
    }

    const existing = db.getUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'A user with this email already exists.' });
    }

    if (!['patient', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Choose patient or administrator. Create clinicians from the clinician profile form.' });
    }
    const assignedRole: User['role'] = role as User['role'];

    const newUser = db.createUser({
      name,
      email,
      phone,
      passwordHash: hashPassword(password),
      requiresPasswordSetup: false,
      role: assignedRole,
    });

    db.addAuditLog({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: 'ADMIN_CREATE_USER',
      resource: `User ${newUser.id} (${newUser.email})`,
      details: `Created user with role ${newUser.role}`,
    });

    res.status(201).json({
      success: true,
      user: serializeUser(newUser),
      message: `Account created successfully with role ${newUser.role}`,
    });
  })
);

apiRouter.patch(
  '/admin/users/:id',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const adminUser = (req as any).user as User;
    const targetId = sanitizeText(req.params.id, 100);
    const name = req.body?.name !== undefined ? sanitizeText(req.body.name, 120) : undefined;
    const phone = req.body?.phone !== undefined ? sanitizeText(req.body.phone, 24) : undefined;
    const status = req.body?.status !== undefined ? sanitizeText(req.body.status, 20) : undefined;
    const role = req.body?.role !== undefined ? sanitizeText(req.body.role, 30) : undefined;

    if (phone !== undefined && !isValidPhone(phone)) {
      return res.status(400).json({ error: 'Invalid phone number format.' });
    }
    if (status !== undefined && status !== 'active' && status !== 'blocked') {
      return res.status(400).json({ error: 'Status must be active or blocked.' });
    }
    if (status === 'active' && db.getUserById(targetId)?.isDeleted) {
      return res.status(409).json({ error: 'Restore this deleted clinician from the clinician roster first.' });
    }
    if (status === 'active' && db.getUserById(targetId)?.isDeleted) {
      return res.status(409).json({ error: 'Restore this deleted clinician from the clinician roster first.' });
    }
    if (role !== undefined && !['patient', 'physiotherapist', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified.' });
    }
    if (targetId === adminUser.id && role && role !== 'admin') {
      return res.status(400).json({ error: 'Cannot downgrade your own administrator account.' });
    }
    if (targetId === adminUser.id && status === 'blocked') {
      return res.status(400).json({ error: 'Cannot block your own administrator account.' });
    }

    const updated = db.updateUserAdmin(
      targetId,
      {
        name,
        phone,
        status: status as 'active' | 'blocked' | undefined,
        role: role as User['role'] | undefined,
      },
      adminUser.id,
      adminUser.email
    );

    if (!updated) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user: serializeUser(updated),
      message: 'User account updated successfully.',
    });
  })
);

apiRouter.patch(
  '/admin/users/:id/role',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const adminUser = (req as any).user as User;
    const targetId = sanitizeText(req.params.id, 100);
    const role = sanitizeText(req.body?.role, 30);

    if (!['patient', 'physiotherapist', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified' });
    }

    if (targetId === adminUser.id && role !== 'admin') {
      return res.status(400).json({ error: 'Cannot downgrade your own administrator account' });
    }
    if (db.getUserById(targetId)?.isDeleted) {
      return res.status(409).json({ error: 'Restore this deleted clinician from the clinician roster first.' });
    }

    const updated = db.updateUserRole(targetId, role as User['role'], adminUser.id, adminUser.email);
    if (!updated) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user: serializeUser(updated),
      message: `User role updated to ${role}`,
    });
  })
);

apiRouter.patch(
  '/admin/users/:id/status',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const adminUser = (req as any).user as User;
    const targetId = sanitizeText(req.params.id, 100);
    const status = sanitizeText(req.body?.status, 20);

    if (status !== 'active' && status !== 'blocked') {
      return res.status(400).json({ error: 'Invalid status. Expected active or blocked.' });
    }
    if (status === 'active' && db.getUserById(targetId)?.isDeleted) {
      return res.status(409).json({ error: 'Restore this deleted clinician from the clinician roster first.' });
    }

    if (targetId === adminUser.id && status === 'blocked') {
      return res.status(400).json({ error: 'Cannot suspend your own administrator account.' });
    }
    const updated = db.updateUserAdmin(targetId, { status }, adminUser.id, adminUser.email);
    if (!updated) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user: serializeUser(updated),
      message: `User account status set to ${status}.`,
    });
  })
);

apiRouter.post(
  '/admin/users/:id/reset-token',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const adminUser = (req as any).user as User;
    const target = db.getUserById(sanitizeText(req.params.id, 100));
    if (!target) {
      return res.status(404).json({ error: 'User not found' });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    db.setResetToken(target.email, tokenHash, expiresAt);

    db.addAuditLog({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: 'ADMIN_ISSUE_PASSWORD_RESET',
      resource: `User ${target.id} (${target.email})`,
      details: 'Administrator generated a single-use 15-minute password reset code.',
    });

    res.json({
      success: true,
      email: target.email,
      resetToken: rawToken,
      expiresAt,
    });
  })
);

apiRouter.delete(
  '/admin/users/:id',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const adminUser = (req as any).user as User;
    const targetId = sanitizeText(req.params.id, 100);

    if (targetId === adminUser.id) {
      return res.status(400).json({ error: 'Cannot delete your own administrator account' });
    }

    if (db.getUserById(targetId)?.role === 'physiotherapist') {
      return res.status(400).json({
        error: 'Clinician accounts are retained for audit history. Deactivate them from the clinician roster instead.',
      });
    }

    const success = db.deleteUser(targetId, adminUser.id, adminUser.email);
    if (!success) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ success: true, message: 'User account removed successfully' });
  })
);

// --- Admin Service Management Routes ---
apiRouter.post(
  '/admin/services',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const adminUser = (req as any).user as User;
    const name = sanitizeText(req.body?.name, 140);
    const category = sanitizeText(req.body?.category, 80);
    const shortDescription = sanitizeText(req.body?.shortDescription, 400);
    const fullDescription = sanitizeText(req.body?.fullDescription, 2000);
    const safetyNotice = sanitizeText(req.body?.safetyNotice, 500);
    const iconName = sanitizeText(req.body?.iconName, 40);
    const imageUrl = sanitizeText(req.body?.imageUrl, 2_500_000);
    const durationMinutes = Number(req.body?.durationMinutes);

    if (!name || !category || !shortDescription) {
      return res.status(400).json({ error: 'Service name, category, and short description are required' });
    }
    if (name.length < 2 || category.length < 2 || shortDescription.length > 400) {
      return res.status(400).json({ error: 'Service name/category must have at least 2 characters and short description cannot exceed 400 characters.' });
    }
    if (db.getServices().some((service) => service.name.toLowerCase() === name.toLowerCase())) {
      return res.status(409).json({ error: 'A service with this name already exists.' });
    }
    if (!Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 180) {
      return res.status(400).json({ error: 'Service duration must be between 15 and 180 whole minutes.' });
    }
    if (!isSafeImageUrl(imageUrl)) {
      return res.status(400).json({ error: 'Image URL must use HTTPS or a valid image data URI.' });
    }

    const service = db.createService({
      name,
      category,
      shortDescription,
      fullDescription,
      whoMayBenefit: Array.isArray(req.body?.whoMayBenefit)
        ? req.body.whoMayBenefit.map((s: unknown) => sanitizeText(s, 200)).filter(Boolean)
        : undefined,
      consultationInvolves: Array.isArray(req.body?.consultationInvolves)
        ? req.body.consultationInvolves.map((s: unknown) => sanitizeText(s, 200)).filter(Boolean)
        : undefined,
      durationMinutes,
      safetyNotice,
      iconName,
      isPopular: Boolean(req.body?.isPopular),
      imageUrl,
      actorId: adminUser.id,
      actorEmail: adminUser.email,
    });

    res.status(201).json({
      success: true,
      service,
      message: 'New clinical service created successfully',
    });
  })
);

apiRouter.put(
  '/admin/services/:id',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const adminUser = (req as any).user as User;
    const serviceId = sanitizeText(req.params.id, 100);

    const imageUrl = req.body?.imageUrl !== undefined ? sanitizeText(req.body.imageUrl, 2_500_000) : undefined;
    const durationMinutes =
      req.body?.durationMinutes !== undefined ? Number(req.body.durationMinutes) : undefined;
    if (
      durationMinutes !== undefined &&
      (!Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 180)
    ) {
      return res.status(400).json({ error: 'Service duration must be between 15 and 180 whole minutes.' });
    }
    if (imageUrl !== undefined && !isSafeImageUrl(imageUrl)) {
      return res.status(400).json({ error: 'Image URL must use HTTPS or a valid image data URI.' });
    }

    const updated = db.updateService(
      serviceId,
      {
        name: req.body?.name !== undefined ? sanitizeText(req.body.name, 140) : undefined,
        category: req.body?.category !== undefined ? sanitizeText(req.body.category, 80) : undefined,
        shortDescription:
          req.body?.shortDescription !== undefined ? sanitizeText(req.body.shortDescription, 400) : undefined,
        fullDescription:
          req.body?.fullDescription !== undefined ? sanitizeText(req.body.fullDescription, 2000) : undefined,
        whoMayBenefit: Array.isArray(req.body?.whoMayBenefit)
          ? req.body.whoMayBenefit.map((s: unknown) => sanitizeText(s, 200)).filter(Boolean)
          : undefined,
        consultationInvolves: Array.isArray(req.body?.consultationInvolves)
          ? req.body.consultationInvolves.map((s: unknown) => sanitizeText(s, 200)).filter(Boolean)
          : undefined,
        durationMinutes,
        safetyNotice:
          req.body?.safetyNotice !== undefined ? sanitizeText(req.body.safetyNotice, 500) : undefined,
        iconName: req.body?.iconName !== undefined ? sanitizeText(req.body.iconName, 40) : undefined,
        isPopular: req.body?.isPopular !== undefined ? Boolean(req.body.isPopular) : undefined,
        imageUrl,
      },
      adminUser.id,
      adminUser.email
    );

    if (!updated) {
      return res.status(404).json({ error: 'Service not found' });
    }

    res.json({
      success: true,
      service: updated,
      message: 'Service details updated successfully',
    });
  })
);

apiRouter.delete(
  '/admin/services/:id',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const adminUser = (req as any).user as User;
    const success = db.deleteService(sanitizeText(req.params.id, 100), adminUser.id, adminUser.email);

    if (!success) {
      return res.status(404).json({ error: 'Service not found' });
    }

    res.json({ success: true, message: 'Service removed from clinical catalog' });
  })
);

// --- Admin Appointment Reassignment ---
apiRouter.patch(
  '/admin/appointments/:id/reassign',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const adminUser = (req as any).user as User;
    const physiotherapistId = sanitizeText(req.body?.physiotherapistId, 100);

    if (!physiotherapistId) {
      return res.status(400).json({ error: 'Target physiotherapistId is required' });
    }

    const updated = db.reassignAppointment(
      sanitizeText(req.params.id, 100),
      physiotherapistId,
      adminUser.id,
      adminUser.email
    );
    if (!updated) {
      return res.status(404).json({ error: 'Appointment or target clinician not found' });
    }

    res.json({
      success: true,
      appointment: updated,
      message: `Appointment reassigned to ${updated.physiotherapistName}`,
    });
  })
);

apiRouter.get(
  '/admin/audit-logs',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((_req, res) => {
    res.json(db.getAuditLogs());
  })
);

apiRouter.get(
  '/admin/settings',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((_req, res) => {
    res.json(db.getSettings());
  })
);

apiRouter.patch(
  '/admin/settings',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const adminUser = (req as any).user as User;
    const email = req.body?.email !== undefined ? sanitizeText(req.body.email, 254) : undefined;
    if (email !== undefined && !isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid clinic support email address.' });
    }
    const phone = req.body?.phone !== undefined ? sanitizeText(req.body.phone, 24) : undefined;
    if (phone !== undefined && !isValidPhone(phone)) {
      return res.status(400).json({ error: 'Invalid clinic phone format.' });
    }

    const updated = db.updateSettings(
      {
        name: req.body?.name !== undefined ? sanitizeText(req.body.name, 140) : undefined,
        email,
        phone,
        address: req.body?.address !== undefined ? sanitizeText(req.body.address, 250) : undefined,
        supportHours: req.body?.supportHours !== undefined ? sanitizeText(req.body.supportHours, 120) : undefined,
        timezone: req.body?.timezone !== undefined ? sanitizeText(req.body.timezone, 60) : undefined,
        cancellationNoticeHours:
          req.body?.cancellationNoticeHours !== undefined
            ? Number(req.body.cancellationNoticeHours)
            : undefined,
      },
      adminUser.id,
      adminUser.email
    );
    res.json(updated);
  })
);

// --- Admin Physiotherapist Management Routes ---
apiRouter.get(
  '/admin/physiotherapists',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((_req, res) => {
    res.json(db.getPhysiotherapists(true));
  })
);

apiRouter.post(
  '/admin/physiotherapists',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const rawName = req.body?.name;
    const rawEmail = req.body?.email;
    const rawPhone = req.body?.phone;
    const rawLicenseNumber = req.body?.licenseNumber;
    const rawTitle = req.body?.title;
    const rawPhotoUrl = req.body?.photoUrl;
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 24);
    const licenseNumber = sanitizeText(req.body?.licenseNumber, 80);
    const photoUrl = sanitizeText(req.body?.photoUrl, 2_500_000);
    const title = sanitizeText(req.body?.title, 120);
    const experienceYears = Number(req.body?.experienceYears);
    const scheduleError = validateClinicianSchedule(req.body?.schedule);

    if (
      !isValidPersonName(rawName) ||
      !isValidEmail(rawEmail) ||
      typeof rawLicenseNumber !== 'string' ||
      rawLicenseNumber.trim().length === 0 ||
      rawLicenseNumber.trim().length > 80 ||
      typeof rawTitle !== 'string' ||
      rawTitle.trim().length < 2 ||
      rawTitle.trim().length > 120
    ) {
      return res.status(400).json({ error: 'Enter a valid full name, email, and license number.' });
    }
    if (!isValidMobileNumber(rawPhone)) {
      return res.status(400).json({ error: 'Enter a valid mobile number with 7 to 15 digits.' });
    }
    if (!Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 60) {
      return res.status(400).json({ error: 'Years of experience must be a whole number from 0 to 60.' });
    }
    if (scheduleError) {
      return res.status(400).json({ error: scheduleError });
    }
    if (!isSafeImageUrl(rawPhotoUrl)) {
      return res.status(400).json({ error: 'Photo URL must be HTTPS or a valid image data URI.' });
    }

    let passwordHash = '';
    if (typeof req.body?.password === 'string' && req.body.password.length > 0) {
      const strength = validatePasswordStrength(req.body.password);
      if (!strength.valid) {
        return res.status(400).json({ error: strength.error });
      }
      passwordHash = hashPassword(req.body.password);
    }

    const existing = db.getUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'A user account with this email already exists' });
    }

    const physio = db.createPhysiotherapist({
      name,
      email,
      phone,
      passwordHash,
      title,
      bio: sanitizeText(req.body?.bio || '', 1500),
      licenseNumber,
      specialties: Array.isArray(req.body?.specialties)
        ? req.body.specialties.map((s: unknown) => sanitizeText(s, 80)).filter(Boolean)
        : [],
      experienceYears,
      education: sanitizeText(req.body?.education, 200),
      rating: 0,
      photoUrl,
      schedule: req.body?.schedule,
      actorId: user.id,
      actorEmail: user.email,
    });

    res.status(201).json({
      success: true,
      physiotherapist: physio,
      message: 'Physiotherapist profile created.',
    });
  })
);

apiRouter.put(
  '/admin/physiotherapists/:id',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const physioId = sanitizeText(req.params.id, 100);
    const rawPhotoUrl = req.body?.photoUrl;
    const rawEmail = req.body?.email;
    const rawPhone = req.body?.phone;
    const rawName = req.body?.name;
    const rawTitle = req.body?.title;
    const photoUrl = req.body?.photoUrl !== undefined ? sanitizeText(req.body.photoUrl, 2_500_000) : undefined;
    const email = req.body?.email !== undefined ? sanitizeText(req.body.email, 254).toLowerCase() : undefined;
    const phone = req.body?.phone !== undefined ? sanitizeText(req.body.phone, 24) : undefined;
    const name = req.body?.name !== undefined ? sanitizeText(req.body.name, 120) : undefined;
    const title = req.body?.title !== undefined ? sanitizeText(req.body.title, 120) : undefined;
    const experienceYears = req.body?.experienceYears !== undefined
      ? Number(req.body.experienceYears)
      : undefined;
    const scheduleError = req.body?.schedule !== undefined
      ? validateClinicianSchedule(req.body.schedule)
      : null;

    if (email !== undefined && !isValidEmail(rawEmail)) {
      return res.status(400).json({ error: 'Invalid email address.' });
    }
    if (phone !== undefined && !isValidMobileNumber(rawPhone)) {
      return res.status(400).json({ error: 'Enter a valid mobile number with 7 to 15 digits.' });
    }
    if (name !== undefined && !isValidPersonName(rawName)) {
      return res.status(400).json({ error: 'Enter a valid full name.' });
    }
    if (title !== undefined && (
      typeof rawTitle !== 'string' ||
      rawTitle.trim().length < 2 ||
      rawTitle.trim().length > 120
    )) {
      return res.status(400).json({ error: 'Enter a valid clinical title.' });
    }
    if (
      experienceYears !== undefined &&
      (!Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 60)
    ) {
      return res.status(400).json({ error: 'Years of experience must be a whole number from 0 to 60.' });
    }
    if (scheduleError) {
      return res.status(400).json({ error: scheduleError });
    }
    if (photoUrl !== undefined && !isSafeImageUrl(rawPhotoUrl)) {
      return res.status(400).json({ error: 'Invalid or unsafe photo URL.' });
    }
    if (email !== undefined) {
      const emailOwner = db.getUserByEmail(email);
      if (emailOwner && emailOwner.id !== physioId) {
        return res.status(409).json({ error: 'A user account with this email already exists.' });
      }
    }

    const updated = db.updatePhysiotherapist(
      physioId,
      {
        name,
        email,
        phone,
        title,
        bio: req.body?.bio !== undefined ? sanitizeText(req.body.bio, 1500) : undefined,
        licenseNumber:
          req.body?.licenseNumber !== undefined ? sanitizeText(req.body.licenseNumber, 80) : undefined,
        specialties: Array.isArray(req.body?.specialties)
          ? req.body.specialties.map((s: unknown) => sanitizeText(s, 80)).filter(Boolean)
          : undefined,
        experienceYears,
        education: req.body?.education !== undefined ? sanitizeText(req.body.education, 200) : undefined,
        rating: req.body?.rating !== undefined ? Number(req.body.rating) : undefined,
        photoUrl,
        schedule: req.body?.schedule,
      },
      user.id,
      user.email
    );

    if (!updated) {
      return res.status(404).json({ error: 'Physiotherapist not found' });
    }

    res.json({
      success: true,
      physiotherapist: updated,
      message: 'Physiotherapist profile and schedule updated.',
    });
  })
);

apiRouter.delete(
  '/admin/physiotherapists/:id',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const result = db.deletePhysiotherapist(sanitizeText(req.params.id, 100), user.id, user.email);

    if (!result.deleted) {
      if (result.reason === 'has_active_appointments') {
        return res.status(409).json({
          error:
            'This clinician has active upcoming appointments. Reassign or cancel them before removing the clinician.',
        });
      }
      if (result.reason === 'already_deleted') {
        return res.status(409).json({ error: 'This clinician has already been removed from the active roster.' });
      }
      return res.status(404).json({ error: 'Physiotherapist not found' });
    }

    res.json({
      success: true,
      message: 'Clinician deactivated and retained for audit history.',
    });
  })
);

apiRouter.get(
  '/admin/contact-submissions',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((_req, res) => {
    res.json(db.getContactSubmissions());
  })
);

apiRouter.patch(
  '/admin/physiotherapists/:id/restore',
  withDb(requireAuth),
  requireRole('admin'),
  withDb((req, res) => {
    const user = (req as any).user as User;
    const restored = db.restorePhysiotherapist(
      sanitizeText(req.params.id, 100),
      user.id,
      user.email
    );
    if (!restored) {
      return res.status(404).json({ error: 'Deleted clinician not found.' });
    }
    res.json({
      success: true,
      physiotherapist: restored,
      message: 'Clinician restored. Confirm their profile and schedule before accepting bookings.',
    });
  })
);

// --- Contact Route ---
apiRouter.post(
  '/contact',
  publicWriteLimiter,
  withDb((req, res) => {
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 24);
    const subject = sanitizeText(req.body?.subject || 'General Inquiry', 120);
    const message = sanitizeText(req.body?.message, 3000);

    if (!name || name.length < 2 || !isValidEmail(email) || !message || message.length < 10) {
      return res.status(400).json({
        error: 'Valid name, email address, and message (at least 10 characters) are required.',
      });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Invalid phone number format.' });
    }

    const ticketId = `TKT-${crypto.randomInt(100000, 999999)}`;

    db.addContactSubmission({
      ticketId,
      name,
      email,
      phone,
      subject,
      message,
    });

    db.addAuditLog({
      actorEmail: email,
      action: 'CONTACT_SUBMISSION',
      resource: ticketId,
      details: `Message received regarding: ${subject}`,
    });

    res.json({
      success: true,
      ticketId,
      message: 'Thank you. Your inquiry has been recorded; this form does not currently send email.',
    });
  })
);

// --- LiveKit video visit access ---
apiRouter.post(
  '/telehealth/session-token',
  withDb(requireAuth),
  withDb(async (req, res) => {
    const user = (req as any).user as User;
    const appointmentId = sanitizeText(req.body?.appointmentId, 100);
    const appointment = appointmentId ? db.getAppointmentById(appointmentId) : undefined;

    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found.' });
    }

    const authorized =
      user.role === 'admin' ||
      (user.role === 'physiotherapist' && appointment.physiotherapistId === user.id) ||
      (user.role === 'patient' && appointment.patientId === user.id);
    if (!authorized) {
      return res.status(403).json({ success: false, error: 'You are not a participant in this appointment.' });
    }
    if (appointment.consultationType !== 'video' || !['confirmed', 'pending'].includes(appointment.status)) {
      return res.status(409).json({ success: false, error: 'This appointment is not available for a video visit.' });
    }

    const serverUrl = process.env.LIVEKIT_URL?.trim();
    const apiKey = process.env.LIVEKIT_API_KEY?.trim();
    const apiSecret = process.env.LIVEKIT_API_SECRET?.trim();
    if (!serverUrl || !apiKey || !apiSecret) {
      return res.status(503).json({
        success: false,
        error: 'Video visits are not configured. Please contact the clinic.',
      });
    }
    let parsedServerUrl: URL;
    try {
      parsedServerUrl = new URL(serverUrl);
    } catch {
      return res.status(503).json({ success: false, error: 'The video service URL is invalid.' });
    }
    if (parsedServerUrl.protocol !== 'wss:' && !(process.env.NODE_ENV !== 'production' && parsedServerUrl.protocol === 'ws:')) {
      return res.status(503).json({ success: false, error: 'The video service must use a secure WebSocket URL.' });
    }

    const roomId = `physioatlas-${appointment.id}`;
    const accessToken = new AccessToken(apiKey, apiSecret, {
      identity: user.id,
      name: user.name,
      ttl: '1h',
    });
    accessToken.addGrant({
      roomJoin: true,
      room: roomId,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });
    const token = await accessToken.toJwt();

    db.addAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      action: 'TELEHEALTH_TOKEN_ISSUED',
      resource: appointment.id,
      details: 'LiveKit access token issued for an authorized appointment participant.',
    });

    return res.json({
      success: true,
      token,
      serverUrl,
      roomId,
      expiresAt: Math.floor(Date.now() / 1000) + 60 * 60,
    });
  }),
);
// Unknown API routes -> 404 JSON
apiRouter.use((_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});
