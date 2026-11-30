'use client';

import { useEffect, useState } from 'react';

export type GuestLang = 'en' | 'bn';

const LANG_STORAGE_KEY = 'lttbd_guest_lang';

const HONORIFIC_PREFIXES = new Set([
  'MD',
  'MD.',
  'MOHAMMAD',
  'MOHAMMED',
  'MUHAMMAD',
  'MUHAMMED',
  'MOHD',
  'MOHD.',
  'MR',
  'MR.',
  'MRS',
  'MRS.',
  'MS',
  'MS.',
  'MISS',
  'DR',
  'DR.',
  'ENGR',
  'ENGR.',
  'PROF',
  'PROF.',
  'ALHAJ',
  'HAJI',
  'SYED',
  'SHAIKH',
  'SHEIKH'
]);

/**
 * Extracts a warm, culturally aware first name for greetings.
 * Skips Bangladeshi / South Asian honorific prefixes such as "MD", "MD.", "MR.", "DR."
 * so "MD RAHIM UDDIN" greets as "Rahim" instead of "MD".
 */
export function extractFriendlyFirstName(fullName?: string | null): string {
  if (!fullName || !fullName.trim()) return 'Traveller';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Traveller';

  let chosen = parts[0];
  for (let i = 0; i < parts.length; i++) {
    const upper = parts[i].toUpperCase();
    if (!HONORIFIC_PREFIXES.has(upper)) {
      chosen = parts[i];
      break;
    }
  }

  return chosen.charAt(0).toUpperCase() + chosen.slice(1).toLowerCase();
}

/**
 * Turns a raw admin name/email pair into a clean, professional display label
 * without exposing raw personal Gmail addresses to guests or duplicating "email (email)".
 */
export function formatStaffDisplayName(name?: string | null, email?: string | null): string {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim();

  if (cleanName && !cleanName.includes('@')) {
    return cleanName;
  }

  const source = cleanEmail || cleanName;
  if (!source) return 'Tour Leader';
  if (source.includes('@')) {
    const local = source.split('@')[0].replace(/[._-]+/g, ' ').replace(/\d+$/g, '').trim();
    if (local.length >= 2) {
      const titled = local
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
      return `${titled} · Operations`;
    }
  }
  return 'Tour Operations';
}

/**
 * Formats an ISO date range like ("2026-11-30", "2026-12-02") into "30 Nov – 2 Dec 2026".
 */
