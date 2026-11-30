'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getQueryParam } from '@/lib/api-client';
import Link from 'next/link';
import {
  Bell,
  Building2,
  Calendar,
  CheckSquare,
  Coins,
  LogOut,
  MapPin,
  Navigation,
  Phone,
  Plane,
  ShieldAlert,
  ArrowLeftRight
} from 'lucide-react';
import { MinimalNav } from '@/components/MinimalNav';
<<<<<<< HEAD
import type { AnnouncementItem, GroupChatMessage, TripEssentialHub } from '@/types/lttbd';
import {
  GUEST_UI_COPY,
  TRAVEL_CURRENCIES,
  extractFriendlyFirstName,
  formatFriendlyDateRange,
  formatStaffDisplayName,
  guessCurrencyForDestination,
  useGuestLang
} from '@/lib/ux-helpers';
=======
import { AppLang, getFriendlyFirstName, getSavedLang, UI_TEXT } from '@/lib/i18n';
import type { AnnouncementItem, TripEssentialHub } from '@/types/lttbd';
>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229

interface EssentialsState {
  trip: {
    id: string;
    name: string;
    destination: string;
    start_date: string;
    end_date: string;
    organizer_contact: string;
    essentials?: TripEssentialHub;
  };
  me: {
    id: string;
    tourist_code: string;
    display_name: string;
    subgroup_name: string;
  };
  announcements: AnnouncementItem[];
  groupMessages?: GroupChatMessage[];
}

