import type { ApiErrorBody } from '@taskflow/shared';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fieldErrors?: Record<string, string[]>) {
    super(message);
  }
}

let csrfToken: string | null = null;
export const resetCsrf = () => { csrfToken = null; };

async function raw(method: string, path: string, body?: unknown, retry = true): Promise<Response> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const mutating = method !== 'GET';
  if (mutating && path !== '/auth/login' && path !== '/auth/register') {
    csrfToken ??= (await json<{ csrfToken: string }>('GET', '/auth/csrf')).csrfToken;
    headers['X-CSRF-Token'] = csrfToken;
  }
  const res = await fetch(`/api${path}`, { method, headers, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) });
  if (res.status === 403 && mutating && retry && csrfToken) {
    resetCsrf(); // token may be stale after re-login: refetch once
    return raw(method, path, body, false);
  }
  return res;
}

async function json<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await raw(method, path, body);
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => null)) as (T & Partial<ApiErrorBody>) | null;
  if (!res.ok) {
    const e = data?.error;
    throw new ApiError(res.status, e?.code ?? 'UNKNOWN', e?.message ?? `Request failed (${res.status})`, e?.fieldErrors);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => json<T>('GET', path),
  post: <T>(path: string, body?: unknown) => json<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body: unknown) => json<T>('PATCH', path, body),
  delete: (path: string) => json<void>('DELETE', path),
};

/** Human message for an API error, adapted to the HTTP status. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    switch (e.status) {
      case 401: return e.code === 'INVALID_CREDENTIALS' ? e.message : 'Your session has expired. Sign in again.';
      case 403: return 'You do not have permission to do this.';
      case 404: return 'This item no longer exists or is not accessible.';
      case 409: return e.message;
      case 422: return e.message === 'Invalid input' ? 'Some fields are invalid.' : e.message;
      case 429: return 'Too many attempts. Please wait a moment and try again.';
      default: return 'Something went wrong. Please try again.';
    }
  }
  return 'Network error. Check your connection and try again.';
}

export function toQueryString(params: Record<string, string | string[] | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) continue;
    sp.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}
