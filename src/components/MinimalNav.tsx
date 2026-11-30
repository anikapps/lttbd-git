'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import type { SharingStatus } from '@/types/lttbd';
import BrandIdentity from '@/components/BrandIdentity';
import { apiFetch, getQueryParam } from '@/lib/api-client';
import { AppLang, getSavedLang, setSavedLang, UI_TEXT } from '@/lib/i18n';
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
  Globe,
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
  const isTouristArea = pathname.startsWith('/trip');
  const isAdminArea = pathname.startsWith('/admin');
  const isJoinArea = pathname.startsWith('/join');
  const pathParts = pathname.split('/');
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

  const links: Array<{ href: string; label: string; icon: LucideIcon; exact?: boolean }> = isTouristArea && currentTripId
    ? [
        { href: `/trip?id=${encodeURIComponent(currentTripId || '')}`, label: 'Live map', icon: MapPin, exact: true },
        { href: `/trip/chat?id=${encodeURIComponent(currentTripId || '')}`, label: chatCount !== undefined ? `Messages ${chatCount}` : 'Messages', icon: MessageCircle },
        { href: `/trip/essentials?id=${encodeURIComponent(currentTripId || '')}`, label: 'Trip essentials', icon: Building2 }
      ]
    : isAdminArea
      ? [
          { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
          ...(currentTripId ? [{ href: `/admin/trip?id=${encodeURIComponent(currentTripId || '')}`, label: 'Trip command', icon: ShieldCheck }] : [])
        ]
      : isJoinArea
        ? [{ href: '/', label: 'Back to home', icon: Home, exact: true }]
        : [
            { href: '/#features', label: 'Features', icon: Compass },
            { href: '/admin', label: 'Operations portal', icon: ShieldCheck },
            { href: '/join', label: 'Join a trip', icon: UserRoundPlus }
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
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href) && item.href !== '/#features';
              return (
                <Link key={item.href} href={item.href} className={`ltt-nav-link${active ? ' is-active' : ''}`}>
                  <Icon size={15} strokeWidth={2.1} />
                  <span>{item.label}</span>
                  {item.href.includes('/chat') && hasActiveSos && <i className="ltt-nav-alert-dot" aria-label="Active help request" />}
                </Link>
              );
            })}
          </nav>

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
                  ? `${organizerName || 'Tour Organizer'}: ${organizerContact}`
                  : hasActiveSos
                    ? 'Active SOS Alert — Tour Operations has your request.'
                    : '24/7 Tour Support & Emergency Assistance'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {organizerContact && (
                <>
                  <a
                    href={`tel:${organizerContact.replace(/[^+\d]/g, '')}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 text-xs font-extrabold shadow-sm transition"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {t.callHelpline}
                  </a>
                  <a
                    href={`https://wa.me/${organizerContact.replace(/[^\d]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 px-2.5 py-1.5 text-xs font-bold transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-300" />
                    WhatsApp
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={() => setSosModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-extrabold shadow-sm transition ring-1 ring-rose-400/60"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                {hasActiveSos ? t.sosActive : t.sosHelp}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global SOS Modal */}
      {sosModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-rose-200">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-extrabold text-rose-700 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5" /> Request Immediate Help (SOS)
              </h2>
              <button type="button" onClick={() => setSosModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              Sends your name, contact details, and live GPS coordinates to Operations and opens an emergency chat.
            </p>
            {sosError && (
              <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">
                {sosError}
              </div>
            )}
            <form onSubmit={submitGlobalSos} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason</label>
                <select
                  value={sosCategory}
                  onChange={(e) => setSosCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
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
                <label className="block text-xs font-bold text-slate-700 mb-1">Note / Landmark</label>
                <input
                  type="text"
                  value={sosNote}
                  onChange={(e) => setSosNote(e.target.value)}
                  placeholder="Describe where you are or what you need..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSosModalOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingSos}
                  className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white py-2.5 text-xs font-extrabold shadow-sm"
                >
                  {sendingSos ? 'Sending...' : 'SEND SOS & CHAT'}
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
