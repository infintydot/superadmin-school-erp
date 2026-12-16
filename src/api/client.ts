import { ApiError, parseErrorBody } from '@/api/errors';

interface ClientRuntimeContext {
  onUnauthorized?: () => void;
}

const runtimeContext: ClientRuntimeContext = {};

export function configureApiClient(ctx: Partial<ClientRuntimeContext>): void {
  if (ctx.onUnauthorized) runtimeContext.onUnauthorized = ctx.onUnauthorized;
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>,
): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  return (await apiRequestWithMeta<T>(path, options)).data;
}

/** Same as `apiRequest`, but keeps the envelope `meta` (e.g. pagination) of list endpoints. */
export async function apiRequestWithMeta<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<{ data: T; meta?: { pagination?: Pagination } }> {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = new Headers(options.headers);
  if (options.body !== undefined && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  const url = buildUrl(path, options.query);
  let response: Response;

  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
      body:
        options.body !== undefined
          ? isFormData
            ? (options.body as FormData)
            : JSON.stringify(options.body)
          : undefined,
    });
  } catch {
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Check your connection and try again.',
      fieldErrors: {},
    });
  }

  const contentType = response.headers.get('content-type') || '';
  let parsedBody: unknown;
  if (contentType.includes('application/json')) {
    try {
      parsedBody = await response.json();
    } catch {
      parsedBody = null;
    }
  } else {
    try {
      const text = await response.text();
      parsedBody = text ? { message: text } : null;
    } catch {
      parsedBody = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && path !== '/api/auth/sign-in/email' && path !== '/api/v1/auth/me') {
      runtimeContext.onUnauthorized?.();
    }
    throw parseErrorBody(parsedBody, response.status);
  }

  if (parsedBody && typeof parsedBody === 'object' && 'success' in parsedBody) {
    const envelope = parsedBody as {
      success: boolean;
      data?: T;
      meta?: { pagination?: Pagination };
    };
    if (!envelope.success) {
      throw parseErrorBody(parsedBody, response.status);
    }
    return { data: envelope.data as T, meta: envelope.meta };
  }

  return { data: parsedBody as T };
}
