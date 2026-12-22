export type ServerAuthMode = 'env' | 'configured' | 'setup_required';

export interface ServerAdminStatus {
  authMode: ServerAuthMode;
  authenticated: boolean;
  username: string | null;
  csrfToken: string | null;
  expiresAt: number | null;
  lockoutRemainingSec: number;
}

export interface ServerAuthResult {
  ok: boolean;
  status: number;
  data?: {
    authenticated: boolean;
    username: string;
    csrfToken: string;
    expiresAt: number;
  };
  error?: string;
  lockoutRemainingSec?: number;
  remainingAttempts?: number;
}

const REQUESTED_WITH_HEADER = 'X-Requested-With';
const REQUESTED_WITH_VALUE = 'ZaafarMart';

export async function fetchAdminStatus(): Promise<ServerAdminStatus> {
  const res = await fetch('/api/admin/status', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('Unable to check admin authentication status.');
  }
  return (await res.json()) as ServerAdminStatus;
}

export async function submitAdminSetup(username: string, password: string): Promise<ServerAuthResult> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      [REQUESTED_WITH_HEADER]: REQUESTED_WITH_VALUE,
    },
    body: JSON.stringify({ username, password }),
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: typeof body.error === 'string' ? body.error : 'Setup failed.',
    };
  }
  return {
    ok: true,
    status: res.status,
    data: body as ServerAuthResult['data'],
  };
}

export async function submitAdminLogin(username: string, password: string): Promise<ServerAuthResult> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      [REQUESTED_WITH_HEADER]: REQUESTED_WITH_VALUE,
    },
    body: JSON.stringify({ username, password }),
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: typeof body.error === 'string' ? body.error : 'Invalid username or password.',
      lockoutRemainingSec:
        typeof body.lockoutRemainingSec === 'number' ? body.lockoutRemainingSec : undefined,
      remainingAttempts:
        typeof body.remainingAttempts === 'number' ? body.remainingAttempts : undefined,
    };
  }
  return {
    ok: true,
    status: res.status,
    data: body as ServerAuthResult['data'],
  };
}

export async function submitAdminLogout(csrfToken: string | null): Promise<void> {
  const headers: Record<string, string> = {
    [REQUESTED_WITH_HEADER]: REQUESTED_WITH_VALUE,
  };
  if (csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }
  await fetch('/api/admin/logout', {
    method: 'POST',
    credentials: 'include',
    headers,
  });
}
