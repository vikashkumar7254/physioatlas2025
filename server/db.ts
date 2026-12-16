import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getSupabaseAdminClient, isSupabaseConfigured } from './supabase.js';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: 'patient' | 'physiotherapist' | 'admin';
  status: 'active' | 'blocked';
  statusBeforeDeletion?: 'active' | 'blocked';
  isDeleted?: boolean;
  tokenVersion: number;
  requiresPasswordSetup?: boolean;
  resetTokenHash?: string;
  resetTokenExpiresAt?: string;
  name: string;
  phone: string;
  createdAt: string;
  updatedAt: string;
}

export interface PhysiotherapistProfile {
  userId: string;
  title: string;
  bio: string;
  licenseNumber: string;
  specialties: string[];
  experienceYears: number;
  education: string;
  rating: number;
  photoUrl: string;
  schedule: {
    workDays: number[];
    startTime: string;
    endTime: string;
    breakStart: string;
    breakEnd: string;
  };
}

export interface PatientProfile {
  userId: string;
  dateOfBirth?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emailNotifications: boolean;
  smsNotifications: boolean;
}

export interface ServiceItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  whoMayBenefit: string[];
  consultationInvolves: string[];
  durationMinutes: number;
  safetyNotice: string;
  iconName: string;
  isPopular: boolean;
  imageUrl?: string;
}

export interface Appointment {
  id: string;
  referenceNumber: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  physiotherapistId: string;
  physiotherapistName: string;
  serviceId: string;
  serviceName: string;
  date: string;
  time: string;
  durationMinutes: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';
  consultationType: 'video' | 'in-person' | 'assessment';
  patientNotes?: string;
  clinicalNotes?: string;
  videoLink?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'booking' | 'reminder' | 'cancellation' | 'system';
  read: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId?: string;
  actorEmail?: string;
  action: string;
  resource: string;
  details?: string;
  timestamp: string;
}

export interface ClinicSettings {
  name: string;
  email: string;
  phone: string;
  address: string;
  supportHours: string;
  cancellationNoticeHours: number;
  timezone: string;
}

export interface ContactSubmission {
  id: string;
  ticketId: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

interface RevokedSession {
  jti: string;
  expiresAt: number;
}

interface DatabaseSchema {
  users: User[];
  physioProfiles: PhysiotherapistProfile[];
  patientProfiles: PatientProfile[];
  services: ServiceItem[];
  appointments: Appointment[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  settings: ClinicSettings;
  revokedSessions?: RevokedSession[];
  contactSubmissions?: ContactSubmission[];
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 12);
}

export function verifyPassword(password: string, hash: string): boolean {
  if (!hash || !hash.startsWith('$2')) {
    return false;
  }
  return bcrypt.compareSync(password, hash);
}

const DEFAULT_SERVICES: ServiceItem[] = [];

const DEFAULT_SETTINGS: ClinicSettings = {
  name: 'PhysioAtlas 2025 Telehealth & Rehabilitation',
  email: 'physioatlas2025@gmail.com',
  phone: '',
  address: '',
  supportHours: '',
  cancellationNoticeHours: 24,
  timezone: 'Asia/Kolkata',
};

function createDefaultSchema(): DatabaseSchema {
  return {
    users: [],
    physioProfiles: [],
    patientProfiles: [],
    services: structuredClone(DEFAULT_SERVICES),
    appointments: [],
    notifications: [],
    auditLogs: [],
    settings: { ...DEFAULT_SETTINGS },
    revokedSessions: [],
    contactSubmissions: [],
  };
}

class DatabaseStore {
  private data: DatabaseSchema;
  private storageMode: 'supabase-rest' | 'unconfigured' = 'unconfigured';
  private readyPromise: Promise<void> | null = null;
  private pendingFlush: Promise<void> = Promise.resolve();
  private lastPersistedData: DatabaseSchema | null = null;

  constructor() {
    this.data = createDefaultSchema();
  }

  public getStorageMode() {
    return this.storageMode;
  }

  private sanitizeLoadedSchema(rawSchema: DatabaseSchema): { schema: DatabaseSchema; changed: boolean } {
    let changed = false;

    const users = (rawSchema.users || []).map((u) => {
      const normalized: User = {
        ...u,
        status: u.status === 'blocked' ? 'blocked' : 'active',
        isDeleted: u.isDeleted === true,
        tokenVersion: typeof u.tokenVersion === 'number' ? u.tokenVersion : 1,
      };

      // Invalidate any legacy weak static-salt hashes (non-bcrypt) so hardcoded demo passwords never work
      if (normalized.passwordHash && !normalized.passwordHash.startsWith('$2')) {
        normalized.passwordHash = '';
        normalized.requiresPasswordSetup = true;
        changed = true;
      }

      if (!normalized.passwordHash && normalized.requiresPasswordSetup === undefined) {
        normalized.requiresPasswordSetup = true;
        changed = true;
      }

      return normalized;
    });

    const schema: DatabaseSchema = {
      users,
      physioProfiles: rawSchema.physioProfiles || [],
      patientProfiles: rawSchema.patientProfiles || [],
      services: rawSchema.services || structuredClone(DEFAULT_SERVICES),
      appointments: rawSchema.appointments || [],
      notifications: rawSchema.notifications || [],
      auditLogs: rawSchema.auditLogs || [],
      settings: rawSchema.settings || { ...DEFAULT_SETTINGS },
      revokedSessions: (rawSchema.revokedSessions || []).filter((s) => s.expiresAt > Date.now()),
      contactSubmissions: rawSchema.contactSubmissions || [],
    };

    return { schema, changed };
  }

  public async ensureReady(): Promise<void> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY.');
    }

