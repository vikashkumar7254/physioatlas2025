import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

// The session secret must be shared across serverless instances in production.
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

export function getSessionSecret(): string {
  return process.env.SESSION_SECRET || EPHEMERAL_SESSION_SECRET;
}

export const SESSION_COOKIE_NAME = 'pa_session';
export const CSRF_COOKIE_NAME = 'pa_csrf';
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface SessionTokenPayload {
  jti: string;
  sub: string;
  role: 'patient' | 'physiotherapist' | 'admin';
  ver: number;
  iat: number;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function signHmac(data: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url');
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signSessionToken(user: {
  id: string;
  role: 'patient' | 'physiotherapist' | 'admin';
  tokenVersion?: number;
}): { token: string; payload: SessionTokenPayload } {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionTokenPayload = {
    jti: crypto.randomUUID(),
    sub: user.id,
    role: user.role,
    ver: user.tokenVersion ?? 1,
    iat: now,
    exp: now + Math.floor(SESSION_TTL_MS / 1000),
  };

  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const signature = signHmac(`${header}.${body}`, getSessionSecret());

  return { token: `${header}.${body}.${signature}`, payload };
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    const expected = signHmac(`${header}.${body}`, getSessionSecret());
    if (!safeEqualStrings(signature, expected)) return null;

    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as SessionTokenPayload;
    if (!payload?.sub || !payload?.jti || !payload?.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function timingSafeSecretMatch(provided: string, expected: string): boolean {
  return safeEqualStrings(provided, expected);
}

// --- Password Strength & Input Validation ---

export function validatePasswordStrength(password: string): { valid: boolean; error?: string } {
  if (typeof password !== 'string') {
    return { valid: false, error: 'Password must be a string.' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password cannot exceed 128 characters.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one uppercase letter.' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one lowercase letter.' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one number.' };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one special character (e.g. !@#$%).' };
  }
  return { valid: true };
}

export const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
export const PHONE_REGEX = /^[0-9+\-()\s.]{7,24}$/;

export function isValidEmail(email: unknown): email is string {
  return typeof email === 'string' && email.trim().length <= 254 && EMAIL_REGEX.test(email.trim());
}

export function isValidPhone(phone: unknown): boolean {
  if (phone === undefined || phone === null || phone === '') return true;
  return typeof phone === 'string' && PHONE_REGEX.test(phone.trim());
}

export function sanitizeText(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function isSafeImageUrl(url: unknown): boolean {
  if (url === undefined || url === null || url === '') return true;
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length > 2_500_000) return false; // max ~2.5MB base64 data URI
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// --- Cookie Helpers ---

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const cookies: Record<string, string> = {};
  if (!header) return cookies;

  for (const part of header.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawVal = part.slice(eqIndex + 1).trim();
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

function isSecureRequest(req: Request): boolean {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return req.secure || forwardedProto === 'https' || process.env.VERCEL === '1';
}

function appendSetCookie(res: Response, cookieStr: string) {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', [cookieStr]);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieStr]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieStr]);
  }
}

function buildCookieString(
  name: string,
  value: string,
  options: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: 'Lax' | 'None' | 'Strict';
    maxAgeSeconds: number;
    partitioned?: boolean;
  }
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${options.maxAgeSeconds}`,
    `SameSite=${options.sameSite}`,
  ];
  if (options.httpOnly) parts.push('HttpOnly');
  if (options.secure) parts.push('Secure');
  if (options.partitioned && options.secure && options.sameSite === 'None') {
    parts.push('Partitioned');
  }
  return parts.join('; ');
}

export function setAuthCookies(req: Request, res: Response, sessionToken: string, existingCsrf?: string) {
  const secure = isSecureRequest(req);
  const sameSite: 'None' | 'Lax' = secure ? 'None' : 'Lax';
  const maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000);
  const csrfToken = existingCsrf || crypto.randomBytes(24).toString('hex');

  appendSetCookie(
    res,
    buildCookieString(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure,
      sameSite,
      maxAgeSeconds,
      partitioned: secure,
    })
  );
  appendSetCookie(
    res,
    buildCookieString(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure,
      sameSite,
      maxAgeSeconds,
      partitioned: secure,
    })
  );
}

export function ensureCsrfCookie(req: Request, res: Response): string {
  const cookies = parseCookies(req);
  if (cookies[CSRF_COOKIE_NAME]) {
    return cookies[CSRF_COOKIE_NAME];
  }
  const secure = isSecureRequest(req);
  const sameSite: 'None' | 'Lax' = secure ? 'None' : 'Lax';
  const csrfToken = crypto.randomBytes(24).toString('hex');
  appendSetCookie(
    res,
    buildCookieString(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure,
      sameSite,
      maxAgeSeconds: Math.floor(SESSION_TTL_MS / 1000),
      partitioned: secure,
    })
  );
  return csrfToken;
}

export function clearAuthCookies(req: Request, res: Response) {
  const secure = isSecureRequest(req);
  const sameSite: 'None' | 'Lax' = secure ? 'None' : 'Lax';

  appendSetCookie(
    res,
    buildCookieString(SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      secure,
      sameSite,
      maxAgeSeconds: 0,
      partitioned: secure,
    })
  );
  appendSetCookie(
    res,
    buildCookieString(CSRF_COOKIE_NAME, '', {
      httpOnly: false,
      secure,
      sameSite,
      maxAgeSeconds: 0,
      partitioned: secure,
    })
  );
}

// --- Security Headers, CORS, CSRF, Rate Limiting ---

export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Permissions-Policy', 'geolocation=(), payment=(), usb=(), camera=(self), microphone=(self)');

  if (isSecureRequest(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https:",
    "frame-ancestors 'self' https://aistudio.google.com https://*.aistudio.google.com https://*.googleusercontent.com",
  ].join('; ');

  res.setHeader('Content-Security-Policy', csp);
  next();
}

function getAllowedOrigins(req: Request): Set<string> {
  const allowed = new Set<string>();

  const envOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  for (const o of envOrigins) allowed.add(o);

  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    allowed.add(process.env.APP_URL.trim().replace(/\/+$/, ''));
  }
  if (process.env.VERCEL_URL) {
    allowed.add(`https://${process.env.VERCEL_URL.trim()}`);
  }

  const host = req.headers.host;
  if (host) {
    const proto = isSecureRequest(req) ? 'https' : 'http';
    allowed.add(`${proto}://${host}`);
  }

  if (process.env.NODE_ENV !== 'production') {
    allowed.add('http://localhost:3000');
    allowed.add('http://127.0.0.1:3000');
  }

  return allowed;
}

export function corsMiddleware(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  if (!origin) {
    if (req.method === 'OPTIONS') return res.status(204).end();
    return next();
  }

  const normalizedOrigin = origin.replace(/\/+$/, '');
  const allowed = getAllowedOrigins(req);

  if (allowed.has(normalizedOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token, X-Requested-With');

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    return next();
  }

  if (req.path.startsWith('/api')) {
    return res.status(403).json({ error: 'Cross-origin request denied' });
  }
  next();
}

export function csrfProtectionMiddleware(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  // Only validate Origin & CSRF double-submit when session cookie is present
  const cookies = parseCookies(req);
  const origin = req.headers.origin;
  if (origin) {
    const allowed = getAllowedOrigins(req);
    if (!allowed.has(origin.replace(/\/+$/, ''))) {
      return res.status(403).json({ error: 'Invalid request origin' });
    }
  }

  if (cookies[SESSION_COOKIE_NAME]) {
    const csrfCookie = cookies[CSRF_COOKIE_NAME];
    const csrfHeader = String(req.headers['x-csrf-token'] || '');
    const customHeader = String(req.headers['x-requested-with'] || '');

    if (csrfCookie && csrfHeader && safeEqualStrings(csrfCookie, csrfHeader)) {
      return next();
    }
    // Allow explicit XMLHttpRequest header if same-origin / allowed origin was already verified
    if (customHeader === 'XMLHttpRequest' && (!origin || getAllowedOrigins(req).has(origin.replace(/\/+$/, '')))) {
      return next();
    }
    return res.status(403).json({ error: 'CSRF validation failed. Please refresh and try again.' });
  }

  next();
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
  keyGenerator?: (req: Request) => string;
  message?: string;
}) {
  const buckets = new Map<string, RateLimitBucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    // Periodically prune expired buckets to avoid memory growth
    if (buckets.size > 5000) {
      for (const [k, v] of buckets.entries()) {
        if (v.resetAt <= now) buckets.delete(k);
      }
    }

    const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').replace(/^::ffff:/, '');
    const extraKey = options.keyGenerator ? options.keyGenerator(req) : '';
    const key = `${options.keyPrefix}:${clientIp}:${extraKey}`;

    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    existing.count += 1;
    if (existing.count > options.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        error: options.message || 'Too many requests. Please wait a moment before trying again.',
      });
    }

    next();
  };
}
