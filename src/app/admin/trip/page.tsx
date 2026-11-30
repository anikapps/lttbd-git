'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { apiFetch, getPublicAppOrigin, getQueryParam } from '@/lib/api-client';
import { formatTripDateRange } from '@/lib/i18n';
import {
  ArrowLeft,
  Upload,
  Copy,
  Share2,
  Phone,
  MapPin,
  UserMinus,
  ShieldAlert,
  Users,
  CheckCircle,
  Trash2,
  UserPlus,
  RefreshCw,
  FileSpreadsheet,
  FlaskConical,
  Flag,
  ClipboardCheck,
  Bell,
  Download,
  Settings,
  Send,
  ExternalLink,
  Navigation,
  QrCode,
  Calendar,
  MessageCircle,
  BarChart3
} from 'lucide-react';
import GroupMap, { MapMarkerPerson } from '@/components/GroupMap';
import RealQrCode from '@/components/RealQrCode';
import BrandIdentity from '@/components/BrandIdentity';
import { RealtimeGroupChat } from '@/components/RealtimeGroupChat';
import {
  Trip,
  TripAdmin,
  TripInvite,
  AdminPassengerView,
  EmergencyAlert,
  AuditLog,
  AdminRole,
  MeetingPoint,
  HeadcountSession,
  AnnouncementItem,
  GroupChatMessage,
  TripEssentialHub
} from '@/types/lttbd';
import {
  buildGoogleMapsDirectionsUrl,
  getDistanceMeters,
  formatDistance
} from '@/lib/geo';

interface TripDetailResponse {
  trip: Trip;
  admins: TripAdmin[];
  invites: TripInvite[];
  passengers: AdminPassengerView[];
  meetingPoints: MeetingPoint[];
  headcounts: HeadcountSession[];
  announcements: AnnouncementItem[];
  groupMessages?: GroupChatMessage[];
  alerts: EmergencyAlert[];
  logs: AuditLog[];
  stats: {
    rosterTotal: number;
    registeredCount: number;
    sharingCount: number;
    disabledCount: number;
    offlineCount: number;
    separatedCount?: number;
    activeAlertsCount: number;
  };
}

