import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  CSRF_HEADER_NAME,
  hashPassword,
  loadCredentialFromEnv,
  normalizeUsername,
  parseCookieHeader,
  RateLimiter,
  REQUESTED_WITH_HEADER,
  REQUESTED_WITH_VALUE,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  SessionStore,
  StoredCredential,
  timingSafeEqualStrings,
  validateNewAdminCredentials,
  verifyOriginMatchesHost,
  verifyPassword,
} from './server/adminAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '32kb' }));

// Baseline security headers without X-Frame-Options so AI Studio preview iframe works cleanly.
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const envCredential = loadCredentialFromEnv(process.env);
let claimedCredential: StoredCredential | null = null;
const rateLimiter = new RateLimiter();
const sessionStore = new SessionStore();

function getActiveCredential(): StoredCredential | null {
  return envCredential ?? claimedCredential;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function getSessionFromReq(req: Request) {
  const cookies = parseCookieHeader(req.headers.cookie);
  const sid = cookies[SESSION_COOKIE_NAME];
  return sessionStore.get(sid);
}

function requireCsrfGuard(req: Request, res: Response, next: NextFunction): void {
  const originOk = verifyOriginMatchesHost(
    typeof req.headers.origin === 'string' ? req.headers.origin : undefined,
    typeof req.headers.host === 'string' ? req.headers.host : undefined,
    typeof req.headers['x-forwarded-host'] === 'string' ? req.headers['x-forwarded-host'] : undefined
  );
  if (!originOk) {
    res.status(403).json({ error: 'Cross-origin request blocked.' });
    return;
  }
  const requestedWith = req.headers[REQUESTED_WITH_HEADER];
  if (requestedWith !== REQUESTED_WITH_VALUE) {
    res.status(403).json({ error: 'Missing required security header.' });
    return;
  }
  next();
}

function requireAdminSession(req: Request, res: Response, next: NextFunction): void {
  const session = getSessionFromReq(req);
  if (!session) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  res.locals.adminSession = session;
  next();
}

app.get('/api/admin/status', (req, res) => {
  const active = getActiveCredential();
  const session = getSessionFromReq(req);
  const ipKey = `ip:${getClientIp(req)}`;
  const lockoutRemainingSec = rateLimiter.getLockoutRemainingSec([ipKey]);

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    authMode: envCredential ? 'env' : claimedCredential ? 'configured' : 'setup_required',
    authenticated: Boolean(session),
    username: session?.username ?? null,
    csrfToken: session?.csrfToken ?? null,
    expiresAt: session?.expiresAt ?? null,
    lockoutRemainingSec,
  });
});

// One-time atomic first-run admin setup when no env credentials are configured yet.
app.post('/api/admin/setup', requireCsrfGuard, (req, res) => {
  if (envCredential || claimedCredential) {
    res.status(409).json({ error: 'Admin credentials are already configured.' });
    return;
  }
  const { username, password } = (req.body ?? {}) as { username?: unknown; password?: unknown };
  const check = validateNewAdminCredentials(username, password);
  if (!check.valid || !check.cleanUsername || typeof password !== 'string') {
    res.status(400).json({ error: check.error || 'Invalid credentials.' });
    return;
  }

  claimedCredential = {
    usernameNormalized: normalizeUsername(check.cleanUsername),
    usernameDisplay: check.cleanUsername,
    passwordHash: hashPassword(password),
    source: 'setup',
  };

  const session = sessionStore.create(claimedCredential.usernameDisplay);
  res.setHeader('Set-Cookie', buildSessionCookie(session.id, Math.floor(SESSION_TTL_MS / 1000)));
  res.setHeader('Cache-Control', 'no-store');
  res.status(201).json({
    authenticated: true,
    username: session.username,
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt,
  });
});

app.post('/api/admin/login', requireCsrfGuard, (req, res) => {
  const active = getActiveCredential();
  if (!active) {
    res.status(409).json({ error: 'Complete first-time admin setup before signing in.' });
    return;
  }

  const { username, password } = (req.body ?? {}) as { username?: unknown; password?: unknown };
  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }

  const normUser = normalizeUsername(username);
  const ipKey = `ip:${getClientIp(req)}`;
  const userKey = `user:${normUser || 'empty'}`;
  const keys = [ipKey, userKey];

  const lockedSec = rateLimiter.getLockoutRemainingSec(keys);
  if (lockedSec > 0) {
    res.setHeader('Retry-After', String(lockedSec));
    res.status(429).json({
      error: `Too many failed attempts. Try again in ${Math.ceil(lockedSec / 60)} minute(s).`,
      lockoutRemainingSec: lockedSec,
    });
    return;
  }

  const userOk = timingSafeEqualStrings(normUser, active.usernameNormalized);
  const passOk = verifyPassword(password, active.passwordHash);

  if (!userOk || !passOk) {
    const failure = rateLimiter.recordFailure(keys);
    if (failure.locked) {
      res.setHeader('Retry-After', String(failure.lockoutRemainingSec));
      res.status(429).json({
        error: 'Too many failed attempts. Account temporarily locked for 15 minutes.',
        lockoutRemainingSec: failure.lockoutRemainingSec,
      });
      return;
    }
    res.status(401).json({
      error: `Invalid username or password. ${failure.remainingAttempts} attempt(s) remaining before lockout.`,
      remainingAttempts: failure.remainingAttempts,
    });
    return;
  }

  rateLimiter.reset(keys);
  const session = sessionStore.create(active.usernameDisplay);
  res.setHeader('Set-Cookie', buildSessionCookie(session.id, Math.floor(SESSION_TTL_MS / 1000)));
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    authenticated: true,
    username: session.username,
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt,
  });
});

app.post('/api/admin/logout', requireCsrfGuard, (req, res) => {
  const session = getSessionFromReq(req);
  if (session) {
    const tokenHeader = req.headers[CSRF_HEADER_NAME];
    if (typeof tokenHeader !== 'string' || !timingSafeEqualStrings(tokenHeader, session.csrfToken)) {
      res.status(403).json({ error: 'Invalid CSRF token.' });
      return;
    }
    sessionStore.revoke(session.id);
  }
  res.setHeader('Set-Cookie', buildClearSessionCookie());
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true });
});

app.get('/api/admin/verify', requireAdminSession, (_req, res) => {
  const session = res.locals.adminSession as { username: string; expiresAt: number };
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, username: session.username, expiresAt: session.expiresAt });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api/')) {
          next();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`ZAAFAR MART server listening on http://localhost:${port}`);
  });
}

void startServer();
