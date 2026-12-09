import { Platform } from 'react-native';
import { API_BASE_URL, ASSET_BASE_URL } from '../constants/env';
import { getCurrentDeviceLabel } from '../utils/deviceInfo';
import {
  clearStoredAuthToken,
  getOrCreateDeviceFingerprint,
  getStoredAuthToken,
  setStoredAuthToken,
  setStoredUser,
} from './secureStorage';

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
  if (token) {
    void setStoredAuthToken(token);
  } else {
    void clearStoredAuthToken();
  }
}

export function getAuthToken(): string | null {
  return authToken;
}

export function clearAuthToken(): void {
  authToken = null;
  void clearStoredAuthToken();
  void setStoredUser(null);
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

/**
 * Resolves agent avatars/logos: returns absolute http(s) URLs as-is,
 * and prepends ASSET_BASE_URL (https://aimall24.com) to relative paths.
 */
export function resolveAssetUrl(path?: string | null): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const normalizedBase = ASSET_BASE_URL.replace(/\/+$/, '');
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${normalizedBase}${normalizedPath}`;
}

/**
 * Resolves a user's uploaded profile photo URL, ignoring empty strings and
 * the backend's default `/User.jpeg` placeholder so initials are shown instead.
 */
export function resolveUserAvatarUrl(avatar?: string | null): string | null {
  if (!avatar) return null;
  const trimmed = avatar.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === '/user.jpeg' || lower === 'user.jpeg' || lower.endsWith('/user.jpeg')) {
    return null;
  }
  return resolveAssetUrl(trimmed);
}

async function parseResponse<T>(
  method: string,
  url: string,
  response: Response
): Promise<{ data: T }> {
  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (response.status === 401) {
    clearAuthToken();
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
  }

  if (!response.ok) {
    const errObj =
      typeof parsed === 'object' && parsed !== null
        ? (parsed as { error?: unknown; message?: unknown; msg?: unknown })
        : null;
    const errMsg =
      errObj && typeof errObj.error === 'string'
        ? errObj.error
        : errObj && typeof errObj.message === 'string'
          ? errObj.message
          : errObj && typeof errObj.msg === 'string'
            ? errObj.msg
            : `HTTP ${response.status}`;

    console.warn(`[API Error] ${method} ${url} -> ${response.status}: ${errMsg}`, parsed);
    throw new Error(errMsg);
  }

  return { data: parsed as T };
}

async function executeFetch<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  headers: Record<string, string>,
  body?: unknown
): Promise<{ data: T }> {
  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  return parseResponse<T>(method, url, response);
}

async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  endpoint: string,
  body?: unknown
): Promise<{ data: T }> {
  const base = API_BASE_URL.replace(/\/+$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${base}${path}`;

  if (!authToken) {
    const stored = await getStoredAuthToken();
    if (stored) {
      authToken = stored;
    }
  }

  const fingerprint = await getOrCreateDeviceFingerprint();

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Device-Fingerprint': fingerprint,
    'X-Device-Label': getCurrentDeviceLabel(),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const maxAttempts = method === 'GET' ? 3 : 1;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await executeFetch<T>(method, url, headers, body);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : '';
      const isTransientSocketError =
        msg.includes('SocketException') ||
        msg.includes('connection abort') ||
        msg.includes('Network request failed');

      if (attempt < maxAttempts && isTransientSocketError) {
        console.warn(`[API Retry] ${method} ${url} (attempt ${attempt}/${maxAttempts}): ${msg}`);
        await new Promise((res) => setTimeout(res, 400 * attempt));
        continue;
      }
      if (!err || !(err instanceof Error) || !err.message.startsWith('HTTP ')) {
        console.warn(`[API Request Failed] ${method} ${url}:`, msg || err);
      }
      throw err;
    }
  }

  throw lastError;
}

export interface HealthCheckResponse {
  status: string;
  service: string;
}

/**
 * Startup health check helper calling GET /api/health.
 */
export async function checkBackendHealth(): Promise<HealthCheckResponse> {
  const { data } = await request<HealthCheckResponse>('GET', '/health');
  return data;
}

export const apiClient = {
  get<T = unknown>(endpoint: string): Promise<{ data: T }> {
    return request<T>('GET', endpoint);
  },
  post<T = unknown>(endpoint: string, body?: unknown): Promise<{ data: T }> {
    return request<T>('POST', endpoint, body);
  },
  put<T = unknown>(endpoint: string, body?: unknown): Promise<{ data: T }> {
    return request<T>('PUT', endpoint, body);
  },
  patch<T = unknown>(endpoint: string, body?: unknown): Promise<{ data: T }> {
    return request<T>('PATCH', endpoint, body);
  },
  delete<T = unknown>(endpoint: string, body?: unknown): Promise<{ data: T }> {
    return request<T>('DELETE', endpoint, body);
  },
  async postFormData<T = unknown>(
    endpoint: string,
    formData: FormData
  ): Promise<{ data: T }> {
    const base = API_BASE_URL.replace(/\/+$/, '');
    const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${base}${path}`;

    if (!authToken) {
      const stored = await getStoredAuthToken();
      if (stored) {
        authToken = stored;
      }
    }

    const fingerprint = await getOrCreateDeviceFingerprint();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Device-Fingerprint': fingerprint,
      'X-Device-Label': getCurrentDeviceLabel(),
    };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: formData,
      });

      return await parseResponse<T>('POST', url, response);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[API FormData Failed] POST ${url}:`, msg);
      throw err;
    }
  },
};
