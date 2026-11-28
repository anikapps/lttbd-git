'use client';

export interface SavedGuestCredential {
  fullName: string;
  identifier: string;
  maskedIdentifier: string;
  tripName?: string;
  savedAt: number;
}

const GUEST_CREDS_KEY = 'lttbd_saved_guest_credentials_v1';
const ADMIN_EMAIL_KEY = 'lttbd_saved_admin_email_v1';

export function maskCredentialIdentifier(raw: string): string {
  const cleaned = raw.trim();
  if (cleaned.length <= 4) return cleaned;
  return `${cleaned.slice(0, 2)}${'*'.repeat(Math.max(2, cleaned.length - 4))}${cleaned.slice(-2)}`;
}

export function loadSavedGuestCredentials(): SavedGuestCredential[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GUEST_CREDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedGuestCredential =>
        item &&
        typeof item.fullName === 'string' &&
        typeof item.identifier === 'string' &&
        item.fullName.trim().length > 0 &&
        item.identifier.trim().length > 0
    );
  } catch {
    return [];
  }
}

export function saveGuestCredential(entry: {
  fullName: string;
  identifier: string;
  tripName?: string;
}): SavedGuestCredential[] {
  if (typeof window === 'undefined') return [];
  const fullName = entry.fullName.trim();
  const identifier = entry.identifier.trim();
  if (!fullName || !identifier) return loadSavedGuestCredentials();

  const existing = loadSavedGuestCredentials().filter(
    (c) =>
      !(
        c.fullName.toLowerCase() === fullName.toLowerCase() &&
        c.identifier.toLowerCase() === identifier.toLowerCase()
      )
  );
  const next: SavedGuestCredential[] = [
    {
      fullName,
      identifier,
      maskedIdentifier: maskCredentialIdentifier(identifier),
      tripName: entry.tripName,
      savedAt: Date.now()
    },
    ...existing
  ].slice(0, 5);

  try {
    window.localStorage.setItem(GUEST_CREDS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors on private browsing modes
  }
  return next;
}

export function removeSavedGuestCredential(fullName?: string, identifier?: string): SavedGuestCredential[] {
  if (typeof window === 'undefined') return [];
  try {
    if (!fullName && !identifier) {
      window.localStorage.removeItem(GUEST_CREDS_KEY);
      return [];
    }
    const next = loadSavedGuestCredentials().filter(
      (c) =>
        !(
          c.fullName.toLowerCase() === (fullName || '').toLowerCase() &&
          c.identifier.toLowerCase() === (identifier || '').toLowerCase()
        )
    );
    window.localStorage.setItem(GUEST_CREDS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function loadSavedAdminEmail(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(ADMIN_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function saveAdminEmail(email: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (email.trim()) {
      window.localStorage.setItem(ADMIN_EMAIL_KEY, email.trim().toLowerCase());
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Prompts Chromium/Android browsers supporting the Credential Management API
 * to save the user's login so the browser suggests it on future visits.
 */
export async function storeBrowserPasswordCredential(
  id: string,
  password: string,
  name?: string
): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const win = window as unknown as {
      PasswordCredential?: new (data: { id: string; password: string; name?: string }) => Credential;
    };
    if (navigator.credentials && typeof navigator.credentials.store === 'function' && win.PasswordCredential) {
      const cred = new win.PasswordCredential({
        id: id.trim(),
        password: password.trim(),
        name: (name || id).trim()
      });
      await navigator.credentials.store(cred);
    }
  } catch {
    // Browser does not support PasswordCredential or user dismissed prompt
  }
}
