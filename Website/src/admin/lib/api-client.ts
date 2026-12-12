import { CONFIG } from 'src/admin/config-global';

import { getToken } from './token-storage';

// ----------------------------------------------------------------------

/**
 * Thin fetch wrapper that sits between the UI and the Express API:
 * - prefixes every path with CONFIG.apiUrl
 * - attaches the JWT as `Authorization: Bearer <token>`
 * - serialises JSON bodies and query params
 * - turns non-2xx responses into ApiError (using the backend's `{ message }`)
 * - notifies a listener on 401 so the auth layer can sign the user out
 */

export class ApiError extends Error {
  status: number;

  data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

export type RequestOptions = Omit<RequestInit, 'body'> & {
  params?: QueryParams;
  body?: unknown;
  /** Skip the Authorization header (e.g. for login). */
  skipAuth?: boolean;
};

/** Shape the backend uses for paginated lists. */
export type Paginated<T> = {
  data: T[];
  pagination: { page: number; limit: number; total: number; pages: number };
};

// ----------------------------------------------------------------------

let unauthorizedHandler: (() => void) | null = null;

/** Registered by AuthProvider; called whenever an authenticated request returns 401. */
export function onUnauthorized(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

function buildUrl(path: string, params?: QueryParams) {
  const url = `${CONFIG.apiUrl}${path.startsWith('/') ? path : `/${path}`}`;
  if (!params) return url;

  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.append(key, String(value));
  });
  const qs = search.toString();
  return qs ? `${url}?${qs}` : url;
}

async function parseBody(response: Response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function request<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const { params, body, skipAuth, headers, ...init } = options;

  const finalHeaders = new Headers(headers);
  finalHeaders.set('Accept', 'application/json');

  const token = skipAuth ? null : getToken();
  if (token) finalHeaders.set('Authorization', `Bearer ${token}`);

  let finalBody: BodyInit | undefined;
  if (body instanceof FormData) {
    finalBody = body;
  } else if (body !== undefined) {
    finalHeaders.set('Content-Type', 'application/json');
    finalBody = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, params), {
      ...init,
      headers: finalHeaders,
      body: finalBody,
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the backend running?');
  }

  const data = await parseBody(response);

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && 'message' in data && String(data.message)) ||
      response.statusText ||
      'Request failed';

    if (response.status === 401 && token) unauthorizedHandler?.();

    throw new ApiError(response.status, message, data);
  }

  return data as T;
}

export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'body'>) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'DELETE' }),
};

export function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return 'Something went wrong';
}