export function formatFriendlyDateRange(startIso?: string | null, endIso?: string | null): string {
  if (!startIso && !endIso) return 'Dates TBD';
  const parse = (iso: string) => {
    const parts = iso.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  };
  const s = startIso ? parse(startIso) : null;
  const e = endIso ? parse(endIso) : null;
  if (!s && !e) return `${startIso || ''} – ${endIso || ''}`.trim();
  if (s && !e) return s.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  if (!s && e) return e.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  if (!s || !e) return '';

  const sameYear = s.getFullYear() === e.getFullYear();
  const sameMonth = sameYear && s.getMonth() === e.getMonth();
  const startFmt = sameMonth
    ? String(s.getDate())
    : sameYear
      ? s.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
      : s.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const endFmt = e.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${startFmt} – ${endFmt}`;
}

export interface TaxiPhrasePack {
  languageLabel: string;
  takeMeToHotel: string;
  callMyGuide: string;
}

/**
 * Detects destination country/city and returns a local-language phrase pack for the
 * fullscreen "Show to Taxi Driver" emergency helper card.
 */
export function getDestinationTaxiPhrases(destination?: string | null): TaxiPhrasePack {
  const dest = (destination || '').toLowerCase();
  if (/malaysia|kuala lumpur|langkawi|penang|genting|melaka|johor/.test(dest)) {
    return {
      languageLabel: 'Bahasa Melayu',
      takeMeToHotel: 'Tolong bawa saya ke hotel ini',
      callMyGuide: 'Jika perlu arah, sila hubungi ketua rombongan saya'
    };
  }
  if (/thailand|bangkok|phuket|pattaya|krabi|chiang mai/.test(dest)) {
    return {
      languageLabel: 'ไทย (Thai)',
      takeMeToHotel: 'กรุณาพาฉันไปที่โรงแรมนี้',
      callMyGuide: 'หากต้องการสอบถามเส้นทาง กรุณาโทรหาหัวหน้าทัวร์'
    };
  }
  if (/dubai|abu dhabi|uae|saudi|makkah|mecca|madinah|medina|jeddah|riyadh|qatar|doha|oman|egypt|cairo|jordan/.test(dest)) {
    return {
      languageLabel: 'العربية (Arabic)',
      takeMeToHotel: 'من فضلك خذني إلى هذا الفندق',
      callMyGuide: 'للمساعدة في العنوان، يرجى الاتصال بقائد المجموعة'
    };
  }
  if (/china|beijing|shanghai|guangzhou|shenzhen|hong kong|kunming/.test(dest)) {
    return {
      languageLabel: '中文 (Chinese)',
      takeMeToHotel: '请带我去这家酒店',
      callMyGuide: '如需问路，请联系我的领队'
    };
  }
  if (/turkey|istanbul|cappadocia|antalya|ankara/.test(dest)) {
    return {
      languageLabel: 'Türkçe (Turkish)',
      takeMeToHotel: 'Lütfen beni bu otele götürün',
      callMyGuide: 'Yol tarifi için lütfen tur liderimi arayın'
    };
  }
  if (/indonesia|bali|jakarta|bandung/.test(dest)) {
    return {
      languageLabel: 'Bahasa Indonesia',
      takeMeToHotel: 'Tolong antar saya ke hotel ini',
      callMyGuide: 'Jika perlu petunjuk arah, hubungi ketua rombongan saya'
    };
  }
  if (/bangladesh|dhaka|chittagong|chattogram|sylhet|cox|sajek|bandarban|rangamati|khulna|rajshahi/.test(dest)) {
    return {
      languageLabel: 'বাংলা (Bangla)',
      takeMeToHotel: 'অনুগ্রহ করে আমাকে এই হোটেলে নিয়ে যান',
      callMyGuide: 'ঠিকানার জন্য আমার ট্যুর লিডারকে কল করুন'
    };
  }
  if (/india|kolkata|delhi|mumbai|kashmir|darjeeling|sikkim|jaipur|agra/.test(dest)) {
    return {
      languageLabel: 'हिन्दी (Hindi)',
      takeMeToHotel: 'कृपया मुझे इस होटल ले चलें',
      callMyGuide: 'रास्ते के लिए कृपया मेरे टूर लीडर को कॉल करें'
    };
  }
  return {
    languageLabel: 'বাংলা (Bangla)',
    takeMeToHotel: 'অনুগ্রহ করে আমাকে এই হোটেলে নিয়ে যান',
    callMyGuide: 'ঠিকানার জন্য আমার ট্যুর লিডারকে কল করুন'
  };
}

export interface CurrencyRateOption {
  code: string;
  name: string;
  symbol: string;
  /** Approximate indicative BDT per 1 unit of foreign currency (for quick offline estimates). */
  bdtPerUnit: number;
}

export const TRAVEL_CURRENCIES: CurrencyRateOption[] = [
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM', bdtPerUnit: 27.5 },
  { code: 'THB', name: 'Thai Baht', symbol: '฿', bdtPerUnit: 3.55 },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED', bdtPerUnit: 33.2 },
  { code: 'SAR', name: 'Saudi Riyal', symbol: 'SAR', bdtPerUnit: 32.5 },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', bdtPerUnit: 91.0 },
  { code: 'USD', name: 'US Dollar', symbol: '$', bdtPerUnit: 122.0 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', bdtPerUnit: 1.44 }
];

export function guessCurrencyForDestination(destination?: string | null): string {
  const d = (destination || '').toLowerCase();
  if (/malaysia|kuala lumpur|langkawi|penang/.test(d)) return 'MYR';
  if (/thailand|bangkok|phuket|pattaya|krabi/.test(d)) return 'THB';
  if (/dubai|abu dhabi|uae/.test(d)) return 'AED';
  if (/saudi|makkah|mecca|madinah|medina|jeddah|umrah/.test(d)) return 'SAR';
  if (/singapore/.test(d)) return 'SGD';
  if (/india|kolkata|delhi|kashmir|darjeeling/.test(d)) return 'INR';
  return 'USD';
}

export const GUEST_UI_COPY = {
  en: {
    liveMap: 'Live Map',
    messages: 'Messages',
    essentials: 'Essentials',
    helpline: 'HELPLINE',
    callHelpline: 'Call Leader',
    whatsapp: 'WhatsApp',
    sosHelp: 'SOS Help',
    sosActive: 'SOS Active',
    sharingOn: 'Live GPS On',
    sharingPaused: 'GPS Paused',
    resumeGps: 'Resume Live GPS',
    showToTaxi: 'Show to Taxi',
    sharePin: 'Share Pin',
    hotelAirport: 'Hotel & Info',
    nextMeetingPoint: 'Next Meeting Point',
    tapForDirections: 'Tap for walking directions',
    rollCallActive: 'Bus / Group Roll Call Active',
    confirmPresent: "I'm Here (Check In)",
    goodDay: 'Good day',
    backToMap: 'Back to Live Map',
    logout: 'Log out'
  },
  bn: {
    liveMap: 'লাইভ ম্যাপ',
    messages: 'মেসেজ',
    essentials: 'ট্রিপ তথ্য',
    helpline: 'হেল্পলাইন',
    callHelpline: 'কল করুন',
    whatsapp: 'হোয়াটসঅ্যাপ',
    sosHelp: 'জরুরি সাহায্য',
    sosActive: 'জরুরি চালু',
    sharingOn: 'লোকেশন চালু',
    sharingPaused: 'লোকেশন বন্ধ',
    resumeGps: 'লোকেশন চালু করুন',
    showToTaxi: 'ট্যাক্সি কার্ড',
    sharePin: 'লোকেশন পাঠান',
    hotelAirport: 'হোটেল ও তথ্য',
    nextMeetingPoint: 'পরবর্তী মিটিং পয়েন্ট',
    tapForDirections: 'রাস্তা দেখতে ট্যাপ করুন',
    rollCallActive: 'গ্রুপ হাজিরা চলছে',
    confirmPresent: 'আমি উপস্থিত আছি',
    goodDay: 'শুভ দিন',
    backToMap: 'লাইভ ম্যাপে ফিরুন',
    logout: 'লগ আউট'
  }
} as const;

export function useGuestLang(): [GuestLang, (next: GuestLang) => void] {
  const [lang, setLangState] = useState<GuestLang>('en');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'bn' || saved === 'en') setLangState(saved);
    } catch {}
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_STORAGE_KEY && (e.newValue === 'bn' || e.newValue === 'en')) {
        setLangState(e.newValue);
      }
    };
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<GuestLang>).detail;
      if (detail === 'bn' || detail === 'en') setLangState(detail);
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('lttbd-lang-change', onCustom);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('lttbd-lang-change', onCustom);
    };
  }, []);

  const setLang = (next: GuestLang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent('lttbd-lang-change', { detail: next }));
    } catch {}
  };

  return [lang, setLang];
}
