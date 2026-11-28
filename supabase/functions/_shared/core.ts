import { createClient, SupabaseClient } from 'jsr:@supabase/supabase-js@2';

export const MAX_PASSENGERS_PER_TRIP = 200;

export function getServiceClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL') || '';
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SECRET_KEY') || '';
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in Edge Function environment.');
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export function getPepper(): string {
  return Deno.env.get('LTTBD_ROSTER_PEPPER') || 'lttbd-default-edge-pepper-2026';
}

export function getSessionSecret(): string {
  return Deno.env.get('LTTBD_SESSION_SECRET') || 'lttbd-default-edge-session-2026';
}

export function sanitizeCellText(raw: string): string {
  const trimmed = String(raw || '').replace(/[\r\n]+/g, ' ').trim();
  if (/^[=+\-@\t]/.test(trimmed)) {
    return trimmed.replace(/^[=+\-@\t]+/, '').trim();
  }
  return trimmed;
}

export function normalizePassengerName(rawName: string): string {
  if (!rawName || typeof rawName !== 'string') return '';
  return rawName.normalize('NFKC').toUpperCase().replace(/[.,'\-_/]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function normalizePassportNumber(rawPassport: string): string {
  if (!rawPassport || typeof rawPassport !== 'string') return '';
  return rawPassport.normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
}

export function normalizePhoneNumber(rawPhone: string): string {
  if (!rawPhone || typeof rawPhone !== 'string') return '';
  const digitsOnly = rawPhone.replace(/[^0-9]/g, '');
  if (!digitsOnly) return '';
  if (digitsOnly.length === 15 && digitsOnly.startsWith('008801')) return '+' + digitsOnly.slice(2);
  if (digitsOnly.length === 13 && digitsOnly.startsWith('8801')) return '+' + digitsOnly;
  if (digitsOnly.length === 11 && /^01[3-9][0-9]{8}$/.test(digitsOnly)) return '+88' + digitsOnly;
  if (digitsOnly.length === 10 && /^1[3-9][0-9]{8}$/.test(digitsOnly)) return '+880' + digitsOnly;
  return '+' + digitsOnly;
}

export function maskPassportNumber(raw: string): string {
  const clean = normalizePassportNumber(raw);
  if (!clean) return '****';
  if (clean.length <= 4) return '*'.repeat(clean.length);
  return `${clean.slice(0, 2)}${'*'.repeat(Math.max(2, clean.length - 4))}${clean.slice(-2)}`;
}

async function hmacHex(secret: string, data: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashSensitiveIdentifier(tripId: string, normalizedValue: string): Promise<string> {
  if (!normalizedValue) return '';
  return hmacHex(getPepper(), `${tripId}:${normalizedValue}`);
}

export async function hashSessionToken(rawToken: string): Promise<string> {
  return hmacHex(getSessionSecret(), rawToken);
}

export async function signToken(payload: Record<string, unknown>): Promise<string> {
  const json = JSON.stringify(payload);
  const b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const sig = await hmacHex(getSessionSecret(), b64);
  return `${b64}.${sig}`;
}

export async function verifyToken<T = Record<string, unknown>>(token: string): Promise<T | null> {
  if (!token || !token.includes('.')) return null;
  const [b64, sig] = token.split('.');
  if (!b64 || !sig) return null;
  const expected = await hmacHex(getSessionSecret(), b64);
  if (expected !== sig) return null;
  try {
    const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4);
    const json = decodeURIComponent(escape(atob(padded)));
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export async function requireAdminSession(req: Request): Promise<{ userId?: string; email: string; name: string; role: string } | null> {
  const auth = req.headers.get('authorization') || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!bearer) return null;
  const parsed = await verifyToken<{ userId?: string; email: string; name: string; role: string; issuedAt: number }>(bearer);
  if (!parsed?.email) return null;
  if (Date.now() - (parsed.issuedAt || 0) > 1000 * 60 * 60 * 12) return null;
  return parsed;
}

export async function requireTouristSession(req: Request): Promise<{ sessionId: string; tripId: string; memberId: string; touristCode: string; displayName: string } | null> {
  const raw = req.headers.get('x-lttbd-tourist-session') || '';
  if (!raw) return null;
  return verifyToken(raw);
}

export function computeEffectiveStatus(
  sharingEnabled: boolean,
  loc: { sharing_status?: string; updated_at?: string; captured_at?: string } | undefined,
  staleThresholdSec = 240
): 'sharing' | 'disabled' | 'unavailable' | 'offline' {
  if (!sharingEnabled) return 'disabled';
  if (!loc) return 'unavailable';
  if (loc.sharing_status === 'disabled') return 'disabled';
  if (loc.sharing_status === 'unavailable') return 'unavailable';
  const ts = loc.updated_at || loc.captured_at;
  if (!ts) return 'unavailable';
  const ageSec = (Date.now() - new Date(ts).getTime()) / 1000;
  return ageSec > staleThresholdSec ? 'offline' : 'sharing';
}

export function isResolvedStatus(st: string): boolean {
  return ['resolved', 'Resolved', 'Closed', 'Cancelled'].includes(st);
}

export function getDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function appendAuditLog(params: {
  tripId: string | null;
  actorLabel: string;
  action: string;
  details?: Record<string, unknown>;
}) {
  const sb = getServiceClient();
  await sb.from('audit_logs').insert({
    trip_id: params.tripId,
    actor_label: params.actorLabel,
    action: params.action,
    details: params.details || {}
  });
}
