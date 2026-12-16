import express, { Express, Request, Response, NextFunction } from 'express';
import { apiRouter } from './routes.js';
import {
  securityHeadersMiddleware,
  corsMiddleware,
  csrfProtectionMiddleware,
} from './security.js';
import { getSupabaseStatusSummary } from './supabase.js';

export function createBaseApp(): Express {
  if (process.env.NODE_ENV === 'production') {
    const missing: string[] = [];
    const isPlaceholder = (value: string) => !value || /^(MY_|YOUR[-_]|CHANGE_ME|placeholder)/i.test(value);
    const sessionSecret = process.env.SESSION_SECRET?.trim() || '';
    const adminPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
    if (!getSupabaseStatusSummary().configured) missing.push('Supabase URL and server secret key');
    if (isPlaceholder(sessionSecret) || sessionSecret.length < 32) {
      missing.push('SESSION_SECRET (at least 32 characters)');
    }
    if (isPlaceholder(adminPasscode) || adminPasscode.length < 16) {
      missing.push('ADMIN_PASSCODE (at least 16 characters)');
    }
    if (missing.length) {
      throw new Error(`Production configuration is incomplete: ${missing.join(', ')}.`);
    }
  }

  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(securityHeadersMiddleware);
  app.use(corsMiddleware);
  app.use(express.json({ limit: '6mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  app.use('/api', csrfProtectionMiddleware, apiRouter);

  return app;
}

export function attachErrorHandler(app: Express): void {
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      return res.status(400).json({ error: 'Malformed JSON request body' });
    }
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload exceeds allowed size limit' });
    }

    console.error('Unhandled server error:', err?.message || err);
    res.status(500).json({ error: 'An unexpected server error occurred. Please try again.' });
  });
}
