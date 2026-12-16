export interface NormalizedErrorPayload {
  status: number;
  code: string;
  message: string;
  requestId?: string;
  fieldErrors: Record<string, string>;
}

const INTERNAL_LEAK_PATTERNS = [
  /select\s+.+\s+from/i,
  /insert\s+into/i,
  /update\s+.+\s+set/i,
  /delete\s+from/i,
  /drizzle/i,
  /postgres/i,
  /neon/i,
  /econnrefused/i,
  /at\s+\S+\s+\(.+:\d+:\d+\)/i,
  /node_modules/i,
  /stack:/i,
];

export function sanitizeErrorMessage(raw: string | undefined | null, status: number): string {
  if (!raw || typeof raw !== 'string') {
    return getFallbackMessageForStatus(status);
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return getFallbackMessageForStatus(status);
  }
  if (status >= 500 || INTERNAL_LEAK_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return getFallbackMessageForStatus(status);
  }
  return trimmed.slice(0, 260);
}

function getFallbackMessageForStatus(status: number): string {
  if (status === 400) return 'Please check the entered details and try again.';
  if (status === 401) return 'Your session has expired or credentials are invalid.';
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'The requested resource could not be found.';
  if (status === 409) return 'A conflicting record already exists.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status >= 500) return 'Service is temporarily unavailable. Please try again shortly.';
  return 'Unable to complete your request. Please try again.';
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;
  readonly fieldErrors: Record<string, string>;

  constructor(payload: NormalizedErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = payload.status;
    this.code = payload.code;
    this.requestId = payload.requestId;
    this.fieldErrors = payload.fieldErrors;
  }
}

/**
 * Parses both `/api/v1/*` `{ success: false, error: { ... } }` and Better Auth `{ message, code }`
 * responses while sanitizing any internal details.
 */
export function parseErrorBody(body: unknown, status: number): ApiError {
  const fieldErrors: Record<string, string> = {};
  let code = status === 429 ? 'RATE_LIMITED' : 'API_ERROR';
  let requestId: string | undefined;
  let rawMessage: string | undefined;

  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;

    if (record.error && typeof record.error === 'object') {
      const errObj = record.error as Record<string, unknown>;
      if (typeof errObj.code === 'string') code = errObj.code;
      if (typeof errObj.message === 'string') rawMessage = errObj.message;
      if (typeof errObj.requestId === 'string') requestId = errObj.requestId;

      if (errObj.fieldErrors && typeof errObj.fieldErrors === 'object') {
        for (const [key, val] of Object.entries(errObj.fieldErrors as Record<string, unknown>)) {
          if (typeof val === 'string') {
            fieldErrors[key] = sanitizeErrorMessage(val, status);
          } else if (Array.isArray(val) && typeof val[0] === 'string') {
            fieldErrors[key] = sanitizeErrorMessage(val[0], status);
          }
        }
      }

      if (errObj.details && typeof errObj.details === 'object') {
        const detailsObj = errObj.details as Record<string, unknown>;
        if (detailsObj.fields && typeof detailsObj.fields === 'object') {
          for (const [key, val] of Object.entries(detailsObj.fields as Record<string, unknown>)) {
            if (typeof val === 'string') {
              fieldErrors[key] = sanitizeErrorMessage(val, status);
            } else if (Array.isArray(val) && typeof val[0] === 'string') {
              fieldErrors[key] = sanitizeErrorMessage(val[0], status);
            }
          }
        }
      }

      if (Array.isArray(errObj.issues)) {
        for (const issue of errObj.issues) {
          if (issue && typeof issue === 'object') {
            const iss = issue as Record<string, unknown>;
            const path = Array.isArray(iss.path) ? String(iss.path[iss.path.length - 1] ?? '') : '';
            if (path && typeof iss.message === 'string') {
              fieldErrors[path] = sanitizeErrorMessage(iss.message, status);
            }
          }
        }
      }
    } else {
      if (typeof record.code === 'string') code = record.code;
      if (typeof record.message === 'string') {
        rawMessage = record.message;
        // Parse Better Auth validation strings like "[body.email] Invalid input..."
        const bracketRegex = /\[(?:body\.)?([a-zA-Z0-9_]+)\]\s*([^;]+)/g;
        let match: RegExpExecArray | null = bracketRegex.exec(record.message);
        while (match) {
          const field = match[1];
          const msg = match[2]?.trim();
          if (field && msg) {
            fieldErrors[field] = sanitizeErrorMessage(msg, status);
          }
          match = bracketRegex.exec(record.message);
        }
      }
    }
  }

  const baseMessage = sanitizeErrorMessage(rawMessage, status);
  const safeRef = requestId ? ` (Ref: ${requestId.slice(0, 8)})` : '';
  const finalMessage =
    status >= 500 && !baseMessage.includes('(Ref:') ? `${baseMessage}${safeRef}` : baseMessage;

  return new ApiError({
    status,
    code,
    requestId,
    fieldErrors,
    message: finalMessage,
  });
}

export function getSafeErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return sanitizeErrorMessage(error.message, 400);
  }
  return 'An unexpected error occurred. Please try again.';
}
