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
  LogOut,
  MapPin,
  Navigation,
  Phone,
  Plane,
  ShieldAlert
} from 'lucide-react';
import { MinimalNav } from '@/components/MinimalNav';
import { AppLang, getFriendlyFirstName, getSavedLang, UI_TEXT } from '@/lib/i18n';
import type { AnnouncementItem, TripEssentialHub } from '@/types/lttbd';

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
}

export default function TripEssentialsPage() {
  const router = useRouter();
  const [tripId, setTripId] = useState('');
  useEffect(() => { setTripId(getQueryParam('id')); }, []);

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

  useEffect(() => {
    const saved = localStorage.getItem(`lttbd_checklist_${tripId}`);
    if (saved) {
      try {
        setCheckedIds(JSON.parse(saved));
      } catch {}
    }

    if (!tripId) return;
    apiFetch(`/api/tourist/trip/${tripId}`)
      .then(async (r) => {
        if (r.status === 401) {
          router.push('/join');
          return;
        }
        if (r.ok) {
          const json = await r.json();
          setData(json);
          localStorage.setItem(`lttbd_essentials_cache_${tripId}`, JSON.stringify(json));
        }
      })
      .catch(() => {
        const cached = localStorage.getItem(`lttbd_essentials_cache_${tripId}`);
        if (cached) {
          try {
            setData(JSON.parse(cached));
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-600">
        Loading Trip Essentials...
      </div>
    );
  }

  const firstName = getFriendlyFirstName(data.me.display_name);
  const ess = data.trip.essentials;
  const latestAnn = data.announcements[0];
  const flights = ess?.flights || [];
  const checklist = ess?.checklist || [
    { id: 'c1', label: 'Passport & visa copy', category: 'Documents' as const, required: true },
    { id: 'c2', label: 'Hotel voucher & flight ticket', category: 'Documents' as const, required: true },
    { id: 'c3', label: 'Power bank & adapter', category: 'Packing' as const, required: false }
  ];

  const hotelDirections =
    typeof ess?.hotel_lat === 'number' && typeof ess?.hotel_lng === 'number'
      ? `https://www.google.com/maps/dir/?api=1&destination=${ess.hotel_lat},${ess.hotel_lng}&travelmode=driving`
      : ess?.hotel_name
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ess.hotel_name} ${ess.hotel_address || data.trip.destination}`)}`
      : null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-20 md:pb-6">
      <MinimalNav
        role="tourist"
        tripId={tripId}
        tripName={data.trip.name}
        userName={`${data.me.display_name} (${data.me.tourist_code})`}
        organizerContact={data.trip.organizer_contact || data.trip.essentials?.organizer_hotline}
        organizerName={data.trip.essentials?.organizer_name || 'Tour Organizer'}
      />

      <main className="max-w-4xl w-full mx-auto px-4 py-6 space-y-5 flex-1">
        {/* Greeting Header */}
        <section className="rounded-3xl bg-gradient-to-br from-slate-900 to-blue-950 text-white p-6 shadow-lg">
          <div className="text-xs font-bold uppercase tracking-wider text-blue-300">{data.trip.name}</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">{t.goodDay}, {firstName}!</h1>
          <p className="text-sm text-blue-100 mt-1">
            Your Trip Essentials — everything you need for {data.trip.destination} in one place (cached offline).
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`/trip?id=${encodeURIComponent(tripId)}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white text-slate-900 px-3.5 py-2 text-xs font-bold"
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
          <section className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-800">
              <Bell className="w-4 h-4" /> Latest announcement · {latestAnn.priority}
            </div>
            <div className="text-base font-bold text-slate-900 mt-1">{latestAnn.title}</div>
            <p className="text-sm text-slate-700 mt-0.5">{latestAnn.body}</p>
            <div className="text-[11px] text-slate-500 mt-2">
              From {latestAnn.created_by} · {new Date(latestAnn.created_at).toLocaleString()}
            </div>
          </section>
        )}

        {/* 4 Essential Cards: Hotels, Flights, Contacts, Checklist */}
        <div className="grid sm:grid-cols-2 gap-4">
          {/* Hotels */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-700" /> Hotels &amp; Accommodation
            </h2>
            <div className="mt-3 text-sm font-bold text-slate-900">{ess?.hotel_name || 'Hotel details pending'}</div>
            <div className="text-xs text-slate-600 mt-0.5">{ess?.hotel_address || 'Address will appear once confirmed.'}</div>
            <div className="mt-4 flex flex-wrap gap-2">
              {hotelDirections && (
                <a
                  href={hotelDirections}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 text-white px-3.5 py-2 text-xs font-bold"
                >
                  <Navigation className="w-3.5 h-3.5" /> Directions
                </a>
              )}
              {ess?.hotel_phone && (
                <a
                  href={`tel:${ess.hotel_phone}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 text-slate-800 px-3.5 py-2 text-xs font-semibold"
                >
                  <Phone className="w-3.5 h-3.5" /> {ess.hotel_phone}
                </a>
              )}
            </div>
          </section>

          {/* Flight Details */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Plane className="w-4 h-4 text-indigo-700" /> Flight &amp; Airport Details
            </h2>
            <div className="mt-3 text-sm font-bold text-slate-900">{ess?.airport_name || 'Airport details pending'}</div>
            <div className="text-xs text-slate-600 mt-0.5">{ess?.airport_terminal || ''}</div>
            {flights.length > 0 ? (
              <div className="mt-3 space-y-2">
                {flights.map((f) => (
                  <div key={f.id} className="rounded-xl bg-slate-50 p-2.5 text-xs">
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

        {/* Daily Itinerary */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-3">
            <Calendar className="w-4 h-4 text-emerald-700" /> Daily Travel Itinerary
          </h2>
          {ess?.itinerary && ess.itinerary.length > 0 ? (
            <div className="space-y-2.5">
              {ess.itinerary.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex flex-wrap justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-blue-700">{item.day_label} · {item.time_label}</div>
                    <div className="text-sm font-bold text-slate-900">{item.title}</div>
                    {item.notes && <div className="text-xs text-slate-600 mt-0.5">{item.notes}</div>}
                  </div>
                  <div className="text-xs font-semibold text-slate-500">{item.location_name}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No itinerary stops added yet.</p>
          )}
        </section>

        {/* Travel Checklist */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-3">
            <CheckSquare className="w-4 h-4 text-blue-700" /> Travel Checklist
          </h2>
          <div className="space-y-2">
            {checklist.map((c) => {
              const done = checkedIds.includes(c.id);
              return (
                <label key={c.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleChecklist(c.id)}
                    className="rounded border-slate-300 text-blue-700"
                  />
                  <span className={`text-sm ${done ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}`}>
                    {c.label}
                  </span>
                  <span className="ml-auto text-[11px] font-semibold text-slate-400">{c.category}</span>
                </label>
              );
            })}
          </div>
        </section>

        {/* Emergency & Organizer Contacts */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-3">
            <ShieldAlert className="w-4 h-4 text-rose-600" /> Emergency &amp; Organizer Contacts
          </h2>
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="font-bold text-slate-500 uppercase">Tour Organizer</div>
              <div className="font-bold text-slate-900 mt-1">{ess?.organizer_hotline || data.trip.organizer_contact || 'Not set'}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="font-bold text-slate-500 uppercase">Local Police / Medical</div>
              <div className="font-bold text-slate-900 mt-1">
                {ess?.local_emergency_police || 'N/A'} / {ess?.local_emergency_medical || 'N/A'}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="font-bold text-slate-500 uppercase">{ess?.embassy_name || 'Embassy'}</div>
              <div className="font-bold text-slate-900 mt-1">{ess?.embassy_phone || 'Not set'}</div>
            </div>
          </div>
        </section>

        {/* Log Out at the Bottom (per spec: revokes session, stops location sharing, preserves remembered login) */}
        <section className="pt-4 pb-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-slate-900">Log out</div>
              <div className="text-xs text-slate-500">
                Securely leave your trip session and stop location sharing. Your remembered name stays saved if enabled.
              </div>
            </div>
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-4 py-2.5 text-xs transition"
            >
              <LogOut className="w-4 h-4" /> {loggingOut ? 'Logging out...' : 'Log out'}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
