export type AppLang = 'en' | 'bn';

const LANG_KEY = 'lttbd_lang';

export function getSavedLang(): AppLang {
  if (typeof window === 'undefined') return 'en';
  return localStorage.getItem(LANG_KEY) === 'bn' ? 'bn' : 'en';
}

export function setSavedLang(lang: AppLang): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LANG_KEY, lang);
  window.dispatchEvent(new CustomEvent('lttbd-lang-change', { detail: lang }));
}

const HONORIFIC_PREFIXES = new Set([
  'md',
  'md.',
  'mohammad',
  'mohammed',
  'muhammad',
  'mr',
  'mr.',
  'mrs',
  'mrs.',
  'ms',
  'ms.',
  'miss',
  'dr',
  'dr.',
  'prof',
  'prof.',
  'engr',
  'engr.',
  'haji',
  'alhaj',
  'al-haj',
  'syed',
  'shaikh',
  'sheikh',
  'sk',
  'sk.'
]);

/**
 * Returns a warm, natural first name while skipping common Bangladeshi/South Asian prefixes like MD / MD. / MR.
 * Example: "MD RAHIM UDDIN" -> "Rahim"
 */
export function getFriendlyFirstName(fullName?: string | null): string {
  const clean = String(fullName || '').trim();
  if (!clean) return 'Traveller';
  const parts = clean.split(/\s+/).filter(Boolean);
  const chosen = parts.find((p) => !HONORIFIC_PREFIXES.has(p.toLowerCase())) || parts[0];
  return chosen.charAt(0).toUpperCase() + chosen.slice(1).toLowerCase();
}

/**
 * Replaces raw email addresses like traanik00@gmail.com with a clean staff display name.
 */
export function formatStaffDisplayName(name?: string | null, email?: string | null, role?: string | null): string {
  const cleanName = String(name || '').trim();
  const base =
    cleanName && !cleanName.includes('@')
      ? cleanName
      : String(email || 'Tour Leader')
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\d+$/g, '')
          .trim() || 'Tour Leader';
  const titled = base
    .split(/\s+/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
    .join(' ');
  const roleLabel =
    role === 'super_admin' || role === 'main_admin'
      ? 'Lead Admin'
      : role === 'trip_organizer'
      ? 'Tour Organizer'
      : role === 'tour_leader'
      ? 'Tour Leader'
      : role === 'assistant_leader'
      ? 'Assistant Leader'
      : role === 'responder'
      ? 'Field Responder'
      : role
      ? 'Tour Manager'
      : '';
  return roleLabel ? `${titled} · ${roleLabel}` : titled;
}

/**
 * Formats ISO date range cleanly: "30 Nov – 2 Dec 2026"
 */
export function formatTripDateRange(start?: string | null, end?: string | null): string {
  if (!start && !end) return 'Dates TBA';
  const parse = (s?: string | null) => {
    if (!s) return null;
    const d = new Date(s.length === 10 ? `${s}T12:00:00` : s);
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const d1 = parse(start);
  const d2 = parse(end);
  const fmt = (d: Date, withYear: boolean) =>
    d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      ...(withYear ? { year: 'numeric' } : {})
    });
  if (d1 && d2) {
    const sameYear = d1.getFullYear() === d2.getFullYear();
    return `${fmt(d1, !sameYear)} – ${fmt(d2, true)}`;
  }
  return d1 ? fmt(d1, true) : d2 ? fmt(d2, true) : `${start || ''} – ${end || ''}`;
}

export const UI_TEXT = {
  en: {
    liveMap: 'Live Map',
    messages: 'Chat',
    essentials: 'Essentials',
    taxiCard: 'Taxi Card',
    helpline: 'HELPLINE',
    callHelpline: 'Call Helpline',
    sosHelp: 'SOS HELP',
    sosActive: 'SOS ACTIVE',
    sharingOn: 'Location ON',
    sharingPaused: 'Resume GPS',
    sharingUnavailable: 'GPS Unavailable',
    sharingOffline: 'Reconnecting',
    nextStop: 'Next Meeting Point',
    onMyWay: "On my way ✓",
    showToTaxi: 'Show to Taxi',
    sharePin: 'Share Pin',
    hotelAirport: 'Hotel & Airport',
    confirmPresent: "✓ I'm Here",
    rollCallActive: 'Roll Call Active',
    goodDay: 'Good day',
    backToMap: 'Back to Live Map',
    currencyTitle: 'Quick BDT Currency Converter',
    timeTitle: 'Local vs Dhaka Time'
  },
  bn: {
    liveMap: 'লাইভ ম্যাপ',
    messages: 'চ্যাট',
    essentials: 'তথ্য ও হোটেল',
    taxiCard: 'ট্যাক্সি কার্ড',
    helpline: 'হেল্পলাইন',
    callHelpline: 'কল করুন',
    sosHelp: 'জরুরি সাহায্য',
    sosActive: 'SOS চালু আছে',
    sharingOn: 'লোকেশন চালু',
    sharingPaused: 'GPS চালু করুন',
    sharingUnavailable: 'GPS বন্ধ আছে',
    sharingOffline: 'পুনঃসংযোগ হচ্ছে',
    nextStop: 'পরবর্তী মিটিং পয়েন্ট',
    onMyWay: 'আমি আসছি ✓',
    showToTaxi: 'ট্যাক্সি কার্ড',
    sharePin: 'লোকেশন পাঠান',
    hotelAirport: 'হোটেল ও ফ্লাইট',
    confirmPresent: '✓ আমি উপস্থিত আছি',
    rollCallActive: 'হাজিরা চলছে',
    goodDay: 'শুভ দিন',
    backToMap: 'লাইভ ম্যাপে ফিরুন',
    currencyTitle: 'দ্রুত টাকা (BDT) কনভার্টার',
    timeTitle: 'স্থানীয় ও ঢাকার সময়'
  }
} as const;
