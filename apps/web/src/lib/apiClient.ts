import type { ApiResponse, ApiSuccess } from '@devsphere/shared';

const BASE = '/api/v1';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

let onSessionLost: (() => void) | null = null;
export const setSessionLostHandler = (fn: () => void) => {
  onSessionLost = fn;
};

// One shared in-flight refresh, so parallel 401s don't each rotate the token
let refreshPromise: Promise<boolean> | null = null;
function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'devsphere' },
    })
      .then((r) => r.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

// A 401 on these means "wrong credentials/token", not "session expired"
const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/forgot-password', '/auth/reset-password'];

async function raw<T>(method: Method, path: string, body?: unknown, canRetry = true): Promise<ApiSuccess<T>> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      credentials: 'include',
      headers: {
        'X-Requested-With': 'devsphere',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.status === 401 && canRetry && !NO_REFRESH.includes(path)) {
    if (await refreshSession()) return raw<T>(method, path, body, false);
    onSessionLost?.();
  }

  let json: ApiResponse<T> | null = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON body, e.g. proxy error while the API is down */
  }

  if (!res.ok || !json || !json.success) {
    const err = json && !json.success ? json.error : null;
    throw new ApiError(
      res.status,
      err?.code ?? 'UNKNOWN',
      err?.message ?? 'Something went wrong. Please try again.',
      err?.details,
    );
  }
  return json;
}

export const api = {
  get: async <T>(path: string) => (await raw<T>('GET', path)).data,
  post: async <T>(path: string, body?: unknown) => (await raw<T>('POST', path, body ?? {})).data,
  patch: async <T>(path: string, body: unknown) => (await raw<T>('PATCH', path, body)).data,
  delete: async <T>(path: string) => (await raw<T>('DELETE', path)).data,
  /** For paginated endpoints: returns { data, meta } */
  page: <T>(path: string) => raw<T[]>('GET', path),
};