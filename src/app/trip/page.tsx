'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch, getQueryParam } from '@/lib/api-client';
import { AppLang, getSavedLang, UI_TEXT } from '@/lib/i18n';
import {
  MapPin,
  AlertTriangle,
  Radio,
  WifiOff,
  Navigation,
  ExternalLink,
  Flag,
  Building2,
  MessageSquare,
  ClipboardCheck,
  ShieldAlert,
  Phone,
  CarTaxiFront,
  Share2,
  Star,
  Clock,
  CheckCircle2,
  X
} from 'lucide-react';
import GroupMap, { MapMarkerPerson } from '@/components/GroupMap';
import MinimalNav from '@/components/MinimalNav';
import {
  SafeTouristPeer,
  EmergencyAlert,
  MeetingPoint,
  HeadcountSession,
  AssistanceCategory,
  TripEssentialHub,
  GroupChatMessage
} from '@/types/lttbd';
import {
  getDistanceMeters,
  formatDistance,
  buildGoogleMapsDirectionsUrl
} from '@/lib/geo';

interface TouristMapStateResponse {
  trip: {
    id: string;
    name: string;
    destination: string;
    start_date: string;
    end_date: string;
    organizer_contact?: string;
    update_interval_seconds?: number;
    essentials?: TripEssentialHub;
    status: string;
  };
  me: SafeTouristPeer | null;
  peers: SafeTouristPeer[];
  meetingPoints: MeetingPoint[];
  headcounts: HeadcountSession[];
  groupMessages?: GroupChatMessage[];
  myAlerts: EmergencyAlert[];
}

const SOS_CATEGORIES: AssistanceCategory[] = [
  'Lost / separated from group',
  'Medical assistance',
  'Accident / injury',
  'Transport assistance',
  'Safety / security concern',
  'Cannot find meeting point',
  'Other'
];

