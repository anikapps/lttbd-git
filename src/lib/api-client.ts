/**
 * Browser API client for GitHub Pages + Supabase Edge Functions (V4).
 * Translates `/api/...` calls to Supabase Edge Functions and manages
 * cross-origin Admin, Tourist, and Remember-Me tokens securely.
 */

const ADMIN_TOKEN_KEY = 'lttbd_admin_token';
const TOURIST_TOKEN_KEY = 'lttbd_tourist_token';
const REMEMBER_KEY = 'lttbd_remembered_passenger';

export function getBasePath(): string {
  return (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '');
}

export function getPublicAppOrigin(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${getBasePath()}`;
}

export function getQueryParam(name: string): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get(name) || '';
}

export function getAdminToken(): string {
  if (typeof window === 'undefined') return '';
  return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function setAdminToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (!token) sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  else sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
}

export function getTouristToken(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(TOURIST_TOKEN_KEY) || '';
}

export function setTouristToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (!token) localStorage.removeItem(TOURIST_TOKEN_KEY);
  else localStorage.setItem(TOURIST_TOKEN_KEY, token);
}

export function getRememberedPassenger(): { displayName: string; maskedIdentifier: string; tripId: string; tripName: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(REMEMBER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setRememberedPassenger(info: { displayName: string; maskedIdentifier: string; tripId: string; tripName: string } | null): void {
  if (typeof window === 'undefined') return;
  if (!info) localStorage.removeItem(REMEMBER_KEY);
  else localStorage.setItem(REMEMBER_KEY, JSON.stringify(info));
}

function getSupabasePublicKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();
}

export function isEdgeBackendConfigured(): boolean {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  return Boolean(supabaseUrl && supabaseUrl.startsWith('https://') && !supabaseUrl.includes('your-project-id'));
}

function resolveEdgeFunctionUrl(apiPath: string): string | null {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  if (!supabaseUrl || supabaseUrl.includes('your-project-id')) {
    return null;
  }

  const base = `${supabaseUrl}/functions/v1`;
  const [pathname, queryString] = apiPath.split('?');
  const qs = queryString ? `?${queryString}` : '';

  if (pathname === '/api/admin/auth') return `${base}/admin-auth${qs}`;
  if (pathname === '/api/admin/trips') return `${base}/admin-trips${qs}`;

  const rosterMatch = pathname.match(/^\/api\/admin\/trips\/([^/]+)\/roster$/);
  if (rosterMatch) {
    const sep = qs ? '&' : '?';
    return `${base}/admin-roster${qs}${sep}tripId=${encodeURIComponent(rosterMatch[1])}`;
  }

  const adminTripMatch = pathname.match(/^\/api\/admin\/trips\/([^/]+)$/);
  if (adminTripMatch) {
    const sep = qs ? '&' : '?';
    return `${base}/admin-trips${qs}${sep}tripId=${encodeURIComponent(adminTripMatch[1])}`;
  }

  if (pathname === '/api/tourist/verify') return `${base}/tourist-verify${qs}`;

  const touristTripMatch = pathname.match(/^\/api\/tourist\/trip\/([^/]+)$/);
  if (touristTripMatch) {
    const sep = qs ? '&' : '?';
    return `${base}/tourist-trip${qs}${sep}tripId=${encodeURIComponent(touristTripMatch[1])}`;
  }

  throw new Error(`Unsupported Edge Function path: ${apiPath}`);
}

export async function apiFetch(apiPath: string, init: RequestInit = {}): Promise<Response> {
  const url = resolveEdgeFunctionUrl(apiPath);
  if (!url) {
    return new Response(
      JSON.stringify({
        configured: false,
        error: 'Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local (local) or GitHub Repository Variables (GitHub Pages).'
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
  const pubKey = getSupabasePublicKey();
  const headers = new Headers(init.headers || {});

  if (pubKey) headers.set('apikey', pubKey);

  const adminToken = getAdminToken();
  const touristToken = getTouristToken();
  if (apiPath.startsWith('/api/admin') && adminToken) {
    headers.set('Authorization', `Bearer ${adminToken}`);
  } else if (pubKey) {
    headers.set('Authorization', `Bearer ${pubKey}`);
  }

  if (touristToken) {
    headers.set('x-lttbd-tourist-session', touristToken);
  }

  const response = await fetch(url, { ...init, headers });

  // Persist or clear tokens automatically
  if (apiPath === '/api/admin/auth') {
    if (init.method === 'DELETE') {
      setAdminToken(null);
    } else if (response.ok) {
      response
        .clone()
        .json()
        .then((d) => {
          if (d?.sessionToken) setAdminToken(d.sessionToken);
        })
        .catch(() => {});
    }
  } else if (apiPath.startsWith('/api/tourist/verify')) {
    if (init.method === 'DELETE') {
      setRememberedPassenger(null);
    } else if (init.method === 'POST' && response.ok) {
      response
        .clone()
        .json()
        .then((d) => {
          if (d?.sessionToken) setTouristToken(d.sessionToken);
          if (d?.remembered) setRememberedPassenger(d.remembered);
        })
        .catch(() => {});
    }
  } else if (apiPath.startsWith('/api/tourist/trip/') && init.method === 'POST' && response.ok) {
    response
      .clone()
      .json()
      .then((d) => {
        if (d?.loggedOut) setTouristToken(null);
      })
      .catch(() => {});
  }

  return response;
}