export default function AdminTripConsolePage() {
  const [tripId, setTripId] = useState('');
  useEffect(() => { setTripId(getQueryParam('id')); }, []);

  const [activeSection, setActiveSection] = useState<
    | 'command_map'
    | 'directory'
    | 'incidents'
    | 'group_chat'
    | 'coordination'
    | 'itinerary'
    | 'roster_invites'
    | 'settings_audit'
  >('command_map');

  const [detail, setDetail] = useState<TripDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [focusedMemberId, setFocusedMemberId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Admin GPS Origin & Google Maps Navigation Target State
  const [adminCoords, setAdminCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [adminNavTarget, setAdminNavTarget] = useState<MapMarkerPerson | null>(null);
  const [adminNavMp, setAdminNavMp] = useState<MeetingPoint | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);

  // Filters
  const [passengerSearch, setPassengerSearch] = useState('');
  const [subgroupFilter, setSubgroupFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [adminChatText, setAdminChatText] = useState('');
  const [adminChatChannel, setAdminChatChannel] = useState<'sos' | 'group'>('sos');
  const [selectedSosId, setSelectedSosId] = useState<string>('');
  const [adminSosReplyText, setAdminSosReplyText] = useState('');
  const adminSosFeedRef = React.useRef<HTMLDivElement | null>(null);

  // Roster Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);

  // Meeting Point creation state
  const [mpTitle, setMpTitle] = useState('');
  const [mpLat, setMpLat] = useState('');
  const [mpLng, setMpLng] = useState('');
  const [mpRadius, setMpRadius] = useState('300');
  const [mpNotes, setMpNotes] = useState('');

  // Headcount creation state
  const [hcTitle, setHcTitle] = useState('');
  const [hcSubgroup, setHcSubgroup] = useState('All');

  // Announcement creation state
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annSubgroup, setAnnSubgroup] = useState('All');
  const [annPriority, setAnnPriority] = useState<'normal' | 'important' | 'urgent'>('normal');

  // Itinerary Builder state
  const [itDay, setItDay] = useState('Day 2 • 15 Nov 2026');
  const [itTime, setItTime] = useState('10:00 AM');
  const [itTitle, setItTitle] = useState('');
  const [itLocation, setItLocation] = useState('');
  const [itInstructions, setItInstructions] = useState('');

  // Incident management state
  const [responderInput, setResponderInput] = useState<Record<string, string>>({});
  const [internalNoteInput, setInternalNoteInput] = useState<Record<string, string>>({});
  const [resolutionInput, setResolutionInput] = useState<Record<string, string>>({});
  const [replyInput, setReplyInput] = useState<Record<string, string>>({});

  // Multi-admin / Tour Leader form state
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<AdminRole>('tour_leader');

  // Full Edit Trip & Settings form state
  const [editName, setEditName] = useState('');
  const [editDest, setEditDest] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editMaxPax, setEditMaxPax] = useState(200);
  const [editStatus, setEditStatus] = useState<Trip['status']>('active');
  const [editRequirePassport, setEditRequirePassport] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgContact, setOrgContact] = useState('');
  const [hotelName, setHotelName] = useState('');
  const [hotelAddress, setHotelAddress] = useState('');
  const [hotelPhone, setHotelPhone] = useState('');
  const [hotelLat, setHotelLat] = useState('');
  const [hotelLng, setHotelLng] = useState('');
  const [airportName, setAirportName] = useState('');
  const [airportTerminal, setAirportTerminal] = useState('');
  const [localPolice, setLocalPolice] = useState('');
  const [localMedical, setLocalMedical] = useState('');
  const [embassyName, setEmbassyName] = useState('');
  const [embassyPhone, setEmbassyPhone] = useState('');
  const [destTips, setDestTips] = useState('');
  const [staleSec, setStaleSec] = useState(180);
  const [intervalSec, setIntervalSec] = useState(20);
  const [retentionDays, setRetentionDays] = useState(7);
  const [sepMeters, setSepMeters] = useState(500);
  const editHydratedRef = React.useRef(false);
  const prevOpenSosIdsRef = React.useRef<Set<string>>(new Set());

  const [confirmEndTrip, setConfirmEndTrip] = useState(false);
  const [savingTrip, setSavingTrip] = useState(false);
  const [tripSaveNote, setTripSaveNote] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const playSosChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [880, 1175, 880, 1175].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.16);
        osc.stop(ctx.currentTime + idx * 0.16 + 0.15);
      });
    } catch {
      // AudioContext may be blocked until first click
    }
  }, []);

  const loadDetail = useCallback(async () => {
    try {
      if (!tripId) return;
      const res = await apiFetch(`/api/admin/trips/${tripId}`);
      if (!res.ok) return;
      const data = (await res.json()) as TripDetailResponse;
      setDetail(data);

      // Play audio chime if a brand-new active SOS alert arrived
      const activeList = (data.alerts || []).filter(
        (a) => !['Resolved', 'Closed', 'Cancelled', 'resolved'].includes(a.status)
      );
      const hasBrandNewSos =
        prevOpenSosIdsRef.current.size > 0 &&
        activeList.some((a) => !prevOpenSosIdsRef.current.has(a.id));
      if (hasBrandNewSos) playSosChime();
      prevOpenSosIdsRef.current = new Set(activeList.map((a) => a.id));

      if (!editHydratedRef.current) {
        editHydratedRef.current = true;
        const ess = data.trip.essentials || ({} as Partial<TripEssentialHub>);
        setEditName(data.trip.name || '');
        setEditDest(data.trip.destination || '');
        setEditStart(data.trip.start_date || '');
        setEditEnd(data.trip.end_date || '');
        setEditMaxPax(data.trip.max_tourists || 200);
        setEditStatus(data.trip.status || 'active');
        setEditRequirePassport(Boolean(data.trip.require_passport));
        setOrgName(ess.organizer_name || '');
        setOrgContact(data.trip.organizer_contact || ess.organizer_hotline || '');
        setHotelName(ess.hotel_name || '');
        setHotelAddress(ess.hotel_address || '');
        setHotelPhone(ess.hotel_phone || '');
        setHotelLat(typeof ess.hotel_lat === 'number' ? String(ess.hotel_lat) : '');
        setHotelLng(typeof ess.hotel_lng === 'number' ? String(ess.hotel_lng) : '');
        setAirportName(ess.airport_name || '');
        setAirportTerminal(ess.airport_terminal || '');
        setLocalPolice(ess.local_emergency_police || '');
        setLocalMedical(ess.local_emergency_medical || '');
        setEmbassyName(ess.embassy_name || '');
        setEmbassyPhone(ess.embassy_phone || '');
        setDestTips(ess.destination_tips || '');
        setStaleSec(data.trip.stale_threshold_seconds || 180);
        setIntervalSec(data.trip.update_interval_seconds || 20);
        setRetentionDays(data.trip.retention_days || 7);
        setSepMeters(data.trip.separation_threshold_meters || 500);
      }
    } finally {
      setLoading(false);
    }
  }, [tripId, playSosChime]);

  useEffect(() => {
    if (adminSosFeedRef.current) {
      adminSosFeedRef.current.scrollTop = adminSosFeedRef.current.scrollHeight;
    }
  }, [detail?.alerts]);

  useEffect(() => {
    loadDetail();
    const timer = setInterval(loadDetail, 10000);
    return () => clearInterval(timer);
  }, [loadDetail]);

  // Capture Organizer / Admin Browser GPS if available for Directions Origin
  useEffect(() => {
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setAdminCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {
          // Keep the origin unknown when browser GPS is unavailable; never invent one.
          setAdminCoords(null);
        }
      );
    }
  }, []);

  const handleRosterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadErrors([]);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (!tripId) return;
      const res = await apiFetch(`/api/admin/trips/${tripId}/roster`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      const rowErrors: string[] = Array.isArray(data.validationErrors)
        ? data.validationErrors.map((m: unknown) => String(m))
        : [];
      if (!res.ok) {
        setUploadErrors(rowErrors);
        setFeedback({ type: 'error', text: data.error || 'Roster import failed.' });
        return;
      }
      setUploadErrors(rowErrors);
      setFeedback({
        type: 'success',
        text:
          `Imported and verified ${data.importedCount} passengers into the trip roster.` +
          (rowErrors.length > 0 ? ` ${rowErrors.length} row(s) were skipped — see details below.` : '')
      });
      await loadDetail();
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handlePostAction = async (payload: Record<string, unknown>, successMsg?: string) => {
    setFeedback(null);
    if (!tripId) return;
    const res = await apiFetch(`/api/admin/trips/${tripId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'error', text: data.error || 'Action failed.' });
      return null;
    }
    if (successMsg) {
      setFeedback({ type: 'success', text: successMsg });
    }
    await loadDetail();
    return data;
  };

  const handleSafeCsvExport = () => {
    if (!detail) return;
    const headers = [
      'SL',
      'Tourist Code',
      'Display Name',
      'Subgroup',
      'Joined Status',
      'Sharing Status',
      'Last GPS Update',
      'Latitude',
      'Longitude'
    ];
    const rows = detail.passengers.map((p) => [
      p.serial_no,
      p.tourist_code || '',
      `"${p.display_name}"`,
      `"${p.subgroup_name || 'Main Group'}"`,
      p.is_claimed ? 'Joined' : 'Pending',
      p.effective_status,
      p.location_updated_at || '',
      p.latitude ?? '',
      p.longitude ?? ''
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${detail.trip.name.replace(/[^a-z0-9]+/gi, '_')}_Safe_Attendance_Report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || !detail) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-sm text-slate-500">
        Loading LTT BD Admin Command Centre...
      </div>
    );
  }

  const { trip, admins, invites, passengers: rawPassengers = [], meetingPoints = [], headcounts = [], announcements = [], groupMessages = [], alerts = [], logs = [], stats } = detail;
  const passengers = rawPassengers.map((p: any) => ({ ...p, display_name: p.display_name || p.full_name_display || 'Passenger' }));
  const activeInvite = invites.find((i) => !i.is_revoked);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const inviteUrl = activeInvite ? `${getPublicAppOrigin() || origin}/join/invite?token=${encodeURIComponent(activeInvite.token)}` : '';

  const openAlerts = alerts.filter(
    (a) => a.status !== 'resolved' && a.status !== 'Resolved' && a.status !== 'Closed' && a.status !== 'Cancelled'
  );
  const activeEmergencySet = new Set(openAlerts.map((a) => a.member_id));

  const filteredPassengers = passengers.filter((p) => {
    if (subgroupFilter !== 'All' && p.subgroup_name !== subgroupFilter) return false;
    if (statusFilter === 'Joined' && !p.is_claimed) return false;
    if (statusFilter === 'Sharing' && p.effective_status !== 'sharing') return false;
    if (statusFilter === 'Offline' && p.effective_status !== 'offline' && p.effective_status !== 'unavailable') return false;
    if (statusFilter === 'Separated' && !p.possible_separation) return false;
    if (!passengerSearch.trim()) return true;
    const q = passengerSearch.trim().toLowerCase();
    return (
      (p.display_name || p.full_name_display || '').toLowerCase().includes(q) ||
      (p.tourist_code && p.tourist_code.toLowerCase().includes(q)) ||
      (p.contact_number_admin || '').toLowerCase().includes(q) ||
      p.effective_status.toLowerCase().includes(q)
    );
  });

  const mapMarkers: MapMarkerPerson[] = filteredPassengers
    .filter((p) => p.is_claimed)
    .map((p) => ({
      ...p,
      member_id: p.member_id || p.roster_id,
      effective_status: p.effective_status === 'not_joined' ? ('unavailable' as const) : p.effective_status,
      is_me: false,
      hasActiveEmergency: p.member_id ? activeEmergencySet.has(p.member_id) : false,
      contactNumberAdmin: p.contact_number_admin
    }));

  // Analytics Percentages
  const sharingPct =
    stats.registeredCount > 0 ? Math.round((stats.sharingCount / stats.registeredCount) * 100) : 0;
  const inZoneCount = Math.max(0, stats.sharingCount - (stats.separatedCount || 0));
  const zoneCompliancePct =
    stats.sharingCount > 0 ? Math.round((inZoneCount / stats.sharingCount) * 100) : 100;
  const latestHc = headcounts[0];
  const hcPct =
    latestHc && stats.registeredCount > 0
      ? Math.round((latestHc.responses.length / stats.registeredCount) * 100)
      : 0;

  // Admin Directions Target Calculation
  const primaryMp = meetingPoints.find((m) => m.is_active) || meetingPoints[0];
  const adminOriginLat = adminCoords?.lat ?? primaryMp?.latitude ?? null;
  const adminOriginLng = adminCoords?.lng ?? primaryMp?.longitude ?? null;

  const targetDestLat = adminNavTarget?.latitude ?? adminNavMp?.latitude ?? null;
  const targetDestLng = adminNavTarget?.longitude ?? adminNavMp?.longitude ?? null;
  const targetDestName = adminNavTarget?.display_name ?? adminNavMp?.title ?? '';

  const adminNavDistance =
    targetDestLat !== null && targetDestLng !== null && adminOriginLat !== null && adminOriginLng !== null
      ? getDistanceMeters(adminOriginLat, adminOriginLng, targetDestLat, targetDestLng)
      : null;

  const adminGoogleMapsUrl =
    targetDestLat !== null && targetDestLng !== null
      ? buildGoogleMapsDirectionsUrl({
          originLat: adminOriginLat,
          originLng: adminOriginLng,
          destLat: targetDestLat,
          destLng: targetDestLng,
          travelMode: 'walking'
        })
      : '#';

  const handleCopyInvite = () => {
    if (!inviteUrl) return;
    navigator.clipboard.writeText(inviteUrl);
    setFeedback({ type: 'success', text: 'Invitation URL copied to clipboard.' });
  };

  const handleWhatsAppShare = () => {
    if (!inviteUrl) return;
    const message = `Welcome to LTT BD for "${trip.name}" (${trip.destination})! Open this link (or use code ${activeInvite?.invitation_code || 'KL2026'}) to join our live group map: ${inviteUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="ltt-admin-console flex-1 flex flex-col bg-slate-50">
      {/* Deep-Navy Command Centre Top Bar */}
      <header className="bg-navy-950 text-white px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3">
            <Link href="/admin" aria-label="Back to operations dashboard" className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <BrandIdentity variant="light" compact tagline="" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold">{trip.name}</h1>
              <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-400/30">
                {trip.status}
              </span>
            </div>
            <p className="text-xs text-slate-300">
              {trip.destination} • {trip.start_date} to {trip.end_date} • Capacity: {stats.rosterTotal}/{trip.max_tourists}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href="/"
            className="text-xs font-bold text-slate-300 hover:text-white px-2.5 py-1.5 rounded-full hover:bg-white/10 transition"
          >
            Home
          </Link>
          <Link
            href={`/trip?id=${encodeURIComponent(tripId)}`}
            className="text-xs font-bold text-slate-300 hover:text-white px-2.5 py-1.5 rounded-full hover:bg-white/10 transition"
          >
            Tourist Map
          </Link>
          <Link
            href={`/trip/chat?id=${encodeURIComponent(tripId)}`}
            className="text-xs font-bold text-slate-300 hover:text-white px-2.5 py-1.5 rounded-full hover:bg-white/10 transition"
          >
            Tourist Chat
          </Link>
          <Link
            href={`/trip/essentials?id=${encodeURIComponent(tripId)}`}
            className="text-xs font-bold text-slate-300 hover:text-white px-2.5 py-1.5 rounded-full hover:bg-white/10 transition"
          >
            Hotel &amp; Info
          </Link>
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="text-xs font-bold text-navy-950 bg-gold-400 hover:bg-gold-500 px-3 py-2 rounded-xl flex items-center gap-1.5 shadow-sm"
          >
            <QrCode className="w-3.5 h-3.5" />
            Invite QR Poster
          </button>
          <button
            type="button"
            onClick={handleSafeCsvExport}
            className="text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-2 rounded-xl flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export Safe CSV
          </button>
          <button
            type="button"
            onClick={() => {
              const rows = [
                ['Metric', 'Value'],
                ['Trip Name', trip.name],
                ['Status', trip.status],
                ['Rostered Passengers', String(stats.rosterTotal)],
                ['Joined Passengers', String(stats.registeredCount)],
                ['Actively Sharing GPS', String(stats.sharingCount)],
                ['Offline / Stale', String(stats.offlineCount)],
                ['Active SOS Alerts', String(stats.activeAlertsCount)],
                ['Total SOS Incidents', String(alerts.length)]
              ];
              const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
              const blob = new Blob([csv], { type: 'text/csv' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `${trip.name.replace(/[^a-z0-9]+/gi, '_')}_BI_Report.csv`;
              a.click();
            }}
            className="text-xs font-bold text-white bg-emerald-600/80 hover:bg-emerald-600 px-3 py-2 rounded-xl flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            BI Report
          </button>
          <button
            type="button"
            onClick={loadDetail}
            className="text-xs font-bold text-white bg-brand-600 hover:bg-brand-500 px-3 py-2 rounded-xl flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Live
          </button>
          {trip.status !== 'completed' && trip.status !== 'archived' ? (
            <div className="flex items-center gap-2 pl-2.5 ml-1 border-l border-white/15">
              <button
                type="button"
                onClick={() => handlePostAction({ action: 'archive_trip' }, 'Trip archived.')}
                className="text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 active:scale-95 px-3 py-2 rounded-xl border border-white/10 transition"
              >
                Archive
              </button>
              <button
                type="button"
                onClick={() => setConfirmEndTrip(true)}
                className="text-xs font-bold text-white bg-rose-600/90 hover:bg-rose-600 active:scale-95 px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-sm transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                End Trip &amp; Purge
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handlePostAction({ action: 'revive_trip' }, 'Tour revived with fresh invite link (old sessions revoked).')}
              className="text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 px-3.5 py-2 rounded-xl"
            >
              Revive Tour
            </button>
          )}
        </div>
      </header>

      {/* Command Centre Navigation Tabs */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center gap-2 overflow-x-auto">
        {[
          { id: 'command_map', label: 'Live Map & Radar', icon: MapPin },
          { id: 'incidents', label: `SOS Inbox (${openAlerts.length} Open${alerts.length > openAlerts.length ? ` · ${alerts.length - openAlerts.length} Resolved` : ''})`, icon: ShieldAlert },
          { id: 'directory', label: `Tourist Directory (${passengers.length})`, icon: Users },
          { id: 'group_chat', label: `Live Group Chat (${groupMessages.length})`, icon: MessageCircle },
          { id: 'coordination', label: 'Headcounts, Zones & Broadcasts', icon: ClipboardCheck },
          { id: 'itinerary', label: `Daily Itinerary (${trip.itinerary?.length || 0})`, icon: Calendar },
          { id: 'roster_invites', label: 'Roster Import & Links', icon: FileSpreadsheet },
          { id: 'settings_audit', label: 'Staff, Settings & Audit', icon: Settings }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id as typeof activeSection)}
              className={`py-3.5 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition ${
                isActive
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="max-w-7xl w-full mx-auto p-4 sm:p-8 space-y-6">
        {feedback && (
          <div
            className={`p-3.5 rounded-xl text-xs font-medium border flex items-center justify-between ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="font-bold ml-4">
              ✕
            </button>
          </div>
        )}

        {/* UNMISTAKABLE PULSING EMERGENCY SOS SIREN BANNER WHEN ANY TOURIST NEEDS HELP */}
        {openAlerts.length > 0 && (
          <div className="bg-gradient-to-r from-red-700 via-red-600 to-red-700 text-white rounded-3xl p-5 shadow-2xl border-4 border-amber-400 animate-pulse space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white text-red-700 flex items-center justify-center font-extrabold shadow-lg shrink-0">
                  <ShieldAlert className="w-7 h-7 animate-bounce" />
                </div>
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-widest bg-amber-400 text-navy-950 px-2.5 py-0.5 rounded-full">
                    🚨 URGENT EMERGENCY ASSISTANCE REQUIRED ({openAlerts.length} OPEN)
                  </span>
                  <h2 className="text-lg sm:text-xl font-extrabold mt-1">
                    {openAlerts[0].passenger_name} ({openAlerts[0].tourist_code || 'TB'}) — {openAlerts[0].category}
                  </h2>
                  <p className="text-xs text-red-100">
                    Contact: <strong>{openAlerts[0].contact_details}</strong> • Triggered at {new Date(openAlerts[0].created_at).toLocaleTimeString()}
                    {openAlerts[0].note ? ` • Note: "${openAlerts[0].note}"` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {openAlerts[0].latitude !== null && openAlerts[0].longitude !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('command_map');
                      setFocusedMemberId(openAlerts[0].member_id);
                      const target = mapMarkers.find((m) => m.member_id === openAlerts[0].member_id);
                      if (target) setAdminNavTarget(target);
                    }}
                    className="bg-gold-400 hover:bg-gold-500 text-navy-950 font-extrabold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-lg"
                  >
                    <Navigation className="w-4 h-4" />
                    Locate &amp; Google Maps Directions
                  </button>
                )}
                <a
                  href={`tel:${openAlerts[0].contact_details}`}
                  className="bg-white text-red-700 hover:bg-red-50 font-extrabold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-lg"
                >
                  <Phone className="w-4 h-4" />
                  Call Tourist
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSosId(openAlerts[0].id);
                    setAdminChatChannel('sos');
                    setActiveSection('group_chat');
                  }}
                  className="bg-white text-navy-950 hover:bg-slate-100 font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4 text-red-600" />
                  Live Chat with Tourist
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('incidents')}
                  className="bg-navy-950 hover:bg-navy-900 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-lg"
                >
                  Open SOS Inbox &rarr;
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Linked Overview KPI Cards (Click Any Card to Filter & Jump Directly!) */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
          <button
            type="button"
            onClick={() => {
              setStatusFilter('All');
              setSubgroupFilter('All');
              setPassengerSearch('');
              setActiveSection('directory');
              document.getElementById('admin-target-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className={`text-left p-3.5 rounded-2xl border shadow-sm transition group ${
              activeSection === 'directory' && statusFilter === 'All'
                ? 'bg-brand-50 border-brand-600 ring-2 ring-brand-500/30'
                : 'bg-white hover:bg-brand-50 border-slate-200 hover:border-brand-500'
            }`}
          >
            <div className="text-[11px] text-slate-500 group-hover:text-brand-700 font-semibold flex items-center justify-between">
              <span>Total Roster</span>
              <span className="text-[10px] font-bold text-brand-600">All ({stats.rosterTotal}) &rarr;</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900">{stats.rosterTotal}</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter('Joined');
              setSubgroupFilter('All');
              setActiveSection('directory');
              document.getElementById('admin-target-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className={`text-left p-3.5 rounded-2xl border shadow-sm transition group ${
              activeSection === 'directory' && statusFilter === 'Joined'
                ? 'bg-brand-50 border-brand-600 ring-2 ring-brand-500/30'
                : 'bg-white hover:bg-brand-50 border-slate-200 hover:border-brand-500'
            }`}
          >
            <div className="text-[11px] text-slate-500 group-hover:text-brand-700 font-semibold flex items-center justify-between">
              <span>Joined App</span>
              <span className="text-[10px] font-bold text-brand-600">Joined &rarr;</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900">{stats.registeredCount}</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter('Sharing');
              setActiveSection('directory');
              document.getElementById('admin-target-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className={`text-left p-3.5 rounded-2xl border shadow-sm transition group ${
              statusFilter === 'Sharing'
                ? 'bg-teal-50 border-teal-600 ring-2 ring-teal-500/30'
                : 'bg-white hover:bg-teal-50 border-slate-200 hover:border-teal-500'
            }`}
          >
            <div className="text-[11px] text-slate-500 group-hover:text-teal-700 font-semibold flex items-center justify-between">
              <span>Sharing Now</span>
              <span className="text-[10px] font-bold text-teal-600">Live &rarr;</span>
            </div>
            <div className="text-xl font-extrabold text-teal-600">{stats.sharingCount}</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter('Offline');
              setActiveSection('directory');
              document.getElementById('admin-target-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className={`text-left p-3.5 rounded-2xl border shadow-sm transition group ${
              statusFilter === 'Offline'
                ? 'bg-slate-200 border-slate-600 ring-2 ring-slate-400/30'
                : 'bg-white hover:bg-slate-100 border-slate-200 hover:border-slate-400'
            }`}
          >
            <div className="text-[11px] text-slate-500 font-semibold flex items-center justify-between">
              <span>Stale / Offline</span>
              <span className="text-[10px] font-bold text-slate-600">Offline &rarr;</span>
            </div>
            <div className="text-xl font-extrabold text-slate-600">{stats.offlineCount}</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter('Separated');
              setActiveSection('directory');
              document.getElementById('admin-target-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className={`text-left p-3.5 rounded-2xl border shadow-sm transition group ${
              statusFilter === 'Separated'
                ? 'bg-amber-50 border-amber-600 ring-2 ring-amber-500/30'
                : 'bg-white hover:bg-amber-50 border-slate-200 hover:border-amber-500'
            }`}
          >
            <div className="text-[11px] text-slate-500 group-hover:text-amber-800 font-semibold flex items-center justify-between">
              <span>Possible Separation</span>
              <span className="text-[10px] font-bold text-amber-600">Filter &rarr;</span>
            </div>
            <div className="text-xl font-extrabold text-amber-600">{stats.separatedCount || 0}</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSection('incidents');
              document.getElementById('admin-target-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className={`text-left p-3.5 rounded-2xl border shadow-sm transition group ${
              openAlerts.length > 0
                ? 'bg-red-600 text-white border-red-700 ring-4 ring-red-400/50 animate-pulse'
                : activeSection === 'incidents'
                ? 'bg-red-50 border-red-500 ring-2 ring-red-400/30'
                : 'bg-white hover:bg-red-50 border-slate-200 hover:border-red-400'
            }`}
          >
            <div
              className={`text-[11px] font-semibold flex items-center justify-between ${
                openAlerts.length > 0 ? 'text-red-100' : 'text-slate-500'
              }`}
            >
              <span>Open SOS Alerts</span>
              <span className="text-[10px] font-bold">Inbox &rarr;</span>
            </div>
            <div
              className={`text-xl font-extrabold ${
                openAlerts.length > 0 ? 'text-white' : 'text-red-600'
              }`}
            >
              {openAlerts.length}
            </div>
          </button>
        </div>
        <div id="admin-target-section" />

        {/* Live Telemetry & Safety Health Bars */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid sm:grid-cols-3 gap-4">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
              <span className="flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-brand-600" /> Live GPS Sharing Coverage
              </span>
              <span className="text-brand-700">{sharingPct}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${sharingPct}%` }} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Geofence Cluster Compliance</span>
              <span className="text-emerald-700">{zoneCompliancePct}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${zoneCompliancePct}%` }} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Latest Headcount Check-In Rate</span>
              <span className="text-amber-600">{hcPct}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${hcPct}%` }} />
            </div>
          </div>
        </div>

        {/* SECTION 1: COMMAND MAP & RADAR */}
        {activeSection === 'command_map' && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div id="admin-main-panel" className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Live Group Command Map (Click Any Tourist Pin for Google Maps Directions)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Click any tourist marker to view their distance, call/WhatsApp them, or launch turn-by-turn Google Maps directions.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={subgroupFilter}
                    onChange={(e) => setSubgroupFilter(e.target.value)}
                    className="rounded-xl border border-slate-300 px-2.5 py-1.5 bg-white font-semibold"
                  >
                    <option value="All">All Subgroups</option>
                    <option value="Bus A">Bus A</option>
                    <option value="Bus B">Bus B</option>
                    <option value="Main Group">Main Group</option>
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-xl border border-slate-300 px-2.5 py-1.5 bg-white font-semibold"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Sharing">Sharing Now</option>
                    <option value="Offline">Stale / Offline</option>
                    <option value="Separated">Possible Separation</option>
                  </select>
                </div>
              </div>

              <GroupMap
                members={mapMarkers}
                meetingPoints={meetingPoints}
                essentials={trip.essentials}
                adminOriginCoords={adminCoords}
                focusedMemberId={focusedMemberId}
                routeTargetMember={adminNavTarget}
                routeTargetMeetingPoint={adminNavMp}
                isAdminView={true}
                heightClass="h-[500px]"
                onRequestDirections={(person) => {
                  setAdminNavMp(null);
                  setAdminNavTarget(person);
                }}
                onRequestMeetingPointDirections={(mp) => {
                  setAdminNavTarget(null);
                  setAdminNavMp(mp);
                }}
              />
            </div>

            <div className="space-y-4">
              {/* Quick Tourist Radar List with Direct Directions & WhatsApp Buttons */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Navigation className="w-4 h-4 text-brand-600" />
                    Quick Locate &amp; Directions ({mapMarkers.length})
                  </h3>
                </div>
                <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                  {mapMarkers.map((m) => (
                    <div key={m.member_id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setFocusedMemberId(m.member_id)}
                        className="text-left min-w-0 flex-1 hover:text-brand-600"
                      >
                        <div className="font-bold text-slate-900 truncate">{m.display_name}</div>
                        <div className="text-[11px] text-slate-500">
                          {m.tourist_code} • {m.subgroup_name}
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setFocusedMemberId(m.member_id);
                            setAdminNavMp(null);
                            setAdminNavTarget(m);
                          }}
                          className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-[11px] px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-sm"
                          title="Get Google Maps Directions to this tourist"
                        >
                          <Navigation className="w-3 h-3" />
                          Directions
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Active SOS Queue Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-red-700 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" />
                    Active SOS Queue ({openAlerts.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveSection('incidents')}
                    className="text-xs font-bold text-brand-600 hover:underline"
                  >
                    Inbox &rarr;
                  </button>
                </div>
                {openAlerts.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2 text-center">
                    No active emergency requests right now.
                  </p>
                ) : (
                  openAlerts.slice(0, 3).map((al) => (
                    <div key={al.id} className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs space-y-1.5">
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>{al.passenger_name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-red-600 text-white">
                          {al.priority || 'High'}
                        </span>
                      </div>
                      <div className="text-red-800 font-semibold">{al.category}</div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const target = mapMarkers.find((m) => m.member_id === al.member_id);
                            if (target) {
                              setFocusedMemberId(target.member_id);
                              setAdminNavTarget(target);
                            }
                          }}
                          className="bg-brand-600 text-white px-2.5 py-1 rounded-lg font-bold flex items-center gap-1"
                        >
                          <Navigation className="w-3 h-3" />
                          Directions
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveSection('incidents')}
                          className="bg-red-600 text-white px-2.5 py-1 rounded-lg font-bold"
                        >
                          Respond
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Destructive capacity simulator is restricted to the local sample trip. */}
              {process.env.NODE_ENV === 'development' && trip.id === '11111111-2222-3333-4444-555555555555' && trip.status !== 'completed' && (
                <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 shadow-sm space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                    <FlaskConical className="w-4 h-4 text-amber-700" />
                    Local sample-trip load simulator
                  </h3>
                  <p className="text-[11px] leading-relaxed text-amber-900">Development testing only. Replaces the sample passenger data and should never be used on a real trip.</p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 5, 25, 50, 100].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() =>
                          handlePostAction(
                            { action: 'simulate_tourists', count: cnt },
                            `Loaded ${cnt} demo tourists onto map.`
                          )
                        }
                        className="bg-slate-100 hover:bg-brand-600 hover:text-white text-slate-800 font-bold text-xs py-2 rounded-xl transition"
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECTION 2: INCIDENT INBOX */}
        {activeSection === 'incidents' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                SOS &amp; Assistance Incident Inbox ({alerts.length})
              </h2>
              <p className="text-xs text-slate-500">
                Acknowledge requests, assign field responders, launch Google Maps directions to the tourist, and close with resolution notes.
              </p>
            </div>

            {alerts.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No assistance requests recorded for this trip.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {alerts.map((alert) => {
                  const gmapsUrl =
                    alert.latitude !== null && alert.longitude !== null
                      ? buildGoogleMapsDirectionsUrl({
                          originLat: adminOriginLat,
                          originLng: adminOriginLng,
                          destLat: alert.latitude,
                          destLng: alert.longitude,
                          travelMode: 'walking'
                        })
                      : null;

                  return (
                    <div
                      key={alert.id}
                      className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/50 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-extrabold text-sm text-slate-900">
                            {alert.passenger_name}
                          </span>{' '}
                          <span className="font-mono text-[11px] text-slate-500">
                            ({alert.tourist_code || 'TB'})
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                            {alert.priority || 'High'}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-extrabold text-[11px]">
                            {alert.status}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1 text-slate-700">
                        <div>
                          <strong>Category:</strong> {alert.category || 'Assistance Request'}
                        </div>
                        <div>
                          <strong>Contact:</strong>{' '}
                          <a href={`tel:${alert.contact_details}`} className="text-brand-700 underline font-semibold">
                            {alert.contact_details}
                          </a>
                        </div>
                        {alert.note && (
                          <div>
                            <strong>Tourist Note:</strong> {alert.note}
                          </div>
                        )}
                      </div>

                      <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                        <input
                          type="text"
                          placeholder={alert.assigned_responder || 'Assign Responder (e.g. Guide Rahim)'}
                          value={responderInput[alert.id] ?? alert.assigned_responder ?? ''}
                          onChange={(e) =>
                            setResponderInput((prev) => ({ ...prev, [alert.id]: e.target.value }))
                          }
                          className="rounded-xl border border-slate-300 px-2.5 py-1.5 bg-white"
                        />
                        <input
                          type="text"
                          placeholder={alert.internal_notes || 'Internal staff-only note...'}
                          value={internalNoteInput[alert.id] ?? alert.internal_notes ?? ''}
                          onChange={(e) =>
                            setInternalNoteInput((prev) => ({ ...prev, [alert.id]: e.target.value }))
                          }
                          className="rounded-xl border border-slate-300 px-2.5 py-1.5 bg-white"
                        />
                      </div>

                      {alert.messages && alert.messages.length > 0 && (
                        <div className="bg-white rounded-xl p-2.5 border border-slate-200 max-h-32 overflow-y-auto space-y-1">
                          {alert.messages.map((m) => (
                            <div key={m.id} className="text-[11px]">
                              <span className="font-bold text-slate-900">{m.sender_name}: </span>
                              <span className="text-slate-700">{m.message}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Reply to tourist..."
                          value={replyInput[alert.id] || ''}
                          onChange={(e) =>
                            setReplyInput((prev) => ({ ...prev, [alert.id]: e.target.value }))
                          }
                          className="flex-1 rounded-xl border border-slate-300 px-2.5 py-1.5 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!replyInput[alert.id]?.trim()) return;
                            handlePostAction(
                              {
                                action: 'reply_alert',
                                alertId: alert.id,
                                message: replyInput[alert.id]
                              },
                              'Message sent to tourist.'
                            );
                            setReplyInput((prev) => ({ ...prev, [alert.id]: '' }));
                          }}
                          className="bg-navy-900 text-white px-3 py-1.5 rounded-xl font-bold flex items-center gap-1"
                        >
                          <Send className="w-3 h-3" />
                          Reply
                        </button>
                      </div>

                      <div className="pt-2 border-t border-slate-200 space-y-2">
                        <input
                          type="text"
                          placeholder={alert.resolution_notes || 'Resolution outcome notes (to close incident)...'}
                          value={resolutionInput[alert.id] ?? alert.resolution_notes ?? ''}
                          onChange={(e) =>
                            setResolutionInput((prev) => ({ ...prev, [alert.id]: e.target.value }))
                          }
                          className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 bg-white"
                        />

                        <div className="flex flex-wrap items-center gap-1.5">
                          {gmapsUrl && (
                            <a
                              href={gmapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-brand-600 text-white px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1"
                            >
                              <Navigation className="w-3 h-3" />
                              Directions (Google Maps)
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handlePostAction(
                                {
                                  action: 'update_alert_status',
                                  alertId: alert.id,
                                  status: 'Acknowledged',
                                  assignedResponder: responderInput[alert.id] ?? alert.assigned_responder,
                                  internalNotes: internalNoteInput[alert.id] ?? alert.internal_notes
                                },
                                'Incident acknowledged.'
                              )
                            }
                            className="bg-amber-500 hover:bg-amber-600 text-white px-2.5 py-1.5 rounded-xl font-bold"
                          >
                            Acknowledge
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handlePostAction(
                                {
                                  action: 'update_alert_status',
                                  alertId: alert.id,
                                  status: 'Responding',
                                  assignedResponder: responderInput[alert.id] ?? alert.assigned_responder,
                                  internalNotes: internalNoteInput[alert.id] ?? alert.internal_notes
                                },
                                'Marked as Responding.'
                              )
                            }
                            className="bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1.5 rounded-xl font-bold"
                          >
                            Assign &amp; Respond
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handlePostAction(
                                {
                                  action: 'update_alert_status',
                                  alertId: alert.id,
                                  status: 'Resolved',
                                  resolutionNotes:
                                    resolutionInput[alert.id] || 'Assisted and reunited with group'
                                },
                                'Incident resolved.'
                              )
                            }
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            Resolve &amp; Close
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SECTION 3: TOURIST DIRECTORY (with Direct Directions, WhatsApp, & Call Buttons) */}
        {activeSection === 'directory' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Searchable Tourist Directory — Showing: <span className="text-brand-600">{statusFilter}</span> ({filteredPassengers.length} of {passengers.length})
                </h2>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {[
                    { id: 'All', label: `All Roster (${stats.rosterTotal})` },
                    { id: 'Joined', label: `Joined App (${stats.registeredCount})` },
                    { id: 'Sharing', label: `Sharing Now (${stats.sharingCount})` },
                    { id: 'Offline', label: `Stale / Offline (${stats.offlineCount})` },
                    { id: 'Separated', label: `Possible Separation (${stats.separatedCount || 0})` }
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setStatusFilter(pill.id)}
                      className={`px-3 py-1 rounded-full font-bold transition ${
                        statusFilter === pill.id
                          ? 'bg-navy-900 text-white shadow'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Search name, LTT-ID, phone, status..."
                  value={passengerSearch}
                  onChange={(e) => setPassengerSearch(e.target.value)}
                  className="w-64 rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSafeCsvExport}
                  className="bg-navy-900 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Safe CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 px-3">ID</th>
                    <th className="py-2.5 px-3">Passenger Name</th>
                    <th className="py-2.5 px-3">Subgroup</th>
                    <th className="py-2.5 px-3">Contact (Admin Only)</th>
                    <th className="py-2.5 px-3">Passport (Masked)</th>
                    <th className="py-2.5 px-3">Sharing Status</th>
                    <th className="py-2.5 px-3">Last Update</th>
                    <th className="py-2.5 px-3 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPassengers.map((pax) => {
                    const cleanDigits = pax.contact_number_admin.replace(/[^0-9]/g, '');
                    return (
                      <tr key={pax.roster_id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-600">
                          {pax.tourist_code}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">
                          {pax.display_name}
                          {pax.possible_separation && (
                            <span className="ml-1.5 text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">
                              Possible Separation
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{pax.subgroup_name}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-800">{pax.contact_number_admin}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{pax.passport_masked}</td>
                        <td className="py-2.5 px-3">
                          {!pax.is_claimed ? (
                            <span className="text-slate-400">Not Joined</span>
                          ) : pax.effective_status === 'sharing' ? (
                            <span className="text-teal-700 font-bold">● Sharing Now</span>
                          ) : pax.effective_status === 'disabled' ? (
                            <span className="text-amber-700 font-semibold">● Paused</span>
                          ) : (
                            <span className="text-slate-500 font-semibold">● Stale / Offline</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">
                          {pax.location_updated_at
                            ? new Date(pax.location_updated_at).toLocaleTimeString()
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                          {pax.latitude !== null && pax.longitude !== null && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSection('command_map');
                                setFocusedMemberId(pax.member_id);
                                setAdminNavMp(null);
                                setAdminNavTarget({
                                  ...pax,
                                  member_id: pax.member_id || pax.roster_id,
                                  effective_status:
                                    pax.effective_status === 'not_joined' ? 'unavailable' : pax.effective_status,
                                  is_me: false,
                                  contactNumberAdmin: pax.contact_number_admin
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-600 text-white hover:bg-brand-700 font-bold shadow-sm"
                              title="Get Google Maps Directions"
                            >
                              <Navigation className="w-3 h-3" />
                              Directions
                            </button>
                          )}
                          {cleanDigits.length >= 8 && (
                            <a
                              href={`https://wa.me/${cleanDigits}?text=${encodeURIComponent(
                                `Hello ${pax.display_name}, this is your LTT BD Tour Organizer checking in.`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold"
                            >
                              <MessageCircle className="w-3 h-3" />
                              WhatsApp
                            </a>
                          )}
                          <a
                            href={`tel:${pax.contact_number_admin}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 font-bold"
                          >
                            <Phone className="w-3 h-3" />
                            Call
                          </a>
                          {pax.is_claimed && (
                            <button
                              type="button"
                              onClick={() =>
                                handlePostAction(
                                  { action: 'remove_passenger', rosterId: pax.roster_id },
                                  `Removed session for ${pax.display_name}.`
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 text-red-700 font-bold"
                              title="Remove passenger session"
                            >
                              <UserMinus className="w-3 h-3" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SECTION 3B: IDENTICAL DUAL-CHANNEL ADMIN OPERATIONS & GROUP COMMAND CHAT */}
        {activeSection === 'group_chat' && (() => {
          const currentSosAlert =
            alerts.find((a) => a.id === selectedSosId) || openAlerts[0] || alerts[0] || null;

          return (
            <div className="bg-navy-950 text-white rounded-3xl border border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4">
              {/* Top Channel Switcher (Exact Match to Tourist Chat!) */}
              <div className="grid grid-cols-2 gap-2 bg-navy-900 p-1.5 rounded-2xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setAdminChatChannel('sos')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition ${
                    adminChatChannel === 'sos'
                      ? 'bg-gradient-to-r from-red-600 to-amber-600 text-white shadow-lg'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4" />
                  Direct SOS &amp; Operations Desk ({openAlerts.length} Active)
                </button>

                <button
                  type="button"
                  onClick={() => setAdminChatChannel('group')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition ${
                    adminChatChannel === 'group'
                      ? 'bg-gradient-to-r from-brand-600 to-teal-600 text-white shadow-lg'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <MessageCircle className="w-4 h-4" />
                  Group &amp; Tour Leader Chat ({groupMessages.length})
                </button>
              </div>

              {/* CHANNEL 1: DIRECT SOS & OPERATIONS DESK */}
              {adminChatChannel === 'sos' && (
                <div className="grid lg:grid-cols-12 gap-4">
                  {/* Left Column: SOS Tourist Threads Selector */}
                  <div className="lg:col-span-4 bg-slate-900/90 rounded-2xl border border-white/10 p-3 space-y-2 max-h-[500px] overflow-y-auto">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
                      SOS Assistance Threads ({alerts.length})
                    </div>
                    {alerts.length === 0 ? (
                      <p className="text-xs text-slate-500 py-8 text-center">
                        No SOS threads recorded yet.
                      </p>
                    ) : (
                      alerts.map((al) => {
                        const isSelected = currentSosAlert?.id === al.id;
                        return (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() => setSelectedSosId(al.id)}
                            className={`w-full text-left p-3 rounded-xl border transition space-y-1 ${
                              isSelected
                                ? 'bg-red-950/80 border-red-500 text-white'
                                : 'bg-navy-950/60 border-white/10 text-slate-300 hover:bg-white/5'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-extrabold text-xs">{al.passenger_name}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-600 text-white font-bold">
                                {al.status}
                              </span>
                            </div>
                            <div className="text-[11px] text-amber-300 font-semibold truncate">
                              {al.category}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {al.contact_details} • {new Date(al.created_at).toLocaleTimeString()}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Right Column: Active SOS Chat Thread */}
                  <div className="lg:col-span-8 bg-slate-900/90 rounded-2xl border border-red-500/40 flex flex-col overflow-hidden">
                    {currentSosAlert ? (
                      <>
                        <div className="bg-gradient-to-r from-red-900/80 via-red-800/80 to-navy-900 p-4 border-b border-red-500/30 flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-400 text-navy-950">
                                {currentSosAlert.priority || 'High'}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-white/20 text-white">
                                {currentSosAlert.status}
                              </span>
                            </div>
                            <h3 className="text-sm font-extrabold text-white">
                              {currentSosAlert.passenger_name} ({currentSosAlert.tourist_code || 'TB'}) — {currentSosAlert.category}
                            </h3>
                            <p className="text-[11px] text-red-200">
                              Phone: {currentSosAlert.contact_details}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {currentSosAlert.latitude !== null && currentSosAlert.longitude !== null && (
                              <a
                                href={buildGoogleMapsDirectionsUrl({
                                  originLat: adminOriginLat,
                                  originLng: adminOriginLng,
                                  destLat: currentSosAlert.latitude,
                                  destLng: currentSosAlert.longitude,
                                  travelMode: 'walking'
                                })}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-gold-400 text-navy-950 font-extrabold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1"
                              >
                                <Navigation className="w-3.5 h-3.5" />
                                Directions
                              </a>
                            )}
                            <a
                              href={`tel:${currentSosAlert.contact_details}`}
                              className="bg-white/15 hover:bg-white/25 text-white font-bold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              Call
                            </a>
                            <button
                              type="button"
                              disabled={currentSosAlert.status === 'Acknowledged' || currentSosAlert.status === 'Resolved' || currentSosAlert.status === 'Closed'}
                              onClick={() =>
                                handlePostAction(
                                  {
                                    action: 'update_alert_status',
                                    alertId: currentSosAlert.id,
                                    status: 'Acknowledged'
                                  },
                                  'SOS Acknowledged.'
                                )
                              }
                              className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs px-3 py-1.5 rounded-xl transition"
                            >
                              {currentSosAlert.status === 'Acknowledged' ? 'Acknowledged ✓' : 'Acknowledge'}
                            </button>
                            <button
                              type="button"
                              disabled={currentSosAlert.status === 'Resolved' || currentSosAlert.status === 'Closed'}
                              onClick={() =>
                                handlePostAction(
                                  {
                                    action: 'update_alert_status',
                                    alertId: currentSosAlert.id,
                                    status: 'Resolved',
                                    resolutionNotes: 'Assisted via Operations Live Chat'
                                  },
                                  'SOS Resolved.'
                                )
                              }
                              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs px-3 py-1.5 rounded-xl transition"
                            >
                              {currentSosAlert.status === 'Resolved' ? 'Resolved ✓' : 'Resolve'}
                            </button>
                            <button
                              type="button"
                              disabled={currentSosAlert.status === 'Closed'}
                              onClick={() =>
                                handlePostAction(
                                  {
                                    action: 'update_alert_status',
                                    alertId: currentSosAlert.id,
                                    status: 'Closed',
                                    resolutionNotes: 'Closed via Operations Live Chat'
                                  },
                                  'SOS Closed.'
                                )
                              }
                              className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs px-3 py-1.5 rounded-xl transition"
                            >
                              {currentSosAlert.status === 'Closed' ? 'Closed ✓' : 'Close'}
                            </button>
                          </div>
                        </div>

                        {/* Quick Operations Reply Chips */}
                        <div className="px-4 py-2.5 bg-navy-950/60 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto">
                          {[
                            '🚨 Operations received your SOS! Stay where you are, a guide is heading to your GPS pin.',
                            '📞 Calling your registered mobile number now.',
                            '🧭 We have locked onto your GPS coordinates and are 5 mins away.',
                            '🏨 Please wait inside the nearest safe lobby; responder assigned.'
                          ].map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() =>
                                handlePostAction(
                                  {
                                    action: 'reply_alert',
                                    alertId: currentSosAlert.id,
                                    message: chip
                                  },
                                  'Operations reply sent.'
                                )
                              }
                              className="text-[11px] font-bold bg-slate-800 hover:bg-red-600 text-slate-200 hover:text-white px-3 py-1.5 rounded-full whitespace-nowrap border border-slate-700 transition"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>

                        {/* Message Feed */}
                        <div ref={adminSosFeedRef} className="flex-1 p-4 space-y-3 overflow-y-auto max-h-80">
                          {(currentSosAlert.messages || []).map((m) => {
                            const isStaff = m.sender_role === 'admin';
                            return (
                              <div
                                key={m.id}
                                className={`flex flex-col ${isStaff ? 'items-end' : 'items-start'}`}
                              >
                                <div
                                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs space-y-1 shadow-lg ${
                                    isStaff
                                      ? 'bg-gradient-to-r from-amber-500/25 to-red-500/25 border border-amber-400/50 text-white'
                                      : 'bg-slate-800 text-white border border-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-4 text-[10px]">
                                    <span className="font-extrabold text-gold-400">
                                      {m.sender_name}
                                      {isStaff && (
                                        <span className="ml-1.5 bg-gold-400 text-navy-950 px-1.5 py-0.2 rounded font-extrabold">
                                          OPERATIONS DESK
                                        </span>
                                      )}
                                    </span>
                                    <span className="text-slate-300">
                                      {new Date(m.created_at).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}
                                    </span>
                                  </div>
                                  <p className="leading-relaxed text-sm">{m.message}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Composer */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!adminSosReplyText.trim()) return;
                            handlePostAction(
                              {
                                action: 'reply_alert',
                                alertId: currentSosAlert.id,
                                message: adminSosReplyText
                              },
                              'Operations reply sent.'
                            );
                            setAdminSosReplyText('');
                          }}
                          className="p-3.5 bg-navy-950 border-t border-white/10 flex items-center gap-2"
                        >
                          <input
                            type="text"
                            placeholder={`Reply directly to ${currentSosAlert.passenger_name}...`}
                            value={adminSosReplyText}
                            onChange={(e) => setAdminSosReplyText(e.target.value)}
                            className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-xs text-white placeholder-slate-400"
                          />
                          <button
                            type="submit"
                            className="bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs px-5 py-3 rounded-xl flex items-center gap-1.5 shadow-lg"
                          >
                            <Send className="w-4 h-4" />
                            Send SOS Reply
                          </button>
                        </form>
                      </>
                    ) : (
                      <div className="p-10 text-center text-xs text-slate-400 my-auto">
                        No active SOS thread selected.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CHANNEL 2: GROUP & TOUR LEADER CHAT (Same fast Realtime UI as Guest Chat) */}
              {adminChatChannel === 'group' && (
                <RealtimeGroupChat
                  tripId={tripId}
                  tripName={trip.name}
                  role="admin"
                  senderId="admin-ops"
                  senderName="LTT BD Operations"
                  senderCode="STAFF"
                  initialMessages={groupMessages}
                  peerCount={stats.registeredCount}
                  onRefreshSync={loadDetail}
                  presets={[
                    'Please proceed to the scheduled meeting point in 15 minutes.',
                    'The coach is ready for boarding. Please follow your tour leader.',
                    'Please complete the active roll call check-in.',
                    'Please check your itinerary for the next group meal time and venue.'
                  ]}
                />
              )}
            </div>
          );
        })()}

        {/* SECTION 4: SMART COORDINATION */}
        {activeSection === 'coordination' && (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Digital Headcount Roll Call Manager */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-brand-600" />
                Digital Headcount Roll Calls
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handlePostAction(
                    {
                      action: 'start_headcount',
                      title: hcTitle || 'Group Assembly Roll Call',
                      subgroupName: hcSubgroup
                    },
                    'Digital Headcount started.'
                  );
                  setHcTitle('');
                }}
                className="space-y-2.5 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Roll Call Title (e.g. Coach Boarding Check)"
                  value={hcTitle}
                  onChange={(e) => setHcTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={hcSubgroup}
                    onChange={(e) => setHcSubgroup(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  >
                    <option value="All">All Tourists</option>
                    <option value="Bus A">Bus A</option>
                    <option value="Bus B">Bus B</option>
                  </select>
                  <button
                    type="submit"
                    className="flex-1 bg-brand-600 hover:bg-brand-700 text-white font-bold py-2 rounded-xl"
                  >
                    Start Roll Call
                  </button>
                </div>
              </form>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                {headcounts.map((hc) => {
                  const presentCount = hc.responses.filter((r) => r.status === 'present').length;
                  const helpCount = hc.responses.filter((r) => r.status === 'needs_help').length;
                  const notResponded = Math.max(0, stats.registeredCount - hc.responses.length);
                  return (
                    <div
                      key={hc.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>{hc.title}</span>
                        <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-brand-100 text-brand-800">
                          {hc.status}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                        <div className="bg-emerald-50 text-emerald-800 p-1.5 rounded-lg font-bold">
                          Present: {presentCount}
                        </div>
                        <div className="bg-amber-50 text-amber-800 p-1.5 rounded-lg font-bold">
                          Pending: {notResponded}
                        </div>
                        <div className="bg-red-50 text-red-800 p-1.5 rounded-lg font-bold">
                          Help: {helpCount}
                        </div>
                      </div>
                      {hc.status === 'open' && (
                        <button
                          type="button"
                          onClick={() =>
                            handlePostAction(
                              { action: 'close_headcount', sessionId: hc.id },
                              'Roll call closed.'
                            )
                          }
                          className="w-full py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                        >
                          Close Roll Call
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Meeting Points & Geofence Manager */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Flag className="w-4 h-4 text-amber-500" />
                Meeting Points &amp; Geofences
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const latitude = Number(mpLat);
                  const longitude = Number(mpLng);
                  const radius = Number(mpRadius);
                  if (!mpLat.trim() || !mpLng.trim() || !Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
                    setFeedback({ type: 'error', text: 'Enter valid latitude (-90 to 90) and longitude (-180 to 180) for this meeting point.' });
                    return;
                  }
                  if (!Number.isFinite(radius) || radius < 10 || radius > 10000) {
                    setFeedback({ type: 'error', text: 'Meeting point radius must be between 10 and 10,000 metres.' });
                    return;
                  }
                  void handlePostAction(
                    {
                      action: 'create_meeting_point',
                      title: mpTitle,
                      latitude,
                      longitude,
                      radiusMeters: radius,
                      notes: mpNotes,
                      scheduledAt: new Date(Date.now() + 2 * 3600 * 1000).toISOString()
                    },
                    'Meeting Point & Geofence created.'
                  ).then((result) => {
                    if (result) {
                      setMpTitle('');
                      setMpLat('');
                      setMpLng('');
                      setMpNotes('');
                    }
                  });
                }}
                className="space-y-2.5 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Checkpoint Title (e.g. Hotel Grand Lobby)"
                  value={mpTitle}
                  onChange={(e) => setMpTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="-90"
                    max="90"
                    step="any"
                    required
                    placeholder="Lat"
                    value={mpLat}
                    onChange={(e) => setMpLat(e.target.value)}
                    className="rounded-xl border border-slate-300 px-2.5 py-1.5"
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    min="-180"
                    max="180"
                    step="any"
                    required
                    placeholder="Lng"
                    value={mpLng}
                    onChange={(e) => setMpLng(e.target.value)}
                    className="rounded-xl border border-slate-300 px-2.5 py-1.5"
                  />
                  <input
                    type="number"
                    min="10"
                    max="10000"
                    step="10"
                    required
                    placeholder="Radius (m)"
                    value={mpRadius}
                    onChange={(e) => setMpRadius(e.target.value)}
                    className="rounded-xl border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Instructions / Notes..."
                  value={mpNotes}
                  onChange={(e) => setMpNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <button
                  type="submit"
                  className="w-full bg-amber-500 hover:bg-amber-600 text-navy-950 font-extrabold py-2 rounded-xl"
                >
                  Add Meeting Point &amp; Geofence
                </button>
              </form>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                {meetingPoints.map((mp) => (
                  <div
                    key={mp.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{mp.title}</div>
                      <div className="text-[11px] text-slate-500">
                        Geofence: {mp.radius_meters}m • {mp.is_active ? 'Active' : 'Inactive'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handlePostAction({
                            action: 'toggle_meeting_point',
                            meetingPointId: mp.id
                          })
                        }
                        className="px-2 py-1 rounded bg-white border border-slate-300 text-[11px] font-semibold"
                      >
                        {mp.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handlePostAction({
                            action: 'delete_meeting_point',
                            meetingPointId: mp.id
                          })
                        }
                        className="px-2 py-1 rounded bg-red-50 text-red-600 text-[11px] font-semibold"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Announcements Broadcast Manager */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-brand-600" />
                Trip Announcements
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handlePostAction(
                    {
                      action: 'create_announcement',
                      title: annTitle,
                      body: annBody,
                      subgroupName: annSubgroup,
                      priority: annPriority,
                      destinations: ['essentials', 'notifications', 'push', 'chat']
                    },
                    'Announcement published to tourists.'
                  );
                  setAnnTitle('');
                  setAnnBody('');
                }}
                className="space-y-2.5 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Headline (e.g. Coach Departure in 15 Mins)"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <textarea
                  rows={2}
                  required
                  placeholder="Announcement message..."
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={annSubgroup}
                    onChange={(e) => setAnnSubgroup(e.target.value)}
                    className="rounded-xl border border-slate-300 px-2.5 py-1.5 bg-white"
                  >
                    <option value="All">All Tourists</option>
                    <option value="Bus A">Bus A</option>
                    <option value="Bus B">Bus B</option>
                  </select>
                  <select
                    value={annPriority}
                    onChange={(e) => setAnnPriority(e.target.value as typeof annPriority)}
                    className="rounded-xl border border-slate-300 px-2.5 py-1.5 bg-white"
                  >
                    <option value="normal">Normal Priority</option>
                    <option value="important">Important</option>
                    <option value="urgent">Urgent Alert</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full bg-navy-900 hover:bg-navy-800 text-white font-bold py-2 rounded-xl"
                >
                  Broadcast Announcement
                </button>
              </form>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                {announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{ann.title}</span>
                      <span className="text-[10px] text-emerald-700">
                        Read by {ann.read_by_member_ids.length}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px]">{ann.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SECTION 5: INTERACTIVE DAILY ITINERARY BUILDER */}
        {activeSection === 'itinerary' && (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 text-xs">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-brand-600" />
                Add Daily Itinerary Activity
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handlePostAction(
                    {
                      action: 'add_itinerary',
                      dayLabel: itDay,
                      timeLabel: itTime,
                      title: itTitle,
                      locationName: itLocation,
                      instructions: itInstructions
                    },
                    'Itinerary item added and synced to all tourist devices.'
                  );
                  setItTitle('');
                  setItLocation('');
                  setItInstructions('');
                }}
                className="space-y-2.5"
              >
                <input
                  type="text"
                  required
                  placeholder="Day Label (e.g. Day 2 • 15 Nov 2026)"
                  value={itDay}
                  onChange={(e) => setItDay(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder="Time (e.g. 10:30 AM)"
                  value={itTime}
                  onChange={(e) => setItTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder="Activity Title (e.g. Batu Caves Guided Tour)"
                  value={itTitle}
                  onChange={(e) => setItTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder="Meeting / Venue Location"
                  value={itLocation}
                  onChange={(e) => setItLocation(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <textarea
                  rows={2}
                  required
                  placeholder="Instructions for tourists..."
                  value={itInstructions}
                  onChange={(e) => setItInstructions(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <button
                  type="submit"
                  className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 rounded-xl"
                >
                  Publish Itinerary Item
                </button>
              </form>
            </div>

            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Published Trip Schedule ({(trip.itinerary || []).length} Activities)
              </h3>
              <div className="space-y-3">
                {(trip.itinerary || []).map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="font-bold text-brand-700">
                        {item.day_label} • {item.time_label}
                      </div>
                      <div className="text-sm font-extrabold text-slate-900">{item.title}</div>
                      <div className="text-slate-700 font-semibold">📍 {item.location_name}</div>
                      <p className="text-slate-500">{item.notes}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handlePostAction(
                          { action: 'delete_itinerary', itemId: item.id },
                          'Removed itinerary item.'
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 font-bold"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SECTION 6: ROSTER IMPORT & INVITATION LINKS */}
        {activeSection === 'roster_invites' && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Share2 className="w-4 h-4 text-brand-600" />
                Tourist Invitation URL, Short Code &amp; QR Poster
              </h3>
              {inviteUrl ? (
                <>
                  <div className="bg-slate-100 p-3 rounded-xl text-xs font-mono break-all text-slate-800 border border-slate-200">
                    <div>URL: {inviteUrl}</div>
                    <div className="mt-1 font-bold text-brand-700">
                      Short Invitation Code: {activeInvite?.invitation_code || 'KL2026'}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="bg-navy-900 text-white text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy URL
                    </button>
                    <button
                      type="button"
                      onClick={handleWhatsAppShare}
                      className="bg-emerald-600 text-white text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      className="bg-gold-400 text-navy-950 text-xs font-extrabold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Show QR
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handlePostAction(
                        { action: 'rotate_invite', revokeExisting: true },
                        'Previous link revoked and new invitation token generated.'
                      )
                    }
                    className="w-full text-xs font-semibold text-red-600 py-2 border border-slate-200 rounded-xl"
                  >
                    Revoke Current Link &amp; Rotate Token
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    handlePostAction(
                      { action: 'rotate_invite', revokeExisting: false },
                      'Invitation link generated.'
                    )
                  }
                  className="w-full bg-brand-600 text-white text-xs font-bold py-2.5 rounded-xl"
                >
                  Generate Invitation Link
                </button>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-brand-600" />
                  CSV / Excel Passenger Roster Import
                </h3>
                <a
                  href="/samples/LTTBD_Sample_Passenger_Roster.xlsx"
                  download
                  className="text-xs font-bold text-brand-600 hover:underline"
                >
                  Download Sample .xlsx
                </a>
              </div>
              <p className="text-xs text-slate-500">
                Validates mandatory columns (<code>SL</code>, <code>Passenger Name</code>, <code>Passport Number</code>, <code>Contact Number</code>), detects duplicates, and reports row-level errors.
              </p>
              <label className="block w-full cursor-pointer">
                <div className="border-2 border-dashed border-brand-200 hover:border-brand-500 bg-brand-50/40 rounded-2xl p-5 text-center transition">
                  <Upload className="w-6 h-6 text-brand-600 mx-auto mb-1" />
                  <span className="text-xs font-bold text-brand-700 block">
                    {uploading ? 'Validating & Importing...' : 'Click to Upload .xlsx or .csv Roster'}
                  </span>
                </div>
                <input
                  type="file"
                  accept=".xlsx,.csv,.xls"
                  onChange={handleRosterUpload}
                  disabled={uploading || trip.status === 'completed'}
                  className="hidden"
                />
              </label>

              {uploadErrors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 max-h-44 overflow-y-auto space-y-1">
                  <p className="text-xs font-bold text-red-800">
                    Validation Errors ({uploadErrors.length}):
                  </p>
                  {uploadErrors.map((err, i) => (
                    <p key={i} className="text-[11px] text-red-700">
                      • {err}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECTION 7: FULL EDIT TRIP, TOUR LEADERS, & AUDIT TRAIL */}
        {activeSection === 'settings_audit' && (
          <div className="space-y-6">
            {/* Full Edit Trip & Organizer Helpline Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Settings className="w-4 h-4 text-brand-600" />
                    Edit Trip Details, Top Helpline &amp; Hotel Info
                  </h3>
                  <p className="text-slate-500 mt-0.5">
                    Update any trip field live — changes sync immediately to all traveller phones, the Top Call Helpline bar, and the Show-to-Taxi card.
                  </p>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Trip Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="e.g., Malaysia Discovery Tour"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Destination</label>
                  <input
                    type="text"
                    value={editDest}
                    onChange={(e) => setEditDest(e.target.value)}
                    placeholder="e.g., Kuala Lumpur & Penang"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Trip Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as Trip['status'])}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="active">Active (Live)</option>
                    <option value="completed">Completed</option>
                    <option value="archived">Archived</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={editStart}
                    onChange={(e) => setEditStart(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    value={editEnd}
                    onChange={(e) => setEditEnd(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Max Travellers (up to 200)</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={editMaxPax}
                    onChange={(e) => setEditMaxPax(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              {/* Tour Organizer Top Helpline Highlight Box */}
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-extrabold text-emerald-900 mb-1">
                    Tour Organizer / Lead Name (Top Bar)
                  </label>
                  <input
                    type="text"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g., Tanvir Ahmed (Tour Leader)"
                    className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-extrabold text-emerald-900 mb-1">
                    Tour Organizer Top Call Helpline Number (Phone &amp; WhatsApp)
                  </label>
                  <input
                    type="text"
                    value={orgContact}
                    onChange={(e) => setOrgContact(e.target.value)}
                    placeholder="e.g., +8801830870731"
                    className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2"
                  />
                </div>
              </div>

              {/* Hotel, Airport & Emergency Info */}
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Group Hotel Name</label>
                  <input
                    type="text"
                    value={hotelName}
                    onChange={(e) => setHotelName(e.target.value)}
                    placeholder="Hotel name for Taxi Card"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hotel Address</label>
                  <input
                    type="text"
                    value={hotelAddress}
                    onChange={(e) => setHotelAddress(e.target.value)}
                    placeholder="Full street address"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hotel Phone</label>
                  <input
                    type="text"
                    value={hotelPhone}
                    onChange={(e) => setHotelPhone(e.target.value)}
                    placeholder="+60 ..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hotel Latitude (optional)</label>
                  <input
                    type="text"
                    value={hotelLat}
                    onChange={(e) => setHotelLat(e.target.value)}
                    placeholder="e.g., 3.1499"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hotel Longitude (optional)</label>
                  <input
                    type="text"
                    value={hotelLng}
                    onChange={(e) => setHotelLng(e.target.value)}
                    placeholder="e.g., 101.7137"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Airport &amp; Terminal</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={airportName}
                      onChange={(e) => setAirportName(e.target.value)}
                      placeholder="Airport"
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2"
                    />
                    <input
                      type="text"
                      value={airportTerminal}
                      onChange={(e) => setAirportTerminal(e.target.value)}
                      placeholder="Terminal"
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Local Police / Medical</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={localPolice}
                      onChange={(e) => setLocalPolice(e.target.value)}
                      placeholder="Police (e.g., 999)"
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2"
                    />
                    <input
                      type="text"
                      value={localMedical}
                      onChange={(e) => setLocalMedical(e.target.value)}
                      placeholder="Medical"
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Embassy Name</label>
                  <input
                    type="text"
                    value={embassyName}
                    onChange={(e) => setEmbassyName(e.target.value)}
                    placeholder="Bangladesh High Commission"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Embassy Phone</label>
                  <input
                    type="text"
                    value={embassyPhone}
                    onChange={(e) => setEmbassyPhone(e.target.value)}
                    placeholder="Emergency hotline"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Destination Tips &amp; Group Instructions</label>
                <textarea
                  rows={2}
                  value={destTips}
                  onChange={(e) => setDestTips(e.target.value)}
                  placeholder="Meeting notes, local currency tips, weather, dress code..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              {/* Tracking & Privacy Settings Row */}
              <div className="grid sm:grid-cols-2 md:grid-cols-5 gap-3 pt-2 border-t border-slate-100 items-end">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Stale Threshold (s)</label>
                  <input
                    type="number"
                    value={staleSec}
                    onChange={(e) => setStaleSec(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">GPS Interval (s)</label>
                  <input
                    type="number"
                    value={intervalSec}
                    onChange={(e) => setIntervalSec(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Separation Alert (m)</label>
                  <input
                    type="number"
                    value={sepMeters}
                    onChange={(e) => setSepMeters(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Retention (days)</label>
                  <input
                    type="number"
                    value={retentionDays}
                    onChange={(e) => setRetentionDays(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-1.5"
                  />
                </div>
                <label className="flex items-center gap-2 font-semibold text-slate-700 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editRequirePassport}
                    onChange={(e) => setEditRequirePassport(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Require Passport
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={savingTrip}
                  onClick={async () => {
                    if (!tripId) return;
                    setSavingTrip(true);
                    setTripSaveNote(null);
                    try {
                      const parsedLat = hotelLat.trim() ? Number(hotelLat) : null;
                      const parsedLng = hotelLng.trim() ? Number(hotelLng) : null;
                      const essentialsPayload = {
                        organizer_name: orgName.trim(),
                        organizer_hotline: orgContact.trim(),
                        hotel_name: hotelName.trim(),
                        hotel_address: hotelAddress.trim(),
                        hotel_phone: hotelPhone.trim(),
                        hotel_lat: parsedLat !== null && Number.isFinite(parsedLat) ? parsedLat : null,
                        hotel_lng: parsedLng !== null && Number.isFinite(parsedLng) ? parsedLng : null,
                        airport_name: airportName.trim(),
                        airport_terminal: airportTerminal.trim(),
                        local_emergency_police: localPolice.trim(),
                        local_emergency_medical: localMedical.trim(),
                        embassy_name: embassyName.trim(),
                        embassy_phone: embassyPhone.trim(),
                        destination_tips: destTips.trim()
                      };
                      const res = await apiFetch(`/api/admin/trips/${tripId}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          action: 'update_trip',
                          name: editName,
                          destination: editDest,
                          start_date: editStart,
                          end_date: editEnd,
                          max_tourists: editMaxPax,
                          status: editStatus,
                          require_passport: editRequirePassport,
                          organizerName: orgName,
                          organizerContact: orgContact,
                          staleThresholdSeconds: staleSec,
                          updateIntervalSeconds: intervalSec,
                          retentionDays,
                          separationThresholdMeters: sepMeters,
                          essentials: essentialsPayload
                        })
                      });
                      const data = await res.json().catch(() => ({}));
                      if (res.ok) {
                        setTripSaveNote({ type: 'success', text: '✅ All trip details, Top Helpline & hotel info saved live!' });
                        setFeedback({ type: 'success', text: 'All trip details, helpline, and hotel info saved live!' });
                        await loadDetail();
                      } else if (String(data.error || '').includes('Unsupported action')) {
                        // Fallback if admin-trips Edge Function has not been redeployed yet
                        const fbRes = await apiFetch(`/api/admin/trips/${tripId}`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ action: 'update_essentials', essentials: essentialsPayload })
                        });
                        if (fbRes.ok) {
                          setTripSaveNote({
                            type: 'success',
                            text: '✅ Helpline, Organizer & Hotel saved! (Run deploy-supabase-functions.bat to also enable editing dates/status/leaders.)'
                          });
                          await loadDetail();
                        } else {
                          setTripSaveNote({ type: 'error', text: data.error || 'Failed to save changes.' });
                        }
                      } else {
                        setTripSaveNote({ type: 'error', text: data.error || 'Could not save changes.' });
                      }
                    } catch {
                      setTripSaveNote({ type: 'error', text: 'Network error while saving trip changes.' });
                    } finally {
                      setSavingTrip(false);
                    }
                  }}
                  className="w-full sm:w-auto px-6 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-extrabold py-2.5 rounded-xl shadow transition"
                >
                  {savingTrip ? 'Saving Changes...' : 'Save All Trip Changes'}
                </button>
                {tripSaveNote && (
                  <span
                    className={`text-xs font-bold px-3 py-2 rounded-xl border ${
                      tripSaveNote.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {tripSaveNote.text}
                  </span>
                )}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Tour Leaders & Operations Staff Manager */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 text-xs">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-brand-600" />
                  Tour Leaders, Organizers &amp; Responders ({admins.length})
                </h3>
                <p className="text-slate-500">
                  Add Tour Leaders or Assistant Leaders to give them access to manage this trip in Operations.
                </p>
                <div className="space-y-2">
                  {admins.map((adm) => (
                    <div
                      key={adm.id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{adm.admin_name}</div>
                        <div className="text-slate-500 truncate">{adm.admin_email}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-700 font-bold border border-brand-200">
                          {adm.role.replace(/_/g, ' ')}
                        </span>
                        {admins.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              handlePostAction(
                                { action: 'remove_admin', adminId: adm.id },
                                `Removed ${adm.admin_name} from trip staff.`
                              )
                            }
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200"
                            title="Remove leader"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newAdminEmail) return;
                    handlePostAction(
                      {
                        action: 'add_admin',
                        email: newAdminEmail,
                        name: newAdminName || newAdminEmail,
                        role: newAdminRole
                      },
                      `Added ${newAdminName || newAdminEmail} as ${newAdminRole.replace(/_/g, ' ')}.`
                    );
                    setNewAdminEmail('');
                    setNewAdminName('');
                  }}
                  className="space-y-2 pt-3 border-t border-slate-100"
                >
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Tour Leader Name"
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Tour Leader Email"
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <select
                    value={newAdminRole}
                    onChange={(e) => setNewAdminRole(e.target.value as AdminRole)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  >
                    <option value="tour_leader">Tour Leader</option>
                    <option value="assistant_leader">Assistant Tour Leader</option>
                    <option value="trip_organizer">Trip Organizer</option>
                    <option value="tour_manager">Tour Manager / Guide</option>
                    <option value="responder">Field Responder</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                  <button
                    type="submit"
                    className="w-full bg-navy-900 hover:bg-navy-950 text-white font-extrabold py-2.5 rounded-xl transition"
                  >
                    + Add Tour Leader / Staff
                  </button>
                </form>
              </div>

              {/* Security & Activity Audit Trail */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 text-xs">
                <h3 className="text-sm font-extrabold text-slate-900">Security &amp; Activity Audit Trail</h3>
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] flex items-start justify-between gap-2"
                    >
                      <div>
                        <span className="font-bold text-slate-900">{log.action}</span>
                        <span className="text-slate-500"> by {log.actor_label}</span>
                      </div>
                      <span className="text-slate-400 shrink-0">
                        {new Date(log.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Admin Google Maps Directions & Route Preview Confirmation Modal */}
      {(adminNavTarget || adminNavMp) && targetDestLat !== null && targetDestLng !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
                <Navigation className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Navigate to {targetDestName}
                </h3>
                <p className="text-xs text-slate-500">
                  {adminNavDistance !== null
                    ? `Straight-line distance: ${formatDistance(adminNavDistance)}`
                    : 'Route previewed on Command Map'}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 border border-slate-200 leading-relaxed">
              A dashed route line is previewed on your Command Map. Click below to open turn-by-turn navigation to <strong>{targetDestName}</strong> in <strong>Google Maps</strong>.
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setAdminNavTarget(null);
                  setAdminNavMp(null);
                }}
                className="py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Close Preview
              </button>
              <a
                href={adminGoogleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  setAdminNavTarget(null);
                  setAdminNavMp(null);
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

      {/* QR Code Invitation Poster Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600">
              LTT BD • Group Onboarding QR
            </span>
            <h3 className="text-lg font-extrabold text-slate-900">{trip.name}</h3>
            <div id="ltt-qr-print-wrap" className="flex justify-center">
              <RealQrCode
                value={inviteUrl || ''}
                size={200}
                label={trip.name}
                sublabel={`Invite Code: ${activeInvite?.invitation_code || 'KL2026'}`}
              />
            </div>
            <p className="text-xs text-slate-500 break-all font-mono bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              {inviteUrl}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="py-2.5 rounded-xl bg-brand-600 text-white text-xs font-extrabold"
              >
                Copy Invite Link
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const win = window.open('', '_blank', 'width=800,height=1000');
                if (!win) return;
                const qrImg = document.querySelector('#ltt-qr-print-wrap img, #ltt-qr-print-wrap canvas, #ltt-qr-print-wrap svg');
                const qrHtml = qrImg ? qrImg.outerHTML : '';
                win.document.write(`<!doctype html><html><head><title>${trip.name} — Welcome QR Poster</title><style>body{font-family:system-ui,sans-serif;text-align:center;padding:48px 32px;color:#0f172a}h1{font-size:34px;margin:8px 0}p{font-size:18px;color:#475569}.box{border:4px solid #1d4ed8;border-radius:28px;padding:36px;max-width:560px;margin:24px auto}.code{font-size:28px;font-weight:900;letter-spacing:3px;background:#eff6ff;color:#1d4ed8;padding:12px 24px;border-radius:14px;display:inline-block;margin-top:16px}.help{margin-top:24px;font-size:20px;font-weight:800;color:#047857}</style></head><body><div style="font-weight:900;letter-spacing:2px;color:#1d4ed8">LTT BD • GROUP TRAVEL COMPANION</div><h1>${trip.name}</h1><p>${trip.destination} · ${formatTripDateRange(trip.start_date, trip.end_date)}</p><div class="box"><div style="font-weight:800;font-size:20px;margin-bottom:18px">Scan to Join Live Map, Schedule &amp; Helpline</div>${qrHtml}<div class="code">${activeInvite?.invitation_code || 'LTTBD'}</div><p style="font-size:13px;word-break:break-all;margin-top:14px">${inviteUrl}</p></div>${trip.organizer_contact ? `<div class="help">📞 Tour Helpline: ${trip.organizer_contact}</div>` : ''}<script>window.onload=()=>window.print();</script></body></html>`);
                win.document.close();
              }}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold"
            >
              🖨️ Print A4 Airport / Bus Welcome Poster
            </button>
          </div>
        </div>
      )}

      {/* Confirm End Trip & Purge Personal Data Modal */}
      {confirmEndTrip && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-extrabold text-red-700 flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              End Trip &amp; Purge Personal Data?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Ending <strong>{trip.name}</strong> revokes all invitation tokens and permanently deletes imported passport hashes, contact numbers, memberships, location points, and emergency alerts.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmEndTrip(false)}
                className="text-xs font-bold text-slate-600 px-4 py-2 rounded-xl border border-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmEndTrip(false);
                  await handlePostAction(
                    { action: 'end_and_purge' },
                    'Trip ended and all personal data purged.'
                  );
                }}
                className="text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 px-4 py-2 rounded-xl"
              >
                Confirm Purge &amp; Close Trip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
