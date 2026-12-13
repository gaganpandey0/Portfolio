type ApiEnvelope<T> = {
  success?: boolean;
  data?: T;
  message?: string;
  error?: { message?: string };
};

let csrfToken = '';

async function refreshSession(): Promise<boolean> {
  try {
    const response = await fetch('/api/v1/auth/refresh', {
      method: 'POST',
      credentials: 'same-origin',
    });
    const result = (await response.json()) as ApiEnvelope<{ csrfToken?: string }>;
    if (!response.ok || !result.success) return false;
    csrfToken = result.data?.csrfToken ?? csrfToken;
    return true;
  } catch {
    return false;
  }
}

async function request<T>(path: string, options: RequestInit, retry: boolean): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type'))
    headers.set('Content-Type', 'application/json');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && csrfToken) {
    headers.set('x-csrf-token', csrfToken);
  }

  const response = await fetch(`/api/v1${path}`, {
    ...options,
    method,
    headers,
    credentials: 'same-origin',
  });
  const result = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (
    response.status === 401 &&
    retry &&
    path !== '/auth/login' &&
    path !== '/auth/refresh' &&
    (await refreshSession())
  ) {
    return request<T>(path, options, false);
  }
  if (!response.ok || !result?.success) {
    throw new Error(result?.error?.message ?? `Request failed (${response.status}).`);
  }
  if (path === '/auth/csrf' || path === '/auth/login' || path === '/auth/me') {
    const authData = result.data as { csrfToken?: string } | undefined;
    csrfToken = authData?.csrfToken ?? csrfToken;
  }
  return result.data as T;
}

export const adminRequest = <T>(path: string, options: RequestInit = {}) =>
  request<T>(path, options, true);

export function clearAdminSession() {
  csrfToken = '';
}