    if (!this.readyPromise) {
      this.readyPromise = this.initSupabaseRest();
    }
    await this.readyPromise;
  }

  private async initSupabaseRest(): Promise<void> {
    const supabase = getSupabaseAdminClient();
    if (!supabase) throw new Error('Supabase admin client could not be initialized.');

    const readRows = async (table: string): Promise<Array<Record<string, unknown>>> => {
      const rows: Array<Record<string, unknown>> = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase.from(table).select('*').range(offset, offset + 999);
        if (error) throw new Error(`Supabase read failed for ${table}: ${error.message}`);
        const page = (data || []) as Array<Record<string, unknown>>;
        rows.push(...page);
        if (page.length < 1000) return rows;
      }
    };

    const [
      users,
      physioProfiles,
      patientProfiles,
      services,
      appointments,
      notifications,
      auditLogs,
      settings,
      revokedSessions,
      contactSubmissions,
    ] = await Promise.all([
      readRows('physioatlas_users'),
      readRows('physioatlas_physio_profiles'),
      readRows('physioatlas_patient_profiles'),
      readRows('physioatlas_services'),
      readRows('physioatlas_appointments'),
      readRows('physioatlas_notifications'),
      readRows('physioatlas_audit_logs'),
      readRows('physioatlas_settings'),
      readRows('physioatlas_revoked_sessions'),
      readRows('physioatlas_contact_submissions'),
    ]);

    const rowData = <T>(rows: Array<Record<string, unknown>>) =>
      rows.map((row) => row.data as T);
    const settingsData = settings.find((row) => row.id === 'main')?.data as ClinicSettings | undefined;
    const loaded: DatabaseSchema = {
      users: rowData<User>(users),
      physioProfiles: rowData<PhysiotherapistProfile>(physioProfiles),
      patientProfiles: rowData<PatientProfile>(patientProfiles),
      services: rowData<ServiceItem>(services),
      appointments: rowData<Appointment>(appointments),
      notifications: rowData<NotificationItem>(notifications),
      auditLogs: rowData<AuditLog>(auditLogs),
      settings: settingsData || { ...DEFAULT_SETTINGS },
      revokedSessions: revokedSessions
        .map((row): RevokedSession => ({
          jti: String(row.jti),
          expiresAt: Date.parse(String(row.expires_at)),
        }))
        .filter((session) => Number.isFinite(session.expiresAt)),
      contactSubmissions: rowData<ContactSubmission>(contactSubmissions),
    };
    const { schema } = this.sanitizeLoadedSchema(loaded);
    this.data = schema;
    await this.persistSupabaseRest(schema);
    this.storageMode = 'supabase-rest';
  }

  private async persistSupabaseRest(dataToSave: DatabaseSchema): Promise<void> {
    const supabase = getSupabaseAdminClient();
    if (!supabase) throw new Error('Supabase admin client is unavailable.');

    const previous = this.lastPersistedData;
    const writeTable = async (
      table: string,
      key: string,
      before: Array<Record<string, unknown>>,
      after: Array<Record<string, unknown>>
    ) => {
      const previousByKey = new Map(before.map((row) => [String(row[key]), row]));
      const changedRows = after.filter((row) => {
        const old = previousByKey.get(String(row[key]));
        return !old || JSON.stringify(old) !== JSON.stringify(row);
      });
      if (changedRows.length) {
        const { error } = await supabase
          .from(table)
          .upsert(changedRows as never, { onConflict: key });
        if (error) throw new Error(`Supabase write failed for ${table}: ${error.message}`);
      }
    };

    const previousRows = <T>(items: T[], map: (item: T) => Record<string, unknown>) => items.map(map);
    const currentRows = <T>(items: T[], map: (item: T) => Record<string, unknown>) => items.map(map);
    const old = previous || {
      ...createDefaultSchema(),
      services: [],
      settings: {
        name: '',
        email: '',
        phone: '',
        address: '',
        supportHours: '',
        cancellationNoticeHours: DEFAULT_SETTINGS.cancellationNoticeHours,
        timezone: DEFAULT_SETTINGS.timezone,
      },
    };
    const oldTables = {
      users: previousRows(old.users, (item) => ({
        id: item.id, email: item.email, role: item.role, status: item.status, data: item,
      })),
      physioProfiles: previousRows(old.physioProfiles, (item) => ({ user_id: item.userId, data: item })),
      patientProfiles: previousRows(old.patientProfiles, (item) => ({ user_id: item.userId, data: item })),
      services: previousRows(old.services, (item) => ({ id: item.id, slug: item.slug, data: item })),
      appointments: previousRows(old.appointments, (item) => ({
        id: item.id, reference_number: item.referenceNumber, patient_id: item.patientId,
        physiotherapist_id: item.physiotherapistId, service_id: item.serviceId,
        appointment_date: item.date, start_time: item.time, duration_minutes: item.durationMinutes,
        status: item.status, data: item,
      })),
      notifications: previousRows(old.notifications, (item) => ({ id: item.id, user_id: item.userId, data: item })),
      auditLogs: previousRows(old.auditLogs, (item) => ({ id: item.id, actor_id: item.actorId || null, data: item })),
      settings: [{ id: 'main', data: old.settings }],
      revokedSessions: previousRows(old.revokedSessions || [], (item) => ({
        jti: item.jti, expires_at: new Date(item.expiresAt).toISOString(),
      })),
      contactSubmissions: previousRows(old.contactSubmissions || [], (item) => ({
        id: item.id, ticket_id: item.ticketId, email: item.email, data: item,
      })),
    };
    const newTables = {
      users: currentRows(dataToSave.users, (item) => ({
        id: item.id, email: item.email, role: item.role, status: item.status, data: item,
      })),
      physioProfiles: currentRows(dataToSave.physioProfiles, (item) => ({ user_id: item.userId, data: item })),
      patientProfiles: currentRows(dataToSave.patientProfiles, (item) => ({ user_id: item.userId, data: item })),
      services: currentRows(dataToSave.services, (item) => ({ id: item.id, slug: item.slug, data: item })),
      appointments: currentRows(dataToSave.appointments, (item) => ({
        id: item.id, reference_number: item.referenceNumber, patient_id: item.patientId,
        physiotherapist_id: item.physiotherapistId, service_id: item.serviceId,
        appointment_date: item.date, start_time: item.time, duration_minutes: item.durationMinutes,
        status: item.status, data: item,
      })),
      notifications: currentRows(dataToSave.notifications, (item) => ({ id: item.id, user_id: item.userId, data: item })),
      auditLogs: currentRows(dataToSave.auditLogs, (item) => ({ id: item.id, actor_id: item.actorId || null, data: item })),
      settings: [{ id: 'main', data: dataToSave.settings }],
      revokedSessions: currentRows(dataToSave.revokedSessions || [], (item) => ({
        jti: item.jti, expires_at: new Date(item.expiresAt).toISOString(),
      })),
      contactSubmissions: currentRows(dataToSave.contactSubmissions || [], (item) => ({
        id: item.id, ticket_id: item.ticketId, email: item.email, data: item,
      })),
    };

    for (const [table, key, before, after] of [
      ['physioatlas_appointments', 'id', oldTables.appointments, newTables.appointments],
      ['physioatlas_notifications', 'id', oldTables.notifications, newTables.notifications],
      ['physioatlas_patient_profiles', 'user_id', oldTables.patientProfiles, newTables.patientProfiles],
      ['physioatlas_physio_profiles', 'user_id', oldTables.physioProfiles, newTables.physioProfiles],
      ['physioatlas_contact_submissions', 'id', oldTables.contactSubmissions, newTables.contactSubmissions],
      ['physioatlas_audit_logs', 'id', oldTables.auditLogs, newTables.auditLogs],
      ['physioatlas_revoked_sessions', 'jti', oldTables.revokedSessions, newTables.revokedSessions],
      ['physioatlas_services', 'id', oldTables.services, newTables.services],
      ['physioatlas_users', 'id', oldTables.users, newTables.users],
    ] as Array<[string, string, Array<Record<string, unknown>>, Array<Record<string, unknown>>]>) {
      const currentKeys = new Set(after.map((row) => String(row[key])));
      const removedKeys = before.map((row) => String(row[key])).filter((id) => !currentKeys.has(id));
      if (removedKeys.length) {
        const { error } = await supabase.from(table).delete().in(key, removedKeys);
        if (error) throw new Error(`Supabase delete failed for ${table}: ${error.message}`);
      }
    }

    for (const [table, key, before, after] of [
      ['physioatlas_users', 'id', oldTables.users, newTables.users],
      ['physioatlas_patient_profiles', 'user_id', oldTables.patientProfiles, newTables.patientProfiles],
      ['physioatlas_physio_profiles', 'user_id', oldTables.physioProfiles, newTables.physioProfiles],
      ['physioatlas_services', 'id', oldTables.services, newTables.services],
      ['physioatlas_appointments', 'id', oldTables.appointments, newTables.appointments],
      ['physioatlas_notifications', 'id', oldTables.notifications, newTables.notifications],
      ['physioatlas_audit_logs', 'id', oldTables.auditLogs, newTables.auditLogs],
      ['physioatlas_settings', 'id', oldTables.settings, newTables.settings],
      ['physioatlas_revoked_sessions', 'jti', oldTables.revokedSessions, newTables.revokedSessions],
      ['physioatlas_contact_submissions', 'id', oldTables.contactSubmissions, newTables.contactSubmissions],
    ] as Array<[string, string, Array<Record<string, unknown>>, Array<Record<string, unknown>>]>) {
      await writeTable(table, key, before, after);
    }

    this.lastPersistedData = structuredClone(dataToSave);
  }

  private save(dataToSave: DatabaseSchema = this.data) {
    const snapshot = structuredClone(dataToSave);
    this.pendingFlush = this.pendingFlush
      .catch(() => undefined)
      .then(() => this.persistSupabaseRest(snapshot));
  }

  public async flush(): Promise<void> {
    await this.pendingFlush;
  }

  // Session revocation helpers
  public revokeSession(jti: string, expiresAtMs: number) {
    if (!this.data.revokedSessions) this.data.revokedSessions = [];
    const now = Date.now();
    this.data.revokedSessions = this.data.revokedSessions.filter((s) => s.expiresAt > now);
    if (!this.data.revokedSessions.some((s) => s.jti === jti)) {
      this.data.revokedSessions.push({ jti, expiresAt: expiresAtMs });
      this.save();
    }
  }

  public async getPersistedAuthState(
    userId: string,
    jti: string
  ): Promise<{ user: User | null; sessionRevoked: boolean }> {
    const supabase = getSupabaseAdminClient();
    if (!supabase) throw new Error('Supabase admin client is unavailable.');

    const [userResult, sessionResult] = await Promise.all([
      supabase
        .from('physioatlas_users')
        .select('data')
        .eq('id', userId)
        .maybeSingle(),
      supabase
        .from('physioatlas_revoked_sessions')
        .select('expires_at')
        .eq('jti', jti)
        .maybeSingle(),
    ]);

    if (userResult.error) {
      throw new Error(`Supabase auth user lookup failed: ${userResult.error.message}`);
    }
    if (sessionResult.error) {
      throw new Error(`Supabase session revocation lookup failed: ${sessionResult.error.message}`);
    }

    const user = userResult.data?.data as User | undefined;
    if (user && user.id === userId) {
      const cachedIndex = this.data.users.findIndex((cachedUser) => cachedUser.id === userId);
      if (cachedIndex === -1) {
        this.data.users.push(structuredClone(user));
      } else {
        this.data.users[cachedIndex] = structuredClone(user);
      }
    }

    const revokedExpiresAt = sessionResult.data?.expires_at;
    const revokedExpiration = typeof revokedExpiresAt === 'string'
      ? Date.parse(revokedExpiresAt)
      : Number.NaN;

    return {
      user: user?.id === userId ? user : null,
      sessionRevoked:
        typeof revokedExpiresAt === 'string' &&
        (!Number.isFinite(revokedExpiration) || revokedExpiration > Date.now()),
    };
  }

  // User queries
  public getUsers() {
    return this.data.users;
  }

  public getUserByEmail(email: string) {
    return this.data.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  }

  public getUserById(id: string) {
    return this.data.users.find((u) => u.id === id);
  }

  public isAdminSetupRequired(): boolean {
    const admins = this.data.users.filter((u) => u.role === 'admin' && u.status === 'active');
    if (admins.length === 0) return true;
    return admins.some((a) => !a.passwordHash || a.requiresPasswordSetup === true);
  }

  public setupPrimaryAdmin(passwordHash: string, customEmail?: string, customName?: string): User {
    let admin = this.data.users.find((u) => u.role === 'admin');
    const now = new Date().toISOString();

    if (!admin) {
      admin = {
        id: `usr-${crypto.randomUUID()}`,
        email: (customEmail || '').trim().toLowerCase(),
        passwordHash,
        requiresPasswordSetup: false,
        role: 'admin',
        status: 'active',
        tokenVersion: 1,
        name: customName || 'Clinic Administrator',
        phone: '',
        createdAt: now,
        updatedAt: now,
      };
      this.data.users.push(admin);
    } else {
      if (customEmail && customEmail.trim()) {
        admin.email = customEmail.trim().toLowerCase();
      }
      if (customName && customName.trim()) {
        admin.name = customName.trim();
      }
      admin.passwordHash = passwordHash;
      admin.requiresPasswordSetup = false;
      admin.status = 'active';
      admin.tokenVersion = (admin.tokenVersion || 1) + 1;
      admin.updatedAt = now;
    }

    this.addAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: 'ADMIN_INITIAL_CREDENTIAL_SETUP',
      resource: `User ${admin.id}`,
      details: 'Primary administrator credentials claimed and secured with bcrypt.',
    });

    this.save();
    return admin;
  }

  public createUser(
    userData: Omit<User, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'tokenVersion'> & {
      status?: 'active' | 'blocked';
      tokenVersion?: number;
    }
  ) {
    const newUser: User = {
      ...userData,
      email: userData.email.trim().toLowerCase(),
      status: userData.status || 'active',
      tokenVersion: userData.tokenVersion || 1,
      id: `usr-${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.data.users.push(newUser);

    if (newUser.role === 'patient') {
      this.data.patientProfiles.push({
        userId: newUser.id,
        emailNotifications: true,
        smsNotifications: false,
      });
    }

    this.addAuditLog({
      actorId: newUser.id,
      actorEmail: newUser.email,
      action: 'USER_REGISTER',
      resource: `User ${newUser.id}`,
      details: `Registered account with role: ${newUser.role}`,
    });

    this.save();
    return newUser;
  }

  public setUserPassword(id: string, newPasswordHash: string, actorId?: string, actorEmail?: string) {
    const user = this.getUserById(id);
    if (!user) return null;

    user.passwordHash = newPasswordHash;
    user.requiresPasswordSetup = false;
    user.resetTokenHash = undefined;
    user.resetTokenExpiresAt = undefined;
    user.tokenVersion = (user.tokenVersion || 1) + 1;
    user.updatedAt = new Date().toISOString();

    this.addAuditLog({
      actorId: actorId || user.id,
      actorEmail: actorEmail || user.email,
      action: 'USER_PASSWORD_UPDATED',
      resource: `User ${user.id}`,
      details: 'Account password updated and prior sessions invalidated.',
    });

    this.save();
    return user;
  }

  public setResetToken(email: string, tokenHash: string, expiresAtIso: string) {
    const user = this.getUserByEmail(email);
    if (!user || user.status === 'blocked' || user.isDeleted) return null;

    user.resetTokenHash = tokenHash;
    user.resetTokenExpiresAt = expiresAtIso;
    user.updatedAt = new Date().toISOString();
    this.save();
    return user;
  }

  public updateUserAdmin(
    id: string,
    updates: {
      name?: string;
      phone?: string;
      status?: 'active' | 'blocked';
      role?: 'patient' | 'physiotherapist' | 'admin';
    },
    actorId?: string,
    actorEmail?: string
  ) {
    const user = this.getUserById(id);
    if (!user) return null;
    if (user.isDeleted && updates.status === 'active') return null;

    const changes: string[] = [];
    if (updates.name && updates.name.trim()) {
      user.name = updates.name.trim();
      changes.push('name');
    }
    if (updates.phone !== undefined) {
      user.phone = updates.phone.trim();
      changes.push('phone');
    }
    if (updates.status && (updates.status === 'active' || updates.status === 'blocked')) {
      user.status = updates.status;
      if (updates.status === 'blocked') {
        user.tokenVersion = (user.tokenVersion || 1) + 1;
      }
      changes.push(`status=${updates.status}`);
    }
    if (updates.role && ['patient', 'physiotherapist', 'admin'].includes(updates.role)) {
      if (user.role !== updates.role) {
        changes.push(`role=${user.role}->${updates.role}`);
        user.role = updates.role;
        user.tokenVersion = (user.tokenVersion || 1) + 1;
      }
      if (
        updates.role === 'physiotherapist' &&
        !this.data.physioProfiles.some((p) => p.userId === id)
      ) {
        this.data.physioProfiles.push({
          userId: user.id,
          title: '',
          bio: '',
          licenseNumber: '',
          specialties: [],
          experienceYears: 0,
          education: '',
          rating: 0,
          photoUrl: '',
          schedule: {
            workDays: [],
            startTime: '',
            endTime: '',
            breakStart: '',
            breakEnd: '',
          },
        });
      }
    }

    user.updatedAt = new Date().toISOString();

    this.addAuditLog({
      actorId,
      actorEmail,
      action: 'ADMIN_UPDATE_USER',
      resource: `User ${id} (${user.name})`,
      details: `Updated fields: ${changes.join(', ') || 'none'}`,
    });

    this.save();
    return user;
  }

  public updateUserRole(
    id: string,
    newRole: 'patient' | 'physiotherapist' | 'admin',
    actorId?: string,
    actorEmail?: string
  ) {
    return this.updateUserAdmin(id, { role: newRole }, actorId, actorEmail);
  }

  public deleteUser(id: string, actorId?: string, actorEmail?: string) {
    const userIndex = this.data.users.findIndex((u) => u.id === id);
    if (userIndex === -1) return false;
    const user = this.data.users[userIndex];

    this.data.users.splice(userIndex, 1);
    const physioIdx = this.data.physioProfiles.findIndex((p) => p.userId === id);
    if (physioIdx !== -1) this.data.physioProfiles.splice(physioIdx, 1);
    const patIdx = this.data.patientProfiles.findIndex((p) => p.userId === id);
    if (patIdx !== -1) this.data.patientProfiles.splice(patIdx, 1);

    this.addAuditLog({
      actorId,
      actorEmail,
      action: 'ADMIN_DELETE_USER',
      resource: `User ${id} (${user.name})`,
      details: 'User account deleted by admin',
    });

    this.save();
    return true;
  }

  // Physio queries
  public getPhysiotherapists(includeBlocked = false) {
    return this.data.users
      .filter((u) => u.role === 'physiotherapist' && (includeBlocked || (u.status !== 'blocked' && !u.isDeleted)))
      .map((u) => {
        const profile = this.data.physioProfiles.find((p) => p.userId === u.id);
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          status: u.status,
          isDeleted: Boolean(u.isDeleted),
          title: profile?.title || 'Physiotherapist',
          bio: profile?.bio || '',
          licenseNumber: profile?.licenseNumber || '',
          specialties: profile?.specialties || [],
          experienceYears: profile?.experienceYears || 0,
          education: profile?.education || '',
          rating: profile?.rating || 0,
          photoUrl: profile?.photoUrl || '',
          schedule: profile?.schedule || {
            workDays: [],
            startTime: '',
            endTime: '',
            breakStart: '',
            breakEnd: '',
          },
        };
      });
  }

  public getPhysiotherapistById(id: string, includeBlocked = false) {
    return this.getPhysiotherapists(includeBlocked).find((p) => p.id === id);
  }

  public createPhysiotherapist(data: {
    name: string;
    email: string;
    passwordHash?: string;
    phone?: string;
    title: string;
    bio: string;
    licenseNumber: string;
    specialties: string[];
    experienceYears: number;
    education: string;
    rating?: number;
    photoUrl?: string;
    schedule?: {
      workDays: number[];
      startTime: string;
      endTime: string;
      breakStart: string;
      breakEnd: string;
    };
    actorId?: string;
    actorEmail?: string;
  }) {
    const user = this.createUser({
      name: data.name,
      email: data.email,
      phone: data.phone || '',
      passwordHash: data.passwordHash || '',
      requiresPasswordSetup: !data.passwordHash,
      role: 'physiotherapist',
    });

    const profile: PhysiotherapistProfile = {
      userId: user.id,
      title: data.title,
      bio: data.bio,
      licenseNumber: data.licenseNumber,
      specialties: data.specialties,
      experienceYears: Math.max(0, Number(data.experienceYears) || 0),
      education: data.education,
      rating: Math.max(0, Number(data.rating) || 0),
      photoUrl: data.photoUrl || '',
      schedule: data.schedule || {
        workDays: [],
        startTime: '',
        endTime: '',
        breakStart: '',
        breakEnd: '',
      },
    };

    this.data.physioProfiles.push(profile);

    this.addAuditLog({
      actorId: data.actorId,
      actorEmail: data.actorEmail,
      action: 'ADMIN_CREATE_PHYSIOTHERAPIST',
      resource: `Physiotherapist ${user.id} (${data.name})`,
      details: `License: ${data.licenseNumber}, Experience: ${profile.experienceYears}y`,
    });

    this.save();
    return this.getPhysiotherapistById(user.id);
  }

  public updatePhysiotherapist(
    id: string,
    updates: Partial<{
      name: string;
      email: string;
      phone: string;
      title: string;
      bio: string;
      licenseNumber: string;
      specialties: string[];
      experienceYears: number;
      education: string;
      rating: number;
      photoUrl: string;
      schedule: {
        workDays: number[];
        startTime: string;
        endTime: string;
        breakStart: string;
        breakEnd: string;
      };
    }>,
    actorId?: string,
    actorEmail?: string
  ) {
    const user = this.data.users.find((u) => u.id === id);
    if (!user || user.role !== 'physiotherapist') return null;

    const updatedFields: string[] = [];
    if (updates.name) user.name = updates.name.trim();
    if (updates.name) updatedFields.push('name');
    if (updates.email) {
      user.email = updates.email.trim().toLowerCase();
      updatedFields.push('email');
    }
    if (updates.phone !== undefined) {
      user.phone = updates.phone.trim();
      updatedFields.push('phone');
    }
    user.updatedAt = new Date().toISOString();

    let profile = this.data.physioProfiles.find((p) => p.userId === id);
    if (!profile) {
      profile = {
        userId: id,
        title: updates.title || '',
        bio: updates.bio || '',
        licenseNumber: updates.licenseNumber || '',
        specialties: updates.specialties || [],
        experienceYears: updates.experienceYears || 0,
        education: updates.education || '',
        rating: updates.rating || 0,
        photoUrl: updates.photoUrl || '',
        schedule: updates.schedule || {
          workDays: [],
          startTime: '',
          endTime: '',
          breakStart: '',
          breakEnd: '',
        },
      };
      this.data.physioProfiles.push(profile);
      updatedFields.push('profile');
    } else {
      if (updates.title !== undefined) {
        profile.title = updates.title;
        updatedFields.push('title');
      }
      if (updates.bio !== undefined) {
        profile.bio = updates.bio;
        updatedFields.push('bio');
      }
      if (updates.licenseNumber !== undefined) {
        profile.licenseNumber = updates.licenseNumber;
        updatedFields.push('licenseNumber');
      }
      if (Array.isArray(updates.specialties)) {
        profile.specialties = updates.specialties;
        updatedFields.push('specialties');
      }
      if (updates.experienceYears !== undefined) {
        profile.experienceYears = Number(updates.experienceYears);
        updatedFields.push('experienceYears');
      }
      if (updates.education !== undefined) {
        profile.education = updates.education;
        updatedFields.push('education');
      }
      if (updates.rating !== undefined) {
        profile.rating = Number(updates.rating);
        updatedFields.push('rating');
      }
      if (updates.photoUrl !== undefined) {
        profile.photoUrl = updates.photoUrl;
        updatedFields.push('photoUrl');
      }
      if (updates.schedule !== undefined) {
        profile.schedule = updates.schedule;
        updatedFields.push('schedule');
      }
    }

    this.addAuditLog({
      actorId,
      actorEmail,
      action: 'ADMIN_UPDATE_PHYSIOTHERAPIST',
      resource: `Physiotherapist ${id} (${user.name})`,
      details: `Updated clinician fields: ${updatedFields.join(', ') || 'none'}.`,
    });

    this.save();
    return this.getPhysiotherapistById(id, true);
  }

  public deletePhysiotherapist(id: string, actorId?: string, actorEmail?: string) {
    const user = this.data.users.find((u) => u.id === id && u.role === 'physiotherapist');
    if (!user) return { deleted: false, reason: 'not_found' as const };
    if (user.isDeleted) return { deleted: false, reason: 'already_deleted' as const };

    const hasActiveAppts = this.data.appointments.some(
      (a) => a.physiotherapistId === id && (a.status === 'pending' || a.status === 'confirmed')
    );
    if (hasActiveAppts) {
      return { deleted: false, reason: 'has_active_appointments' as const };
    }

    user.isDeleted = true;
    user.statusBeforeDeletion = user.status;
    user.status = 'blocked';
    user.tokenVersion = (user.tokenVersion || 1) + 1;
    user.updatedAt = new Date().toISOString();

    this.addAuditLog({
      actorId,
      actorEmail,
      action: 'ADMIN_DELETE_PHYSIOTHERAPIST',
      resource: `Physiotherapist ${id} (${user.name})`,
      details: 'Clinician marked deleted (isDeleted=true, status=blocked); account/profile data retained and active sessions invalidated.',
    });

    this.save();
    return { deleted: true as const };
  }

  public restorePhysiotherapist(id: string, actorId?: string, actorEmail?: string) {
    const user = this.data.users.find((candidate) =>
      candidate.id === id && candidate.role === 'physiotherapist' && candidate.isDeleted
    );
    if (!user) return null;

    user.isDeleted = false;
    user.status = user.statusBeforeDeletion || 'active';
    user.statusBeforeDeletion = undefined;
    user.tokenVersion = (user.tokenVersion || 1) + 1;
    user.updatedAt = new Date().toISOString();

    this.addAuditLog({
      actorId,
      actorEmail,
      action: 'ADMIN_RESTORE_PHYSIOTHERAPIST',
      resource: `Physiotherapist ${id} (${user.name})`,
      details: 'Clinician restored (isDeleted=false, status=active); new sign-in required.',
    });

    this.save();
    return this.getPhysiotherapistById(id, true);
  }

  // Services queries
  public getServices() {
    return this.data.services;
  }

  public getServiceBySlug(slug: string) {
    return this.data.services.find((s) => s.slug === slug);
  }

  public getServiceById(id: string) {
    return this.data.services.find((s) => s.id === id);
  }

  public createService(data: {
    name: string;
    category: string;
    shortDescription: string;
    fullDescription?: string;
    whoMayBenefit?: string[];
    consultationInvolves?: string[];
    durationMinutes: number;
    safetyNotice?: string;
    iconName?: string;
    isPopular?: boolean;
    imageUrl?: string;
    actorId?: string;
    actorEmail?: string;
  }) {
    let slug = data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    if (!slug) slug = `service-${crypto.randomBytes(3).toString('hex')}`;
    if (this.data.services.some((s) => s.slug === slug)) {
      slug = `${slug}-${Math.floor(100 + Math.random() * 900)}`;
    }

    const newService: ServiceItem = {
      id: `srv-${crypto.randomUUID()}`,
      slug,
      name: data.name,
      category: data.category,
      shortDescription: data.shortDescription,
      fullDescription: data.fullDescription || data.shortDescription || '',
      whoMayBenefit: data.whoMayBenefit || [],
      consultationInvolves: data.consultationInvolves || [],
      durationMinutes: Math.min(180, Math.max(15, Number(data.durationMinutes))),
      safetyNotice: data.safetyNotice || '',
      iconName: data.iconName || 'Activity',
      isPopular: Boolean(data.isPopular),
      imageUrl: data.imageUrl || '',
    };

    this.data.services.push(newService);

    this.addAuditLog({
      actorId: data.actorId,
      actorEmail: data.actorEmail,
      action: 'ADMIN_CREATE_SERVICE',
      resource: `Service ${newService.id} (${newService.name})`,
      details: `Created new service under category: ${newService.category}`,
    });

    this.save();
    return newService;
  }

  public updateService(
    id: string,
    data: Partial<Omit<ServiceItem, 'id'>>,
    actorId?: string,
    actorEmail?: string
  ) {
    const service = this.getServiceById(id);
    if (!service) return null;

    if (typeof data.name === 'string' && data.name.trim()) {
      service.name = data.name.trim();
      let candidateSlug = service.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      if (candidateSlug && !this.data.services.some((s) => s.id !== id && s.slug === candidateSlug)) {
        service.slug = candidateSlug;
      }
    }
    if (typeof data.category === 'string') service.category = data.category;
    if (typeof data.shortDescription === 'string') service.shortDescription = data.shortDescription;
    if (typeof data.fullDescription === 'string') service.fullDescription = data.fullDescription;
    if (Array.isArray(data.whoMayBenefit)) service.whoMayBenefit = data.whoMayBenefit;
    if (Array.isArray(data.consultationInvolves)) service.consultationInvolves = data.consultationInvolves;
    if (typeof data.durationMinutes === 'number' && Number.isFinite(data.durationMinutes)) {
      service.durationMinutes = Math.min(180, Math.max(15, data.durationMinutes));
    }
    if (typeof data.safetyNotice === 'string') service.safetyNotice = data.safetyNotice;
    if (typeof data.iconName === 'string') service.iconName = data.iconName;
    if (typeof data.isPopular === 'boolean') service.isPopular = data.isPopular;
    if (typeof data.imageUrl === 'string') service.imageUrl = data.imageUrl;

    this.addAuditLog({
      actorId,
      actorEmail,
      action: 'ADMIN_UPDATE_SERVICE',
      resource: `Service ${id} (${service.name})`,
      details: 'Service clinical information updated',
    });

    this.save();
    return service;
  }

  public deleteService(id: string, actorId?: string, actorEmail?: string) {
    const index = this.data.services.findIndex((s) => s.id === id);
    if (index === -1) return false;
    const name = this.data.services[index].name;

    this.data.services.splice(index, 1);

    this.addAuditLog({
      actorId,
      actorEmail,
      action: 'ADMIN_DELETE_SERVICE',
      resource: `Service ${id} (${name})`,
      details: 'Service removed from clinical catalog by administrator',
    });

    this.save();
    return true;
  }

  // Appointments queries
  public getAppointments() {
    return this.data.appointments;
  }

  public getAppointmentById(id: string) {
    return this.data.appointments.find((a) => a.id === id);
  }

  public getAppointmentsForUser(userId: string, role: string) {
    if (role === 'admin') {
      return this.data.appointments;
    }
    if (role === 'physiotherapist') {
      return this.data.appointments.filter((a) => a.physiotherapistId === userId);
    }
    return this.data.appointments.filter((a) => a.patientId === userId);
  }

  public createAppointment(apptData: Omit<Appointment, 'id' | 'createdAt' | 'updatedAt'>) {
    const newAppt: Appointment = {
      ...apptData,
      id: `apt-${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.data.appointments.unshift(newAppt);

    this.addNotification({
      userId: newAppt.patientId,
      title: 'Appointment Request Submitted',
      message: `Your appointment (${newAppt.referenceNumber}) for ${newAppt.serviceName} on ${newAppt.date} at ${newAppt.time} has been registered.`,
      type: 'booking',
    });

    this.addNotification({
      userId: newAppt.physiotherapistId,
      title: 'New Consultation Request',
      message: `${newAppt.patientName} booked a ${newAppt.serviceName} session on ${newAppt.date} at ${newAppt.time}.`,
      type: 'booking',
    });

    this.addAuditLog({
      actorId: newAppt.patientId,
      actorEmail: newAppt.patientEmail,
      action: 'APPOINTMENT_CREATE',
      resource: `Appointment ${newAppt.referenceNumber}`,
      details: `${newAppt.serviceName} on ${newAppt.date} at ${newAppt.time} with ${newAppt.physiotherapistName}`,
    });

    this.save();
    return newAppt;
  }

  public updateAppointmentStatus(
    id: string,
    status: Appointment['status'],
    actorId?: string,
    actorEmail?: string,
    reason?: string
  ) {
    const appt = this.getAppointmentById(id);
    if (!appt) return null;

    appt.status = status;
    if (reason) {
      appt.cancellationReason = reason;
    }
    appt.updatedAt = new Date().toISOString();

    this.addNotification({
      userId: appt.patientId,
      title: `Appointment ${status.toUpperCase()}`,
      message: `Your appointment (${appt.referenceNumber}) has been updated to: ${status}.`,
      type: status === 'cancelled' ? 'cancellation' : 'system',
    });

    this.addAuditLog({
      actorId,
      actorEmail,
      action: `APPOINTMENT_${status.toUpperCase()}`,
      resource: `Appointment ${appt.referenceNumber}`,
      details: reason ? `Reason: ${reason}` : undefined,
    });

    this.save();
    return appt;
  }

  public reassignAppointment(
    id: string,
    newPhysioId: string,
    actorId?: string,
    actorEmail?: string
  ) {
    const appt = this.getAppointmentById(id);
    if (!appt) return null;
    const physio = this.getPhysiotherapistById(newPhysioId);
    if (!physio) return null;

    const oldPhysio = appt.physiotherapistName;
    appt.physiotherapistId = physio.id;
    appt.physiotherapistName = physio.name;
    appt.updatedAt = new Date().toISOString();

    this.addNotification({
      userId: physio.id,
      title: 'Consultation Re-assigned',
      message: `Appointment (${appt.referenceNumber}) for ${appt.patientName} has been assigned to you by administrator.`,
      type: 'booking',
    });

    this.addAuditLog({
      actorId,
      actorEmail,
      action: 'ADMIN_REASSIGN_APPOINTMENT',
      resource: `Appointment ${appt.referenceNumber}`,
      details: `Reassigned from ${oldPhysio} to ${physio.name}`,
    });

    this.save();
    return appt;
  }

  public updateClinicalNotes(id: string, clinicalNotes: string, actorId?: string, actorEmail?: string) {
    const appt = this.getAppointmentById(id);
    if (!appt) return null;

    appt.clinicalNotes = clinicalNotes;
    appt.updatedAt = new Date().toISOString();

    this.addAuditLog({
      actorId,
      actorEmail,
      action: 'APPOINTMENT_CLINICAL_NOTES_UPDATE',
      resource: `Appointment ${appt.referenceNumber}`,
      details: 'Physiotherapist updated private clinical rehabilitation notes',
    });

    this.save();
    return appt;
  }

  public rescheduleAppointment(
    id: string,
    newDate: string,
    newTime: string,
    actorId?: string,
    actorEmail?: string
  ) {
    const appt = this.getAppointmentById(id);
    if (!appt) return null;

    const oldDate = appt.date;
    const oldTime = appt.time;
    appt.date = newDate;
    appt.time = newTime;
    appt.updatedAt = new Date().toISOString();

    this.addNotification({
      userId: appt.patientId,
      title: 'Appointment Rescheduled',
      message: `Your session was rescheduled from ${oldDate} ${oldTime} to ${newDate} ${newTime}.`,
      type: 'booking',
    });

    this.addNotification({
      userId: appt.physiotherapistId,
      title: 'Schedule Change Notification',
      message: `Patient ${appt.patientName} rescheduled session ${appt.referenceNumber} to ${newDate} at ${newTime}.`,
      type: 'booking',
    });

    this.addAuditLog({
      actorId,
      actorEmail,
      action: 'APPOINTMENT_RESCHEDULE',
      resource: `Appointment ${appt.referenceNumber}`,
      details: `Moved from ${oldDate} ${oldTime} to ${newDate} ${newTime}`,
    });

    this.save();
    return appt;
  }

  // Notifications
  public getNotificationsForUser(userId: string) {
    return this.data.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public markNotificationAsRead(id: string, userId: string) {
    const notif = this.data.notifications.find((n) => n.id === id && n.userId === userId);
    if (notif) {
      notif.read = true;
      this.save();
    }
    return notif;
  }

  public markAllNotificationsAsRead(userId: string) {
    this.data.notifications
      .filter((n) => n.userId === userId)
      .forEach((n) => (n.read = true));
    this.save();
  }

  public addNotification(notifData: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>) {
    const newNotif: NotificationItem = {
      ...notifData,
      id: `notif-${crypto.randomUUID()}`,
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.data.notifications.unshift(newNotif);
    this.save();
    return newNotif;
  }

  public addContactSubmission(entry: Omit<ContactSubmission, 'id' | 'createdAt'>) {
    if (!this.data.contactSubmissions) this.data.contactSubmissions = [];
    const record: ContactSubmission = {
      ...entry,
      id: `cnt-${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
    };
    this.data.contactSubmissions.unshift(record);
    if (this.data.contactSubmissions.length > 500) {
      this.data.contactSubmissions = this.data.contactSubmissions.slice(0, 500);
    }
    this.save();
    return record;
  }

  public getContactSubmissions() {
    return this.data.contactSubmissions || [];
  }

  // Audit logs & Settings
  public addAuditLog(log: Omit<AuditLog, 'id' | 'timestamp'>) {
    const newLog: AuditLog = {
      ...log,
      id: `aud-${crypto.randomUUID()}`,
      timestamp: new Date().toISOString(),
    };
    this.data.auditLogs.unshift(newLog);
    if (this.data.auditLogs.length > 200) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 200);
    }
    this.save();
    return newLog;
  }

  public getAuditLogs() {
    return this.data.auditLogs;
  }

  public getSettings() {
    return this.data.settings;
  }

  public updateSettings(updates: Partial<ClinicSettings>, actorId?: string, actorEmail?: string) {
    if (typeof updates.name === 'string' && updates.name.trim()) {
      this.data.settings.name = updates.name.trim();
    }
    if (typeof updates.email === 'string' && updates.email.trim()) {
      this.data.settings.email = updates.email.trim();
    }
    if (typeof updates.phone === 'string' && updates.phone.trim()) {
      this.data.settings.phone = updates.phone.trim();
    }
    if (typeof updates.address === 'string' && updates.address.trim()) {
      this.data.settings.address = updates.address.trim();
    }
    if (typeof updates.supportHours === 'string' && updates.supportHours.trim()) {
      this.data.settings.supportHours = updates.supportHours.trim();
    }
    if (typeof updates.timezone === 'string' && updates.timezone.trim()) {
      this.data.settings.timezone = updates.timezone.trim();
    }
    if (
      typeof updates.cancellationNoticeHours === 'number' &&
      Number.isFinite(updates.cancellationNoticeHours)
    ) {
      this.data.settings.cancellationNoticeHours = Math.min(
        168,
        Math.max(1, Math.round(updates.cancellationNoticeHours))
      );
    }

    if (actorId || actorEmail) {
      this.addAuditLog({
        actorId,
        actorEmail,
        action: 'ADMIN_UPDATE_SETTINGS',
        resource: 'ClinicSettings',
        details: 'Clinic operational configuration updated',
      });
    }

    this.save();
    return this.data.settings;
  }

  public getAdminStats() {
    const totalPatients = this.data.users.filter((u) => u.role === 'patient').length;
    const totalPhysios = this.data.users.filter(
      (u) => u.role === 'physiotherapist' && !u.isDeleted && u.status === 'active'
    ).length;
    const totalAppointments = this.data.appointments.length;
    const pendingAppointments = this.data.appointments.filter((a) => a.status === 'pending').length;
    const confirmedAppointments = this.data.appointments.filter((a) => a.status === 'confirmed').length;
    const completedAppointments = this.data.appointments.filter((a) => a.status === 'completed').length;
    const cancelledAppointments = this.data.appointments.filter((a) => a.status === 'cancelled').length;
    const noShowAppointments = this.data.appointments.filter((a) => a.status === 'no-show').length;

    return {
      totalPatients,
      totalPhysios,
      totalAppointments,
      pendingAppointments,
      confirmedAppointments,
      completedAppointments,
      cancelledAppointments,
      noShowAppointments,
    };
  }
}

export const db = new DatabaseStore();
