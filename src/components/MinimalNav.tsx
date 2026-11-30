'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import type { SharingStatus } from '@/types/lttbd';
import BrandIdentity from '@/components/BrandIdentity';
import { apiFetch, getQueryParam } from '@/lib/api-client';
<<<<<<< HEAD
import { GUEST_UI_COPY, useGuestLang } from '@/lib/ux-helpers';
=======
import { AppLang, getSavedLang, setSavedLang, UI_TEXT } from '@/lib/i18n';
>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229
import {
  Compass,
  Home,
  MapPin,
  MessageCircle,
  Building2,
  ShieldCheck,
  ShieldAlert,
  UserRoundPlus,
  Radio,
  WifiOff,
  LayoutDashboard,
  Phone,
<<<<<<< HEAD
  Globe2,
=======
  Globe,
>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229
  X
} from 'lucide-react';

interface MinimalNavProps {
  tripId?: string;
  tripName?: string;
  touristLabel?: string;
  userName?: string;
  role?: string;
  onlineCount?: number;
  chatCount?: number;
  hasActiveSos?: boolean;
  organizerContact?: string;
  organizerName?: string;
  sharingEnabled?: boolean;
  sharingStatus?: SharingStatus;
  onToggleSharing?: () => void;
}

export function MinimalNav({
  tripId,
  tripName: _tripName = 'LTT BD',
  touristLabel,
  userName,
  role: _role,
  onlineCount: _onlineCount,
  chatCount,
  hasActiveSos = false,
  organizerContact,
  organizerName,
  sharingEnabled,
  sharingStatus,
  onToggleSharing
}: MinimalNavProps) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [lang, setLang] = useGuestLang();
  const t = GUEST_UI_COPY[lang];

  const isTouristArea = pathname.startsWith('/trip');
  const isAdminArea = pathname.startsWith('/admin');
  const isJoinArea = pathname.startsWith('/join');
  const currentTripId = tripId || getQueryParam('id') || undefined;

  const [lang, setLang] = useState<AppLang>('en');
  useEffect(() => {
    setLang(getSavedLang());
    const handler = (e: Event) => {
      const next = (e as CustomEvent<AppLang>).detail;
      if (next === 'en' || next === 'bn') setLang(next);
    };
    window.addEventListener('lttbd-lang-change', handler);
    return () => window.removeEventListener('lttbd-lang-change', handler);
  }, []);
  const t = UI_TEXT[lang];
  const toggleLang = () => {
    const next: AppLang = lang === 'en' ? 'bn' : 'en';
    setLang(next);
    setSavedLang(next);
  };

  // Persistent SOS modal available on every tourist page
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [sosCategory, setSosCategory] = useState('Lost / separated from group');
  const [sosNote, setSosNote] = useState('');
  const [sendingSos, setSendingSos] = useState(false);
  const [sosError, setSosError] = useState('');

  const brandHref = isTouristArea && currentTripId ? `/trip?id=${encodeURIComponent(currentTripId)}` : isAdminArea ? '/admin' : '/';

  const mapHref = currentTripId ? `/trip?id=${encodeURIComponent(currentTripId)}` : '/trip';
  const chatHref = currentTripId ? `/trip/chat?id=${encodeURIComponent(currentTripId)}` : '/trip/chat';
  const essentialsHref = currentTripId ? `/trip/essentials?id=${encodeURIComponent(currentTripId)}` : '/trip/essentials';

  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const isMapActive = normalizedPath === '/trip';
  const isChatActive = normalizedPath === '/trip/chat';
  const isEssentialsActive = normalizedPath === '/trip/essentials';

  const links: Array<{ href: string; label: string; icon: LucideIcon; active: boolean }> = isTouristArea && currentTripId
    ? [
        { href: mapHref, label: t.liveMap, icon: MapPin, active: isMapActive },
        {
          href: chatHref,
          label: chatCount !== undefined && chatCount > 0 ? `${t.messages} (${chatCount})` : t.messages,
          icon: MessageCircle,
          active: isChatActive
        },
        { href: essentialsHref, label: t.essentials, icon: Building2, active: isEssentialsActive }
      ]
    : isAdminArea
      ? [
          { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, active: normalizedPath === '/admin' },
          ...(currentTripId
            ? [{ href: `/admin/trip?id=${encodeURIComponent(currentTripId)}`, label: 'Trip command', icon: ShieldCheck, active: normalizedPath === '/admin/trip' }]
            : [])
        ]
      : isJoinArea
        ? [{ href: '/', label: 'Back to home', icon: Home, active: false }]
        : [
            { href: '/#features', label: 'Features', icon: Compass, active: false },
            { href: '/admin', label: 'Operations portal', icon: ShieldCheck, active: false },
            { href: '/join', label: 'Join your trip', icon: UserRoundPlus, active: false }
          ];

  async function submitGlobalSos(e: React.FormEvent) {
    e.preventDefault();
    if (!currentTripId) return;
    setSosError('');
    setSendingSos(true);

    const sendReq = async (lat: number | null, lng: number | null, acc: number | null) => {
      try {
        const res = await apiFetch(`/api/tourist/trip/${currentTripId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'emergency_help',
            category: sosCategory,
            note: sosNote || sosCategory,
            latitude: lat,
            longitude: lng,
            accuracy: acc
          })
        });
        const data = await res.json();
        if (!res.ok) {
          setSosError(data.error || 'Could not send SOS. Please call your tour leader directly.');
          return;
        }
        setSosModalOpen(false);
        setSosNote('');
        router.push(`/trip/chat?id=${encodeURIComponent(currentTripId)}&sos=1`);
      } catch {
        setSosError('Network error sending SOS.');
      } finally {
        setSendingSos(false);
      }
    };

    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => sendReq(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
        () => sendReq(null, null, null),
        { enableHighAccuracy: true, timeout: 4000 }
      );
    } else {
      await sendReq(null, null, null);
    }
  }

  return (
    <>
      <header className="ltt-nav-wrap">
        <div className="ltt-nav-inner">
          <Link href={brandHref} className="ltt-nav-brand" aria-label={isTouristArea ? 'Live Map Home' : 'LTT BD home'}>
            <BrandIdentity tagline={touristLabel || userName || 'Group travel, in sync'} />
          </Link>

          <nav className="ltt-nav-links" aria-label="Main navigation">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} className={`ltt-nav-link${item.active ? ' is-active' : ''}`}>
                  <Icon size={15} strokeWidth={2.1} />
                  <span>{item.label}</span>
                  {item.href.includes('/chat') && hasActiveSos && <i className="ltt-nav-alert-dot" aria-label="Active help request" />}
                </Link>
              );
            })}
          </nav>

<<<<<<< HEAD
          <div className="flex items-center gap-2 ml-auto sm:ml-0">
            {isTouristArea && (
              <button
                type="button"
                onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
                title="Switch language (English / বাংলা)"
                className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 active:scale-95 text-[11px] font-extrabold text-slate-700 transition shrink-0"
              >
                <Globe2 className="w-3.5 h-3.5 text-brand-600" />
                <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
              </button>
            )}

            {typeof sharingEnabled === 'boolean' && onToggleSharing && (
              <button
                type="button"
                onClick={onToggleSharing}
                className={`ltt-gps-toggle${sharingEnabled && sharingStatus === 'sharing' ? ' is-on' : ''}${sharingEnabled && sharingStatus === 'unavailable' ? ' is-unavailable' : ''}`}
                aria-pressed={sharingEnabled}
              >
                {sharingEnabled && sharingStatus === 'sharing' ? <Radio size={15} /> : <WifiOff size={15} />}
                <span>
                  {!sharingEnabled
                    ? t.sharingPaused
                    : sharingStatus === 'unavailable'
                      ? 'GPS unavailable'
                      : sharingStatus === 'offline'
                        ? 'Reconnecting'
                        : t.sharingOn}
                </span>
=======
          <div className="flex items-center gap-2">
            {isTouristArea && (
              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 text-xs font-extrabold text-slate-800 transition"
                title="Switch English / বাংলা"
              >
                <Globe className="w-3.5 h-3.5 text-brand-600" />
                <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
              </button>
            )}
            {typeof sharingEnabled === 'boolean' && onToggleSharing && (
              <button type="button" onClick={onToggleSharing} className={`ltt-gps-toggle${sharingEnabled && sharingStatus === 'sharing' ? ' is-on' : ''}${sharingEnabled && sharingStatus === 'unavailable' ? ' is-unavailable' : ''}`} aria-pressed={sharingEnabled}>
                {sharingEnabled && sharingStatus === 'sharing' ? <Radio size={15} /> : <WifiOff size={15} />}
                <span>{!sharingEnabled ? t.sharingPaused : sharingStatus === 'unavailable' ? t.sharingUnavailable : sharingStatus === 'offline' ? t.sharingOffline : t.sharingOn}</span>
>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229
                <i />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Persistent Top {t.callHelpline} + SOS Emergency Bar on every Tourist page */}
      {isTouristArea && currentTripId && (
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-white/10 px-3 sm:px-4 py-2 text-white">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-300 shrink-0">
                <Phone className="w-3 h-3" /> {t.helpline}
              </span>
              <span className="text-xs font-semibold text-slate-100 truncate">
                {organizerContact
                  ? `${organizerName || 'Tour Leader'}: ${organizerContact}`
                  : hasActiveSos
                    ? 'Active SOS Alert — Tour Operations has your request.'
                    : '24/7 Tour Support & Group Assistance'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {organizerContact && (
                <>
                  <a
                    href={`tel:${organizerContact.replace(/[^+\d]/g, '')}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white px-3 py-1.5 text-xs font-extrabold shadow-sm transition"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {t.callHelpline}
                  </a>
                  <a
                    href={`https://wa.me/${organizerContact.replace(/[^\d]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 px-2.5 py-1.5 text-xs font-bold transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-300" />
                    {t.whatsapp}
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={() => setSosModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white px-3.5 py-1.5 text-xs font-extrabold shadow-sm transition ring-1 ring-rose-400/60"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                {hasActiveSos ? t.sosActive : t.sosHelp}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Thumb-Zone Bottom Navigation Bar for Tourist Pages */}
      {isTouristArea && currentTripId && (
        <nav className="ltt-mobile-bottom-nav" aria-label="Mobile trip navigation">
          <Link href={mapHref} className={`ltt-bottom-nav-item${isMapActive ? ' is-active' : ''}`}>
            <MapPin size={19} strokeWidth={2.2} />
            <span>{t.liveMap}</span>
          </Link>
          <Link href={chatHref} className={`ltt-bottom-nav-item${isChatActive ? ' is-active' : ''}`}>
            <MessageCircle size={19} strokeWidth={2.2} />
            <span>{t.messages}</span>
            {typeof chatCount === 'number' && chatCount > 0 && (
              <span className="ltt-bottom-nav-badge">{chatCount > 99 ? '99+' : chatCount}</span>
            )}
          </Link>
          <Link href={essentialsHref} className={`ltt-bottom-nav-item${isEssentialsActive ? ' is-active' : ''}`}>
            <Building2 size={19} strokeWidth={2.2} />
            <span>{t.essentials}</span>
          </Link>
          <button type="button" onClick={() => setSosModalOpen(true)} className="ltt-bottom-nav-item is-sos">
            <ShieldAlert size={19} strokeWidth={2.3} />
            <span>{hasActiveSos ? t.sosActive : t.sosHelp}</span>
          </button>
        </nav>
      )}

      {/* Global SOS Modal */}
      {sosModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-rose-200">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-extrabold text-rose-700 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5" />
                {lang === 'bn' ? 'জরুরি সাহায্য চান (SOS)' : 'Request Immediate Help (SOS)'}
              </h2>
              <button type="button" onClick={() => setSosModalOpen(false)} className="p-1 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              {lang === 'bn'
                ? 'আপনার নাম, ফোন নম্বর এবং লাইভ লোকেশন সাথে সাথে ট্যুর লিডারের কাছে পাঠানো হবে।'
                : 'Sends your name, contact details, and live GPS coordinates directly to your Tour Leader and opens live support chat.'}
            </p>
            {sosError && (
              <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700 font-semibold">
                {sosError}
              </div>
            )}
            <form onSubmit={submitGlobalSos} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'সমস্যার ধরন' : 'Reason'}
                </label>
                <select
                  value={sosCategory}
                  onChange={(e) => setSosCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 bg-white"
                >
                  <option>Lost / separated from group</option>
                  <option>Medical assistance</option>
                  <option>Accident / injury</option>
                  <option>Transport assistance</option>
                  <option>Safety / security concern</option>
                  <option>Cannot find meeting point</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'আপনি কোথায় আছেন / বিস্তারিত' : 'Note / Landmark'}
                </label>
                <input
                  type="text"
                  value={sosNote}
                  onChange={(e) => setSosNote(e.target.value)}
                  placeholder={lang === 'bn' ? 'কাছাকাছি কোনো দোকান বা হোটেলের নাম লিখুন...' : 'Describe where you are or what you need...'}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSosModalOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={sendingSos}
                  className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white py-2.5 text-xs font-extrabold shadow-sm transition"
                >
                  {sendingSos ? 'Sending...' : lang === 'bn' ? 'SOS পাঠান ও চ্যাট করুন' : 'SEND SOS & CHAT'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Native-feeling Sticky Mobile Bottom Tab Bar (Thumb Zone) */}
      {isTouristArea && currentTripId && (
        <nav
          aria-label="Mobile quick navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] px-2 py-1.5"
        >
          <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
            <Link
              href={`/trip?id=${encodeURIComponent(currentTripId)}`}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-extrabold transition ${
                pathname === '/trip' || pathname === '/trip/' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'
              }`}
            >
              <MapPin className="w-5 h-5 mb-0.5" />
              <span>{t.liveMap}</span>
            </Link>
            <Link
              href={`/trip/chat?id=${encodeURIComponent(currentTripId)}`}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-extrabold transition ${
                pathname.startsWith('/trip/chat') ? 'bg-blue-50 text-blue-700' : 'text-slate-600'
              }`}
            >
              <MessageCircle className="w-5 h-5 mb-0.5" />
              <span>{t.messages}</span>
              {hasActiveSos && <span className="absolute top-1 right-4 w-2 h-2 rounded-full bg-rose-600 animate-ping" />}
            </Link>
            <Link
              href={`/trip/essentials?id=${encodeURIComponent(currentTripId)}`}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-extrabold transition ${
                pathname.startsWith('/trip/essentials') ? 'bg-blue-50 text-blue-700' : 'text-slate-600'
              }`}
            >
              <Building2 className="w-5 h-5 mb-0.5" />
              <span>{t.essentials}</span>
            </Link>
            <button
              type="button"
              onClick={() => setSosModalOpen(true)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-extrabold transition ${
                hasActiveSos ? 'bg-rose-600 text-white shadow' : 'bg-rose-50 text-rose-700'
              }`}
            >
              <ShieldAlert className="w-5 h-5 mb-0.5" />
              <span>{t.sosHelp}</span>
            </button>
          </div>
        </nav>
      )}
    </>
  );
}

export default MinimalNav;