export default function TouristHomeMapPage() {
  const router = useRouter();
  const [tripId, setTripId] = useState('');
  const [tripIdReady, setTripIdReady] = useState(false);
  const [lang, setLang] = useState<AppLang>('en');
  const [taxiLang, setTaxiLang] = useState<'en' | 'bn' | 'ms' | 'th' | 'ar' | 'zh'>('en');
  const [onMyWaySent, setOnMyWaySent] = useState(false);
  const [tripRating, setTripRating] = useState(5);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    setTripId(getQueryParam('id'));
    setTripIdReady(true);
    setLang(getSavedLang());
    const onLang = (e: Event) => {
      const next = (e as CustomEvent<AppLang>).detail;
      if (next === 'en' || next === 'bn') setLang(next);
    };
    window.addEventListener('lttbd-lang-change', onLang);
    const tick = setInterval(() => setNowTick(Date.now()), 30000);
    return () => {
      window.removeEventListener('lttbd-lang-change', onLang);
      clearInterval(tick);
    };
  }, []);
  const t = UI_TEXT[lang];

  const [state, setState] = useState<TouristMapStateResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [sharingEnabled, setSharingEnabled] = useState(true);
  const [lastCoords, setLastCoords] = useState<{ lat: number; lng: number; acc: number } | null>(null);
  const [focusedMemberId, setFocusedMemberId] = useState<string | null>(null);

  // Navigation Confirmation Modal State
  const [navTargetMember, setNavTargetMember] = useState<MapMarkerPerson | null>(null);
  const [navTargetMp, setNavTargetMp] = useState<MeetingPoint | null>(null);

  // SOS Modal
  const [confirmSosModal, setConfirmSosModal] = useState(false);
  const [taxiCardOpen, setTaxiCardOpen] = useState(false);
  const [sosCategory, setSosCategory] = useState<AssistanceCategory>('Lost / separated from group');
  const [sosDescription, setSosDescription] = useState('');
  const [sendingHelp, setSendingHelp] = useState(false);

  const sharingRef = useRef(sharingEnabled);
  sharingRef.current = sharingEnabled;

  const fetchGroupState = useCallback(async () => {
    if (!tripIdReady) return;
    if (!tripId) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch(`/api/tourist/trip/${tripId}`);
      if (res.status === 401) {
        router.push('/');
        return;
      }
      if (res.status === 410) {
        setState(null);
        setLoading(false);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as TouristMapStateResponse;
      setState(data);
      if (data.me) {
        setSharingEnabled(data.me.sharing_enabled);
      }
    } catch {
      // Smoothly keep state
    } finally {
      setLoading(false);
    }
  }, [tripId, tripIdReady, router]);

  const transmitLocationUpdate = useCallback(
    async (
      enabled: boolean,
      coords?: { lat: number; lng: number; acc: number } | null,
      statusOverride?: 'sharing' | 'disabled' | 'unavailable'
    ) => {
      try {
        if (!tripId) return;
        await apiFetch(`/api/tourist/trip/${tripId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'update_location',
            sharingEnabled: enabled,
            latitude: coords ? coords.lat : undefined,
            longitude: coords ? coords.lng : undefined,
            accuracy: coords ? coords.acc : undefined,
            statusOverride
          })
        });
        await fetchGroupState();
      } catch {
        // Silent retry
      }
    },
    [tripId, fetchGroupState]
  );

  const captureAndSendGps = useCallback(() => {
    if (!sharingRef.current) return;
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      transmitLocationUpdate(true, null, 'unavailable');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          acc: pos.coords.accuracy
        };
        setLastCoords(coords);
        transmitLocationUpdate(true, coords, 'sharing');
      },
      () => {
        // A denied or unavailable GPS fix is a real unavailable state, not a fabricated pin.
        setLastCoords(null);
        transmitLocationUpdate(true, null, 'unavailable');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  }, [transmitLocationUpdate]);

  useEffect(() => {
    fetchGroupState();
  }, [fetchGroupState]);

  const gpsIntervalSec = state?.trip.update_interval_seconds || 20;

  useEffect(() => {
    if (!state) return;
    if (sharingEnabled) {
      captureAndSendGps();
    }
    const gpsTimer = setInterval(() => {
      if (sharingRef.current) {
        captureAndSendGps();
      }
    }, gpsIntervalSec * 1000);

    const pollTimer = setInterval(fetchGroupState, 8000);

    return () => {
      clearInterval(gpsTimer);
      clearInterval(pollTimer);
    };
  }, [state?.trip.id, sharingEnabled, gpsIntervalSec, captureAndSendGps, fetchGroupState]);

  const handleToggleSharing = async () => {
    const nextState = !sharingEnabled;
    setSharingEnabled(nextState);
    if (!nextState) {
      await transmitLocationUpdate(false, null, 'disabled');
    } else {
      captureAndSendGps();
    }
  };

  const handleHeadcountCheckIn = async (sessionId: string) => {
    if (!tripId) return;
        await apiFetch(`/api/tourist/trip/${tripId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'headcount_checkin',
        sessionId,
        status: 'present'
      })
    });
    await fetchGroupState();
  };

  const handleOnMyWay = async (mpTitle: string) => {
    if (!tripId || onMyWaySent) return;
    setOnMyWaySent(true);
    try {
      await apiFetch(`/api/tourist/trip/${tripId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_group_chat',
          message: `🚌 On my way to ${mpTitle}!`
        })
      });
    } catch {
      setOnMyWaySent(false);
    }
  };

  // When SOS is sent, immediately record it and redirect to the dedicated Operations Chat page!
  const handleSubmitSos = async () => {
    setSendingHelp(true);
    try {
      if (!tripId) return;
      const res = await apiFetch(`/api/tourist/trip/${tripId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'emergency_help',
          category: sosCategory,
          note: sosDescription || sosCategory,
          latitude: lastCoords?.lat ?? state?.me?.latitude ?? null,
          longitude: lastCoords?.lng ?? state?.me?.longitude ?? null,
          accuracy: lastCoords?.acc ?? state?.me?.accuracy ?? null
        })
      });
      if (res.ok) {
        setConfirmSosModal(false);
        router.push(`/trip/chat?id=${encodeURIComponent(tripId)}&sos=1`);
      }
    } finally {
      setSendingHelp(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 text-sm text-slate-500">
        Opening LTT BD Satellite Map...
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 min-h-screen">
        <div className="bg-white max-w-md w-full p-7 rounded-3xl border border-slate-200 shadow-2xl text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600">
              LTT BD • Journey Complete
            </span>
            <h1 className="text-xl font-black text-slate-900">Welcome Home!</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Thank you for travelling with us. For your privacy, all live location records from this trip have been safely removed.
            </p>
          </div>

          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-3">
            <div className="text-xs font-extrabold text-amber-900">How was your group tour experience?</div>
            <div className="flex items-center justify-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => { setTripRating(star); setRatingSubmitted(true); }}
                  className="p-1 transition hover:scale-110"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star className={`w-7 h-7 ${star <= tripRating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
                </button>
              ))}
            </div>
            {ratingSubmitted && (
              <div className="text-xs font-bold text-emerald-700">
                Thank you for your {tripRating}-star feedback!
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Link
              href="/join"
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold shadow"
            >
              Join Another Upcoming Tour
            </Link>
            <Link
              href="/"
              className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50"
            >
              Return to LTT BD Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { trip, me, peers, meetingPoints, headcounts, groupMessages = [], myAlerts } = state;
  const activeAlert = myAlerts.find(
    (a) => a.status !== 'resolved' && a.status !== 'Resolved' && a.status !== 'Closed' && a.status !== 'Cancelled'
  );
  const nextMeetingPoint = meetingPoints[0] || null;

  const myLat = lastCoords?.lat ?? me?.latitude ?? null;
  const myLng = lastCoords?.lng ?? me?.longitude ?? null;

  const activeNavLat = navTargetMember?.latitude ?? navTargetMp?.latitude ?? null;
  const activeNavLng = navTargetMember?.longitude ?? navTargetMp?.longitude ?? null;
  const activeNavTitle = navTargetMember?.display_name ?? navTargetMp?.title ?? '';

  const navDistance =
    activeNavLat !== null && activeNavLng !== null && myLat !== null && myLng !== null
      ? getDistanceMeters(myLat, myLng, activeNavLat, activeNavLng)
      : null;

  const googleMapsUrl =
    activeNavLat !== null && activeNavLng !== null
      ? buildGoogleMapsDirectionsUrl({
          originLat: myLat,
          originLng: myLng,
          destLat: activeNavLat,
          destLng: activeNavLng,
          travelMode: 'walking'
        })
      : '#';

  return (
    <div className="ltt-tourist-map-page flex-1 flex flex-col bg-slate-100 min-h-screen pb-20 md:pb-6">
      <MinimalNav
        tripId={tripId}
        tripName={trip.name}
        touristLabel={me ? `${me.display_name} (${me.tourist_code}) • ${me.subgroup_name}` : trip.destination}
        chatCount={groupMessages.length}
        hasActiveSos={Boolean(activeAlert)}
        organizerContact={trip.organizer_contact || trip.essentials?.organizer_hotline}
        organizerName={trip.essentials?.organizer_name || 'Tour Organizer'}
        sharingEnabled={sharingEnabled}
        sharingStatus={me?.effective_status}
        onToggleSharing={handleToggleSharing}
      />

      <div className="max-w-7xl w-full mx-auto p-3 sm:p-5 space-y-4 flex-1 flex flex-col">
        {/* Top Action Bar: Live Next Stop Countdown + One-Tap Utilities (Single clean SOS lives in top & bottom nav) */}
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
          {nextMeetingPoint ? (() => {
            const mpDist =
              myLat !== null && myLng !== null
                ? getDistanceMeters(myLat, myLng, nextMeetingPoint.latitude, nextMeetingPoint.longitude)
                : null;
            const walkMins = mpDist !== null ? Math.max(1, Math.round(mpDist / 75)) : null;
            const schedIso = nextMeetingPoint.scheduled_at || nextMeetingPoint.scheduled_time;
            const minsLeft = schedIso ? Math.round((new Date(schedIso).getTime() - nowTick) / 60000) : null;
            const countdownLabel =
              minsLeft !== null && Number.isFinite(minsLeft)
                ? minsLeft > 0
                  ? `Leaves in ${minsLeft >= 60 ? `${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m` : `${minsLeft}m`}`
                  : minsLeft >= -15
                  ? 'Boarding now'
                  : null
                : null;
            return (
              <div className="min-w-0 flex-1 bg-amber-50 border border-amber-200 px-3.5 py-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNavTargetMember(null);
                    setNavTargetMp(nextMeetingPoint);
                  }}
                  className="text-left min-w-0 flex-1"
                >
                  <div className="text-[10px] font-extrabold uppercase text-amber-800 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1"><Flag className="w-3 h-3" /> {t.nextStop}</span>
                    {countdownLabel && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-200 text-amber-950 px-2 py-0.5">
                        <Clock className="w-3 h-3" /> {countdownLabel}
                      </span>
                    )}
                    {mpDist !== null && (
                      <span className="text-amber-900 font-bold">
                        · {formatDistance(mpDist)} ({walkMins} min walk)
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
                    {nextMeetingPoint.title}{nextMeetingPoint.notes ? ` — ${nextMeetingPoint.notes}` : ''}
                  </div>
                </button>
                <button
                  type="button"
                  disabled={onMyWaySent}
                  onClick={() => handleOnMyWay(nextMeetingPoint.title)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-extrabold shrink-0 transition ${
                    onMyWaySent
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm'
                  }`}
                >
                  {onMyWaySent ? '✓ Sent to Leader' : t.onMyWay}
                </button>
              </div>
            );
          })() : (
            <div className="text-xs text-slate-600 font-medium px-2">
              Tap any traveller beside the map to inspect their live pin and get walking directions.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTaxiCardOpen(true)}
              className="bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 border border-amber-300 transition"
            >
              <CarTaxiFront className="w-4 h-4 text-amber-700" />
              {t.showToTaxi}
            </button>
            {(trip.organizer_contact || trip.essentials?.organizer_hotline) && myLat !== null && myLng !== null && (
              <a
                href={`https://wa.me/${(trip.organizer_contact || trip.essentials?.organizer_hotline || '').replace(/[^\d]/g, '')}?text=${encodeURIComponent(`Hi! This is ${me?.display_name || 'a traveller'} (${me?.tourist_code || ''}) on ${trip.name}. Here is my live location: https://www.google.com/maps?q=${myLat.toFixed(6)},${myLng.toFixed(6)}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 border border-emerald-200 transition"
              >
                <Share2 className="w-4 h-4 text-emerald-600" />
                {t.sharePin}
              </a>
            )}
            <Link
              href={`/trip/essentials?id=${encodeURIComponent(tripId)}`}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5"
            >
              <Building2 className="w-4 h-4 text-brand-600" />
              {t.hotelAirport}
            </Link>
          </div>
        </div>

        {/* Active SOS Banner if tourist has an open emergency */}
        {activeAlert && (
          <div className="bg-gradient-to-r from-red-700 via-red-600 to-red-700 text-white rounded-2xl p-4 shadow-lg flex flex-wrap items-center justify-between gap-3 border-2 border-amber-400">
            <div className="flex items-center gap-3">
              <ShieldAlert className="w-6 h-6 text-amber-300 animate-bounce shrink-0" />
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider">
                  SOS Alert Active — Status: {activeAlert.status}
                </div>
                <p className="text-xs text-red-100">
                  {activeAlert.category} • Operations has received your live GPS location.
                </p>
              </div>
            </div>
            <Link
              href={`/trip/chat?id=${encodeURIComponent(tripId)}&sos=1`}
              className="bg-gold-400 hover:bg-gold-500 text-navy-950 font-extrabold text-xs px-4 py-2 rounded-xl shadow"
            >
              Open Live Chat with Operations &rarr;
            </Link>
          </div>
        )}

        {/* Active Digital Headcount Roll Call */}
        {headcounts.map((hc) => {
          const myResp = hc.responses.find((r) => r.member_id === me?.member_id);
          if (myResp) return null;
          return (
            <div
              key={hc.id}
              className="bg-brand-600 text-white rounded-2xl px-4 py-3 flex items-center justify-between gap-2 shadow"
            >
              <div className="text-xs font-bold flex items-center gap-1.5">
                <ClipboardCheck className="w-4 h-4 text-gold-400 shrink-0" />
                <span>Roll Call Active: {hc.title}</span>
              </div>
              <button
                type="button"
                onClick={() => handleHeadcountCheckIn(hc.id)}
                className="bg-gold-400 hover:bg-gold-500 text-navy-950 font-extrabold text-xs px-3.5 py-1.5 rounded-xl shrink-0 shadow"
              >
                ✓ Confirm I Am Present
              </button>
            </div>
          );
        })}

        {/* Main Satellite Group Map with Built-In Side-by-Side Tourist List & Inspector */}
        <div className="bg-white p-3 rounded-3xl border border-slate-200 shadow-sm flex-1">
          <GroupMap
            members={peers}
            meetingPoints={meetingPoints}
            essentials={trip.essentials}
            currentMemberId={me?.member_id}
            focusedMemberId={focusedMemberId}
            routeTargetMember={navTargetMember}
            routeTargetMeetingPoint={navTargetMp}
            isAdminView={false}
            showSideList={true}
            heightClass="h-[460px] sm:h-[520px]"
            onRequestDirections={(m) => {
              setNavTargetMp(null);
              setNavTargetMember(m);
            }}
            onRequestMeetingPointDirections={(mp) => {
              setNavTargetMember(null);
              setNavTargetMp(mp);
            }}
          />
        </div>
      </div>

      {/* Google Maps Navigation Confirmation Modal */}
      {(navTargetMember || navTargetMp) && activeNavLat !== null && activeNavLng !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
                <Navigation className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Directions to {activeNavTitle}
                </h3>
                <p className="text-xs text-slate-500">
                  {navDistance !== null
                    ? `${formatDistance(navDistance)} from your location`
                    : 'Route previewed on map'}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 border border-slate-200 leading-relaxed">
              Confirm below to open turn-by-turn directions to <strong>{activeNavTitle}</strong> in <strong>Google Maps</strong>.
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setNavTargetMember(null);
                  setNavTargetMp(null);
                }}
                className="py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  setNavTargetMember(null);
                  setNavTargetMp(null);
                }}
                className="py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold shadow-md flex items-center justify-center gap-1.5"
              >
                Open Google Maps
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* SOS Help Request Modal (Redirects immediately to Operations Live Chat!) */}
      {confirmSosModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border-2 border-red-600 space-y-4">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900">Request Immediate Help (SOS)</h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                This sends your name, contact details, and live GPS coordinates to Operations and opens a live emergency chat with your Tour Leader.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Reason</label>
              <select
                value={sosCategory}
                onChange={(e) => setSosCategory(e.target.value as AssistanceCategory)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {SOS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Note / Landmark</label>
              <input
                type="text"
                placeholder="Describe where you are or what you need..."
                value={sosDescription}
                onChange={(e) => setSosDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmSosModal(false)}
                className="py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sendingHelp}
                onClick={handleSubmitSos}
                className="py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold shadow-md"
              >
                {sendingHelp ? 'Opening SOS Chat...' : 'SEND SOS & CHAT'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Show to Taxi Driver — High-Contrast Emergency Hotel & Helpline Card */}
      {taxiCardOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border-4 border-amber-400 space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-900 px-3 py-1 text-xs font-extrabold uppercase">
                <CarTaxiFront className="w-4 h-4" /> Show to Taxi / Helper
              </span>
              <button
                type="button"
                onClick={() => setTaxiCardOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {([
                ['en', 'English'],
                ['bn', 'বাংলা'],
                ['ms', 'Malay'],
                ['th', 'ไทย'],
                ['ar', 'العربية'],
                ['zh', '中文']
              ] as const).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setTaxiLang(code)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition ${
                    taxiLang === code
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-2">
              <div className="text-xs font-extrabold tracking-wide text-amber-300">
                {taxiLang === 'en' && 'Please take me to this hotel:'}
                {taxiLang === 'bn' && 'দয়া করে আমাকে এই হোটেলে নিয়ে যান:'}
                {taxiLang === 'ms' && 'Sila bawa saya ke hotel ini:'}
                {taxiLang === 'th' && 'กรุณาพาฉันไปที่โรงแรมนี้:'}
                {taxiLang === 'ar' && 'يرجى أخذي إلى هذا الفندق:'}
                {taxiLang === 'zh' && '请带我去这家酒店：'}
              </div>
              <div className="text-xl font-black leading-tight">
                {trip.essentials?.hotel_name || trip.destination || 'Group Hotel'}
              </div>
              <div className="text-sm text-slate-200 leading-relaxed">
                {trip.essentials?.hotel_address || 'Address not set yet — please call Tour Organizer below.'}
              </div>
              {trip.essentials?.hotel_phone && (
                <a
                  href={`tel:${trip.essentials.hotel_phone.replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center gap-1.5 mt-2 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-2 text-xs font-bold text-white"
                >
                  <Phone className="w-3.5 h-3.5 text-amber-300" /> Hotel Phone: {trip.essentials.hotel_phone}
                </a>
              )}
            </div>

            {(trip.organizer_contact || trip.essentials?.organizer_hotline) && (
              <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-extrabold uppercase text-emerald-800">
                    Tour Organizer Helpline
                  </div>
                  <div className="text-base font-black text-slate-900">
                    {trip.essentials?.organizer_name || 'Tour Leader'}
                  </div>
                  <div className="text-sm font-bold text-emerald-700">
                    {trip.organizer_contact || trip.essentials?.organizer_hotline}
                  </div>
                </div>
                <a
                  href={`tel:${(trip.organizer_contact || trip.essentials?.organizer_hotline || '').replace(/[^+\d]/g, '')}`}
                  className="rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-3 shadow flex items-center gap-1.5 shrink-0"
                >
                  <Phone className="w-4 h-4" /> CALL
                </a>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTaxiCardOpen(false)}
                className="py-3 rounded-xl border border-slate-300 text-xs font-extrabold text-slate-700"
              >
                Close
              </button>
              <a
                href={
                  typeof trip.essentials?.hotel_lat === 'number' && typeof trip.essentials?.hotel_lng === 'number'
                    ? `https://www.google.com/maps/dir/?api=1&destination=${trip.essentials.hotel_lat},${trip.essentials.hotel_lng}&travelmode=driving`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${trip.essentials?.hotel_name || ''} ${trip.essentials?.hotel_address || trip.destination}`)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow"
              >
                <Navigation className="w-4 h-4" /> Hotel on Maps
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
