import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = 'zm_admin_sid';
export const CSRF_HEADER_NAME = 'x-csrf-token';
export const REQUESTED_WITH_HEADER = 'x-requested-with';
export const REQUESTED_WITH_VALUE = 'ZaafarMart';

export const SESSION_TTL_MS = 60 * 60 * 1000; // 1 hour
export const MAX_FAILED_ATTEMPTS = 5;
export const ATTEMPT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_COST = 16384; // N=16384

export type AuthMode = 'env' | 'configured' | 'setup_required';

export interface StoredCredential {
  usernameNormalized: string;
  usernameDisplay: string;
  passwordHash: string;
  source: 'env' | 'setup';
}

export interface AdminSession {
  id: string;
  username: string;
  csrfToken: string;
  createdAt: number;
  expiresAt: number;
}

interface AttemptRecord {
  count: number;
  firstAttemptAt: number;
  lockedUntil: number;
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * Generates a salted scrypt hash in the format: scrypt$<saltHex>$<derivedKeyHex>
 */
export function hashPassword(password: string, saltHex?: string): string {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEY_LENGTH, { N: SCRYPT_COST });
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`;
}

/**
 * Verifies a password against a stored scrypt hash using constant-time comparison.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const saltHex = parts[1];
  const expectedHex = parts[2];
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(expectedHex)) {
    return false;
  }
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (expectedBuf.length !== SCRYPT_KEY_LENGTH) {
    return false;
  }
  try {
    const saltBuf = Buffer.from(saltHex, 'hex');
    const actualBuf = crypto.scryptSync(password, saltBuf, SCRYPT_KEY_LENGTH, { N: SCRYPT_COST });
    if (actualBuf.length !== expectedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
  } catch {
    return false;
  }
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  if (aBuf.length !== bBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function parseCookieHeader(header: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

export function buildSessionCookie(token: string, maxAgeSeconds: number): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; SameSite=None; Secure; Partitioned`;
}

export function buildClearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=None; Secure; Partitioned`;
}

export class RateLimiter {
  private readonly records = new Map<string, AttemptRecord>();
  private readonly maxAttempts: number;
  private readonly windowMs: number;
  private readonly lockoutMs: number;

  constructor(
    maxAttempts: number = MAX_FAILED_ATTEMPTS,
    windowMs: number = ATTEMPT_WINDOW_MS,
    lockoutMs: number = LOCKOUT_DURATION_MS
  ) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
    this.lockoutMs = lockoutMs;
  }

  getLockoutRemainingSec(keys: string[], now: number = Date.now()): number {
    let maxRemainingMs = 0;
    for (const key of keys) {
      const rec = this.records.get(key);
      if (!rec) continue;
      if (rec.lockedUntil > now) {
        maxRemainingMs = Math.max(maxRemainingMs, rec.lockedUntil - now);
      } else if (now - rec.firstAttemptAt > this.windowMs) {
        this.records.delete(key);
      }
    }
    return Math.ceil(maxRemainingMs / 1000);
  }

  recordFailure(keys: string[], now: number = Date.now()): { locked: boolean; remainingAttempts: number; lockoutRemainingSec: number } {
    let locked = false;
    let minRemaining = this.maxAttempts;
    let maxLockoutSec = 0;

    for (const key of keys) {
      const existing = this.records.get(key);
      let rec: AttemptRecord;
      if (!existing || now - existing.firstAttemptAt > this.windowMs) {
        rec = { count: 1, firstAttemptAt: now, lockedUntil: 0 };
      } else {
        rec = { ...existing, count: existing.count + 1 };
      }

      if (rec.count >= this.maxAttempts) {
        rec.lockedUntil = now + this.lockoutMs;
        locked = true;
        maxLockoutSec = Math.max(maxLockoutSec, Math.ceil(this.lockoutMs / 1000));
        minRemaining = 0;
      } else {
        minRemaining = Math.min(minRemaining, this.maxAttempts - rec.count);
      }
      this.records.set(key, rec);
    }

    return { locked, remainingAttempts: minRemaining, lockoutRemainingSec: maxLockoutSec };
  }

  reset(keys: string[]): void {
    for (const key of keys) {
      this.records.delete(key);
    }
  }
}

export class SessionStore {
  private readonly sessions = new Map<string, AdminSession>();

  create(username: string, now: number = Date.now()): AdminSession {
    this.prune(now);
    const id = crypto.randomBytes(32).toString('hex');
    const csrfToken = crypto.randomBytes(24).toString('hex');
    const session: AdminSession = {
      id,
      username,
      csrfToken,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    };
    this.sessions.set(id, session);
    return session;
  }

  get(id: string | undefined, now: number = Date.now()): AdminSession | null {
    if (!id) return null;
    const session = this.sessions.get(id);
    if (!session) return null;
    if (session.expiresAt <= now) {
      this.sessions.delete(id);
      return null;
    }
    return session;
  }

  revoke(id: string | undefined): void {
    if (!id) return;
    this.sessions.delete(id);
  }

  private prune(now: number): void {
    for (const [id, session] of this.sessions.entries()) {
      if (session.expiresAt <= now) {
        this.sessions.delete(id);
      }
    }
  }
}

export function loadCredentialFromEnv(env: Record<string, string | undefined> = process.env): StoredCredential | null {
  const rawUser = env.ADMIN_USERNAME?.trim() ?? '';
  const rawHash = env.ADMIN_PASSWORD_HASH?.trim() ?? '';
  const rawPassword = env.ADMIN_PASSWORD ?? '';

  if (!rawUser) {
    return null;
  }

  if (rawHash && rawHash.startsWith('scrypt$')) {
    return {
      usernameNormalized: normalizeUsername(rawUser),
      usernameDisplay: rawUser,
      passwordHash: rawHash,
      source: 'env',
    };
  }

  if (rawPassword) {
    return {
      usernameNormalized: normalizeUsername(rawUser),
      usernameDisplay: rawUser,
      passwordHash: hashPassword(rawPassword),
      source: 'env',
    };
  }

  return null;
}

export function validateNewAdminCredentials(
  username: unknown,
  password: unknown
): { valid: boolean; error?: string; cleanUsername?: string } {
  if (typeof username !== 'string' || typeof password !== 'string') {
    return { valid: false, error: 'Username and password are required.' };
  }
  const cleanUsername = username.trim();
  if (cleanUsername.length < 4 || cleanUsername.length > 40) {
    return { valid: false, error: 'Username must be between 4 and 40 characters.' };
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(cleanUsername)) {
    return { valid: false, error: 'Username may only contain letters, numbers, dots, underscores, or hyphens.' };
  }
  if (password.length < 6 || password.length > 128) {
    return { valid: false, error: 'Password must be between 6 and 128 characters.' };
  }
  return { valid: true, cleanUsername };
}

export function verifyOriginMatchesHost(
  originHeader: string | undefined,
  hostHeader: string | undefined,
  forwardedHostHeader: string | undefined
): boolean {
  if (!originHeader) return true;
  const expectedHost = (forwardedHostHeader?.split(',')[0]?.trim() || hostHeader?.trim() || '').toLowerCase();
  if (!expectedHost) return false;
  try {
    const parsed = new URL(originHeader);
    return parsed.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}
