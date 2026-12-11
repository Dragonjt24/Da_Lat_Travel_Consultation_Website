import type { AccountProfile, BootstrapStatusResponse, TokenResponse } from '../types/api';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

// Keep JWT tokens strictly in JS memory rather than Web Storage
let inMemoryAccessToken: string | null = null;
let inMemoryRefreshToken: string | null = null;
let refreshInFlight: Promise<boolean> | null = null;

export function setAuthTokens(tokens: TokenResponse | null) {
  inMemoryAccessToken = tokens?.access_token ?? null;
  inMemoryRefreshToken = tokens?.refresh_token ?? null;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function getRefreshToken(): string | null {
  return inMemoryRefreshToken;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function refreshSession(): Promise<boolean> {
  if (!inMemoryRefreshToken) return false;
  const response = await fetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: inMemoryRefreshToken }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      setAuthTokens(null);
    }
    throw new ApiError(response.status, 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
  }
  const tokens = (await response.json()) as TokenResponse;
  setAuthTokens(tokens);
  return true;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const publicAuth = [
    '/auth/login',
    '/auth/register',
    '/auth/register-supplier',
    '/auth/admin-bootstrap',
    '/auth/bootstrap-status',
    '/auth/bootstrap-starter',
    '/auth/refresh',
  ].includes(path);

  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const token = publicAuth ? null : inMemoryAccessToken;
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
    signal: options.signal ?? AbortSignal.timeout(20000),
  });

  if (response.status === 401 && retry && !publicAuth && token && inMemoryRefreshToken) {
    if (token !== inMemoryAccessToken) {
      return apiRequest<T>(path, options, false);
    }
    refreshInFlight ??= refreshSession().finally(() => {
      refreshInFlight = null;
    });
    if (await refreshInFlight) {
      return apiRequest<T>(path, options, false);
    }
  }

  if (!response.ok) {
    let message = `Yêu cầu thất bại (${response.status})`;
    try {
      const body = (await response.json()) as { detail?: unknown; title?: string; error?: string };
      if (typeof body.detail === 'string') {
        message = body.detail;
      } else if (Array.isArray(body.detail) && body.detail[0]?.msg) {
        message = String(body.detail[0].msg);
      } else if (body.title) {
        message = body.title;
      } else if (body.error) {
        message = body.error;
      }
    } catch {
      // Non-JSON response
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  registerTourist: (email: string, password: string, full_name: string, phone?: string) =>
    apiRequest<AccountProfile>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name, phone: phone || null }),
    }),
  registerSupplier: (payload: {
    email: string;
    password: string;
    business_name: string;
    contact_email?: string;
    phone?: string;
    description?: string;
    website_url?: string;
  }) =>
    apiRequest<AccountProfile>('/auth/register-supplier', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  bootstrapStatus: () => apiRequest<BootstrapStatusResponse>('/auth/bootstrap-status'),
  bootstrapStarter: (payload: {
    password: string;
    admin_email?: string;
    supplier_email?: string;
    tourist_email?: string;
    bootstrap_secret?: string;
  }) =>
    apiRequest<AccountProfile[]>('/auth/bootstrap-starter', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  bootstrapAdmin: (payload: {
    email: string;
    password: string;
    full_name: string;
    bootstrap_secret: string;
  }) =>
    apiRequest<AccountProfile>('/auth/admin-bootstrap', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: (refreshToken: string) =>
    apiRequest<void>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    }),
  me: () => apiRequest<AccountProfile>('/auth/me'),
  updateProfile: (payload: {
    full_name?: string;
    phone?: string;
    address?: string;
    language?: string;
  }) =>
    apiRequest<AccountProfile>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  changePassword: (current_password: string, new_password: string) =>
    apiRequest<void>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password }),
    }),
};