export default function TripEssentialsPage() {
  const router = useRouter();
  const [lang] = useGuestLang();
  const t = GUEST_UI_COPY[lang];

  const [tripId, setTripId] = useState('');
  useEffect(() => {
    setTripId(getQueryParam('id'));
  }, []);

  const [data, setData] = useState<EssentialsState | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [loggingOut, setLoggingOut] = useState(false);
  const [lang, setLang] = useState<AppLang>('en');
  const [fxCurrency, setFxCurrency] = useState<'MYR' | 'THB' | 'AED' | 'SAR' | 'SGD' | 'USD'>('MYR');
  const [fxAmount, setFxAmount] = useState('100');
  const [fxRates, setFxRates] = useState<Record<string, number>>({
    MYR: 27.5,
    THB: 3.55,
    AED: 32.8,
    SAR: 32.1,
    SGD: 90.5,
    USD: 120.0
  });
  const [clockNow, setClockNow] = useState(() => new Date());

  useEffect(() => {
    setLang(getSavedLang());
    const onLang = (e: Event) => {
      const next = (e as CustomEvent<AppLang>).detail;
      if (next === 'en' || next === 'bn') setLang(next);
    };
    window.addEventListener('lttbd-lang-change', onLang);
    const tmr = setInterval(() => setClockNow(new Date()), 30000);
    return () => {
      window.removeEventListener('lttbd-lang-change', onLang);
      clearInterval(tmr);
    };
  }, []);
  const t = UI_TEXT[lang];

  // Offline Travel Currency Converter state
  const [currencyCode, setCurrencyCode] = useState('MYR');
  const [foreignAmount, setForeignAmount] = useState('100');

  useEffect(() => {
    if (!tripId) return;
    const saved = localStorage.getItem(`lttbd_checklist_${tripId}`);
    if (saved) {
      try {
        setCheckedIds(JSON.parse(saved));
      } catch {}
    }

    apiFetch(`/api/tourist/trip/${tripId}`)
      .then(async (r) => {
        if (r.status === 401) {
          router.push('/join');
          return;
        }
        if (r.ok) {
          const json = (await r.json()) as EssentialsState;
          setData(json);
          setCurrencyCode(guessCurrencyForDestination(json.trip?.destination));
          localStorage.setItem(`lttbd_essentials_cache_${tripId}`, JSON.stringify(json));
        }
      })
      .catch(() => {
        const cached = localStorage.getItem(`lttbd_essentials_cache_${tripId}`);
        if (cached) {
          try {
            const parsed = JSON.parse(cached) as EssentialsState;
            setData(parsed);
            setCurrencyCode(guessCurrencyForDestination(parsed.trip?.destination));
          } catch {}
        }
      });
  }, [tripId, router]);

  function toggleChecklist(id: string) {
    setCheckedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem(`lttbd_checklist_${tripId}`, JSON.stringify(next));
      return next;
    });
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      if (!tripId) return;
      await apiFetch(`/api/tourist/trip/${tripId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout_tourist' })
      });
      localStorage.setItem('lttbd_loc_pref', 'disabled');
      router.push('/join');
    } finally {
      setLoggingOut(false);
    }
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm font-semibold text-slate-600">
        Loading Trip Essentials...
      </div>
    );
  }

<<<<<<< HEAD
  const firstName = extractFriendlyFirstName(data.me.display_name);
=======
  const firstName = getFriendlyFirstName(data.me.display_name);
>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229
  const ess = data.trip.essentials;
  const latestAnn = data.announcements[0];
  const flights = ess?.flights || [];
  const checklist = ess?.checklist || [
    { id: 'c1', label: 'Passport & printed visa copy', category: 'Documents' as const, required: true },
    { id: 'c2', label: 'Return flight ticket & hotel voucher', category: 'Documents' as const, required: true },
    { id: 'c3', label: 'Power bank & universal travel adapter', category: 'Packing' as const, required: false }
  ];

  const hotelDirections =
    typeof ess?.hotel_lat === 'number' && typeof ess?.hotel_lng === 'number'
      ? `https://www.google.com/maps/dir/?api=1&destination=${ess.hotel_lat},${ess.hotel_lng}&travelmode=driving`
      : ess?.hotel_name
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ess.hotel_name} ${ess.hotel_address || data.trip.destination}`)}`
        : null;

  const selectedCurrency = TRAVEL_CURRENCIES.find((c) => c.code === currencyCode) || TRAVEL_CURRENCIES[0];
  const parsedAmount = Number(foreignAmount);
  const bdtEstimate = !Number.isNaN(parsedAmount) && parsedAmount >= 0 ? Math.round(parsedAmount * selectedCurrency.bdtPerUnit) : 0;

  const organizerPhone = ess?.organizer_hotline || data.trip.organizer_contact || '';
  const hasPoliceOrMedical = Boolean(ess?.local_emergency_police || ess?.local_emergency_medical);
  const hasEmbassy = Boolean(ess?.embassy_phone);

  return (
<<<<<<< HEAD
    <div className="ltt-essentials-page ltt-has-bottom-nav min-h-screen bg-slate-50 flex flex-col">
=======
    <div className="min-h-screen bg-slate-50 flex flex-col pb-20 md:pb-6">
>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229
      <MinimalNav
        role="tourist"
        tripId={tripId}
        tripName={data.trip.name}
        userName={`${data.me.display_name} (${data.me.tourist_code})`}
        chatCount={data.groupMessages?.length}
        organizerContact={organizerPhone}
        organizerName={ess?.organizer_name || 'Tour Leader'}
      />

      <main className="max-w-4xl w-full mx-auto px-4 py-6 space-y-5 flex-1">
        {/* Greeting Header */}
<<<<<<< HEAD
        <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-6 shadow-lg border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-blue-300">
              {data.trip.name} · {formatFriendlyDateRange(data.trip.start_date, data.trip.end_date)}
            </span>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-emerald-300 border border-white/15">
              Offline Ready
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight">
            {t.goodDay}, {firstName}!
          </h1>
=======
        <section className="rounded-3xl bg-gradient-to-br from-slate-900 to-blue-950 text-white p-6 shadow-lg">
          <div className="text-xs font-bold uppercase tracking-wider text-blue-300">{data.trip.name}</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">{t.goodDay}, {firstName}!</h1>
>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229
          <p className="text-sm text-blue-100 mt-1">
            {lang === 'bn'
              ? `${data.trip.destination}-এর হোটেল, ফ্লাইট, সময়সূচি ও জরুরি নম্বর সব এক জায়গায়।`
              : `Your Trip Essentials for ${data.trip.destination} — hotel, flights, itinerary, and quick tools cached offline.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`/trip?id=${encodeURIComponent(tripId)}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-blue-50 active:scale-95 text-slate-900 px-4 py-2 text-xs font-extrabold shadow-sm transition"
            >
              <MapPin className="w-3.5 h-3.5 text-blue-700" /> {t.backToMap}
            </Link>
          </div>
        </section>

        {/* Smart Travel Companion Strip: Offline BDT Currency Converter + Dhaka Time */}
        <section className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                💱 {t.currencyTitle}
              </h2>
              <select
                value={fxCurrency}
                onChange={(e) => setFxCurrency(e.target.value as 'MYR' | 'THB' | 'AED' | 'SAR' | 'SGD' | 'USD')}
                className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-extrabold text-slate-900"
              >
                <option value="MYR">MYR (Malaysia)</option>
                <option value="THB">THB (Thailand)</option>
                <option value="AED">AED (Dubai/UAE)</option>
                <option value="SAR">SAR (Saudi/Umrah)</option>
                <option value="SGD">SGD (Singapore)</option>
                <option value="USD">USD (US Dollar)</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                value={fxAmount}
                onChange={(e) => setFxAmount(e.target.value)}
                className="w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm font-extrabold text-slate-900"
              />
              <span className="text-xs font-bold text-slate-500">{fxCurrency} =</span>
              <span className="text-lg font-black text-emerald-700">
                ৳{Math.round((Number(fxAmount) || 0) * (fxRates[fxCurrency] || 0)).toLocaleString()}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex gap-1">
                {['10', '50', '100', '500'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setFxAmount(preset)}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <label className="text-[11px] text-slate-500 flex items-center gap-1">
                Rate:
                <input
                  type="number"
                  step="0.1"
                  value={fxRates[fxCurrency]}
                  onChange={(e) =>
                    setFxRates((prev) => ({ ...prev, [fxCurrency]: Number(e.target.value) || 0 }))
                  }
                  className="w-16 rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-bold text-slate-700"
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              🕒 {t.timeTitle}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="text-[10px] font-bold uppercase text-slate-500">Your Local Time</div>
                <div className="text-lg font-black text-slate-900 mt-0.5">
                  {clockNow.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                <div className="text-[10px] font-bold uppercase text-emerald-700">Dhaka (BDT)</div>
                <div className="text-lg font-black text-emerald-900 mt-0.5">
                  {clockNow.toLocaleTimeString('en-US', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
            <div className="text-[11px] text-slate-500">
              Works 100% offline — helpful for calling family in Bangladesh and checking tour timings.
            </div>
          </div>
        </section>

        {/* Latest Announcement */}
        {latestAnn && (
          <section className="rounded-2xl bg-amber-50 border border-amber-200 p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-800">
              <Bell className="w-4 h-4" /> Latest announcement · {latestAnn.priority}
            </div>
            <div className="text-base font-bold text-slate-900 mt-1">{latestAnn.title}</div>
            <p className="text-sm text-slate-700 mt-0.5">{latestAnn.body}</p>
            <div className="text-[11px] text-slate-500 mt-2">
              From {formatStaffDisplayName(latestAnn.created_by, latestAnn.created_by)} · {new Date(latestAnn.created_at).toLocaleString()}
            </div>
          </section>
        )}

        {/* Hotels & Flights */}
        <div className="grid sm:grid-cols-2 gap-4">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-700" /> Hotels &amp; Accommodation
            </h2>
            <div className="mt-3 text-sm font-bold text-slate-900">{ess?.hotel_name || 'Hotel details pending'}</div>
            <div className="text-xs text-slate-600 mt-0.5">{ess?.hotel_address || 'Address will appear once confirmed by your tour leader.'}</div>
            <div className="mt-4 flex flex-wrap gap-2">
              {hotelDirections && (
                <a
                  href={hotelDirections}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 active:scale-95 text-white px-3.5 py-2 text-xs font-bold transition"
                >
                  <Navigation className="w-3.5 h-3.5" /> Directions
                </a>
              )}
              {ess?.hotel_phone && (
                <a
                  href={`tel:${ess.hotel_phone.replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2 text-xs font-semibold transition"
                >
                  <Phone className="w-3.5 h-3.5" /> {ess.hotel_phone}
                </a>
              )}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Plane className="w-4 h-4 text-indigo-700" /> Flight &amp; Airport Details
            </h2>
            <div className="mt-3 text-sm font-bold text-slate-900">{ess?.airport_name || 'Airport details pending'}</div>
            {ess?.airport_terminal && <div className="text-xs text-slate-600 mt-0.5">{ess.airport_terminal}</div>}
            {flights.length > 0 ? (
              <div className="mt-3 space-y-2">
                {flights.map((f) => (
                  <div key={f.id} className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-xs">
                    <div className="font-bold text-slate-900">{f.airline} {f.flight_number} · {f.route}</div>
                    <div className="text-slate-600">{f.departure_time} → {f.arrival_time} · Baggage: {f.baggage_allowance}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-2 text-xs text-slate-500">Flight schedule &amp; baggage info will appear here.</div>
            )}
          </section>
        </div>

        {/* Offline Quick BDT Currency Converter (Tourist Utility) */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-600" /> Quick Shopping Currency Helper (BDT)
            </h2>
            <span className="text-[11px] font-semibold text-slate-400">Indicative offline rate</span>
          </div>
          <div className="grid sm:grid-cols-12 gap-3 items-center">
            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Currency</label>
              <select
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 bg-white"
              >
                {TRAVEL_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Amount ({selectedCurrency.symbol})</label>
              <input
                type="number"
                min={0}
                value={foreignAmount}
                onChange={(e) => setForeignAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900"
              />
            </div>
            <div className="sm:col-span-5">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-extrabold uppercase text-emerald-700">Approx. Bangladeshi Taka</div>
                  <div className="text-lg font-black text-slate-900">৳ {bdtEstimate.toLocaleString()}</div>
                </div>
                <ArrowLeftRight className="w-4 h-4 text-emerald-600 shrink-0" />
              </div>
            </div>
          </div>
        </section>

        {/* Daily Itinerary */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-3">
            <Calendar className="w-4 h-4 text-emerald-700" /> Daily Travel Itinerary
          </h2>
          {ess?.itinerary && ess.itinerary.length > 0 ? (
            <div className="space-y-2.5">
              {ess.itinerary.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 flex flex-wrap justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-blue-700">{item.day_label} · {item.time_label}</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">{item.title}</div>
                    {item.notes && <div className="text-xs text-slate-600 mt-0.5">{item.notes}</div>}
                  </div>
                  <div className="text-xs font-semibold text-slate-500">{item.location_name}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">Your day-by-day tour schedule will appear here once published by your tour leader.</p>
          )}
        </section>

        {/* Travel Checklist */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-blue-700" /> Travel Checklist
            </h2>
            <span className="text-xs font-bold text-slate-500">
              {checkedIds.length}/{checklist.length} ready
            </span>
          </div>
          <div className="space-y-2">
            {checklist.map((c) => {
              const done = checkedIds.includes(c.id);
              return (
                <label key={c.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleChecklist(c.id)}
                    className="rounded border-slate-300 text-blue-700 w-4 h-4"
                  />
                  <span className={`text-sm ${done ? 'line-through text-slate-400' : 'text-slate-800 font-semibold'}`}>
                    {c.label}
                  </span>
                  <span className="ml-auto text-[11px] font-bold text-slate-400">{c.category}</span>
                </label>
              );
            })}
          </div>
        </section>

        {/* Emergency & Organizer Contacts — Clean, Tap-to-Call, Zero "N/A" Clutter */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-3">
            <ShieldAlert className="w-4 h-4 text-rose-600" /> Emergency &amp; Organizer Contacts
          </h2>
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 flex flex-col justify-between gap-2">
              <div>
                <div className="font-extrabold text-emerald-800 uppercase">{ess?.organizer_name || 'Tour Leader'}</div>
                <div className="font-black text-slate-900 text-sm mt-1">{organizerPhone || 'Available in Live Chat'}</div>
              </div>
              {organizerPhone && (
                <a
                  href={`tel:${organizerPhone.replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-1.5 px-3 transition"
                >
                  <Phone className="w-3.5 h-3.5" /> Tap to Call
                </a>
              )}
            </div>

            {hasPoliceOrMedical && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <div className="font-extrabold text-slate-500 uppercase">Local Police / Medical</div>
                <div className="font-bold text-slate-900 text-sm mt-1">
                  {[ess?.local_emergency_police, ess?.local_emergency_medical].filter(Boolean).join(' / ')}
                </div>
              </div>
            )}

            {hasEmbassy && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <div className="font-extrabold text-slate-500 uppercase">{ess?.embassy_name || 'Embassy'}</div>
                <div className="font-bold text-slate-900 text-sm mt-1">{ess?.embassy_phone}</div>
              </div>
            )}
          </div>
        </section>

        {/* Log Out */}
        <section className="pt-2 pb-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-slate-900">{t.logout}</div>
              <div className="text-xs text-slate-500">
                Leave your trip session and pause location sharing. Your saved name stays remembered if enabled.
              </div>
            </div>
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-700 font-extrabold px-4 py-2.5 text-xs transition"
            >
              <LogOut className="w-4 h-4" /> {loggingOut ? 'Logging out...' : t.logout}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
