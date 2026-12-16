import dotenv from 'dotenv';
dotenv.config({ path: ['.env.local', '.env'], quiet: true });

import {
  resolveEnv,
  createAdminClient,
} from '@supabase/server/core';
import type { SupabaseClient } from '@supabase/server/peer/supabase-js';

let cachedAdminClient: SupabaseClient | null = null;
let cachedEnvSignature = '';

function isValidHttpUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || /^(MY_|YOUR[-_]|CHANGE_ME|placeholder)/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isUsableKey(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || /^(MY_|YOUR[-_]|CHANGE_ME|placeholder)/i.test(trimmed)) return false;
  return true;
}

export function isSupabaseConfigured(): boolean {
  try {
    const { data, error } = resolveEnv();
    if (error || !data || !isValidHttpUrl(data.url)) return false;
    return Object.values(data.secretKeys).some(isUsableKey);
  } catch {
    return false;
  }
}

export function getSupabaseStatusSummary() {
  try {
    const { data, error } = resolveEnv();
    if (error || !data || !isValidHttpUrl(data.url)) {
      return {
        configured: false,
        url: null,
        hasPublishableKey: false,
        hasSecretKey: false,
        hasJwks: false,
      };
    }
    const hasPub = Object.values(data.publishableKeys).some(isUsableKey);
    const hasSec = Object.values(data.secretKeys).some(isUsableKey);
    return {
      configured: hasSec,
      url: data.url,
      hasPublishableKey: hasPub,
      hasSecretKey: hasSec,
      hasJwks: Boolean(data.jwks),
    };
  } catch {
    return {
      configured: false,
      url: null,
      hasPublishableKey: false,
      hasSecretKey: false,
      hasJwks: false,
    };
  }
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  try {
    const { data, error } = resolveEnv();
    if (error || !data || !isValidHttpUrl(data.url)) {
      return null;
    }
    const validSecret = Object.values(data.secretKeys).some(isUsableKey);
    if (!validSecret) return null;

    const sig = `${data.url}:${Object.keys(data.secretKeys).join(',')}`;
    if (!cachedAdminClient || cachedEnvSignature !== sig) {
      cachedAdminClient = createAdminClient();
      cachedEnvSignature = sig;
    }
    return cachedAdminClient;
  } catch {
    return null;
  }
}
