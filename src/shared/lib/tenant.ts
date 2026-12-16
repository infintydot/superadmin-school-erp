const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

export function isValidTenantSlug(value: string | null | undefined): value is string {
  return typeof value === 'string' && SLUG_REGEX.test(value.trim());
}

/**
 * Resolves the active school tenant slug without touching localStorage/sessionStorage:
 * 1. Subdomain (<slug>.<VITE_APP_BASE_DOMAIN>)
 * 2. URL query parameter (?tenant=<slug>)
 * 3. Configured VITE_DEFAULT_TENANT_SLUG fallback for localhost/PWA
 */
export function resolveInitialTenantSlug(): string | null {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname.toLowerCase();
    const baseDomain = (import.meta.env.VITE_APP_BASE_DOMAIN || 'schoolerp.local').toLowerCase();

    if (hostname.endsWith(`.${baseDomain}`)) {
      const candidate = hostname.slice(0, -(baseDomain.length + 1));
      if (candidate && candidate !== 'www' && candidate !== 'api' && isValidTenantSlug(candidate)) {
        return candidate.toLowerCase();
      }
    }

    const params = new URLSearchParams(window.location.search);
    const querySlug = params.get('tenant');
    if (isValidTenantSlug(querySlug)) {
      return querySlug.trim().toLowerCase();
    }
  }

  const fallback = import.meta.env.VITE_DEFAULT_TENANT_SLUG;
  if (isValidTenantSlug(fallback)) {
    return fallback.trim().toLowerCase();
  }

  return null;
}

export function isSubdomainLocked(): boolean {
  if (typeof window === 'undefined') return false;
  const hostname = window.location.hostname.toLowerCase();
  const baseDomain = (import.meta.env.VITE_APP_BASE_DOMAIN || 'schoolerp.local').toLowerCase();
  if (!hostname.endsWith(`.${baseDomain}`)) return false;
  const sub = hostname.slice(0, -(baseDomain.length + 1));
  return Boolean(sub && sub !== 'www' && sub !== 'api');
}

export function hasExplicitTenantInLocation(): boolean {
  if (isSubdomainLocked()) return true;
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return isValidTenantSlug(params.get('tenant'));
}
