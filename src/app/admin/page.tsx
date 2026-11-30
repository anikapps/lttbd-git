'use client';

import { MAX_PASSENGERS_PER_TRIP } from '@/lib/capacity';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api-client';
import {
  MapPin,
  PlusCircle,
  Users,
  Radio,
  WifiOff,
  AlertTriangle,
  Calendar,
  LogOut,
  CheckCircle2,
  Clock,
  Shield,
  Lock,
  ArrowRight,
  RefreshCw,
  Sparkles,
  Activity
} from 'lucide-react';
import { Trip, EmergencyAlert } from '@/types/lttbd';
import MinimalNav from '@/components/MinimalNav';
import BrandIdentity from '@/components/BrandIdentity';
import { loadSavedAdminEmail, saveAdminEmail, storeBrowserPasswordCredential } from '@/lib/client-credentials';
<<<<<<< HEAD
import { formatFriendlyDateRange, formatStaffDisplayName } from '@/lib/ux-helpers';
=======
import { formatStaffDisplayName, formatTripDateRange } from '@/lib/i18n';

>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229

function localDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

interface DashboardMetrics {
  totalActiveTrips: number;
  upcomingTrips: number;
  completedTrips: number;
  totalRegisteredTourists: number;
  currentlySharing: number;
  stoppedSharing: number;
  offlineTourists: number;
  activeEmergencyRequests: number;
}

interface DashboardTrip extends Trip {
  rosterCount?: number;
  joinedCount?: number;
  activeAlertCount?: number;
}

function normalizeDashboardMetrics(
  raw: Record<string, unknown> | null | undefined,
  tripsList: DashboardTrip[],
  alertsList: EmergencyAlert[]
): DashboardMetrics {
  const m = raw || {};
  const num = (...keys: string[]) => {
    for (const k of keys) {
      if (typeof m[k] === 'number' && !Number.isNaN(m[k] as number)) {
        return m[k] as number;
      }
    }
    return undefined;
  };

  const activeFromTrips = tripsList.filter((t) => t.status === 'active').length;
  const upcomingFromTrips = tripsList.filter((t) => t.status === 'upcoming').length;
  const completedFromTrips = tripsList.filter((t) => t.status === 'completed' || t.status === 'archived').length;
  const rosteredFromTrips = tripsList.reduce((sum, t) => sum + (typeof t.rosterCount === 'number' ? t.rosterCount : 0), 0);
  const joinedFromTrips = tripsList.reduce((sum, t) => sum + (typeof t.joinedCount === 'number' ? t.joinedCount : 0), 0);

  const currentlySharing = num('currentlySharing') ?? 0;
  const totalJoined = num('totalRegistered') ?? joinedFromTrips;
  const stoppedSharing = num('stoppedSharing') ?? 0;
  const computedOffline = Math.max(0, totalJoined - currentlySharing - stoppedSharing);

  return {
    totalActiveTrips: num('totalActiveTrips', 'activeTrips') ?? activeFromTrips,
    upcomingTrips: num('upcomingTrips') ?? upcomingFromTrips,
    completedTrips: num('completedTrips', 'archivedTrips') ?? completedFromTrips,
    totalRegisteredTourists: num('totalRegisteredTourists', 'totalRostered', 'totalRegistered') ?? rosteredFromTrips,
    currentlySharing,
    stoppedSharing,
    offlineTourists: num('offlineTourists') ?? computedOffline,
    activeEmergencyRequests: num('activeEmergencyRequests', 'activeAlertsCount') ?? alertsList.length
  };
}

export default function AdminDashboardPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [adminUser, setAdminUser] = useState<{ email: string; name: string; role: string } | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [mode, setMode] = useState<'supabase' | 'local'>('local');
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [trips, setTrips] = useState<DashboardTrip[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<EmergencyAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  // Create Trip Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [tripName, setTripName] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(() => localDateString(new Date()));
  const [endDate, setEndDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 4);
    return localDateString(date);
  });
  const [maxTourists, setMaxTourists] = useState(MAX_PASSENGERS_PER_TRIP);
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/admin/trips');
      if (res.status === 401) {
        setAdminUser(null);
        return;
      }
      const data = await res.json();
<<<<<<< HEAD
      const loadedTrips: DashboardTrip[] = data.trips || [];
      const loadedAlerts: EmergencyAlert[] = data.activeAlerts || [];
      setMode(data.mode || 'local');
      setTrips(loadedTrips);
      setActiveAlerts(loadedAlerts);
      setMetrics(normalizeDashboardMetrics(data.metrics, loadedTrips, loadedAlerts));
      setLastSyncedAt(new Date());
=======
      const loadedTrips: Trip[] = data.trips || [];
      const loadedAlerts: EmergencyAlert[] = data.activeAlerts || [];
      const raw = data.metrics || {};
      const normalizedMetrics: DashboardMetrics = {
        totalActiveTrips: raw.totalActiveTrips ?? raw.activeTrips ?? loadedTrips.filter((t) => t.status === 'active').length,
        upcomingTrips: raw.upcomingTrips ?? loadedTrips.filter((t) => t.status === 'upcoming').length,
        completedTrips: raw.completedTrips ?? raw.archivedTrips ?? loadedTrips.filter((t) => t.status === 'completed' || t.status === 'archived').length,
        totalRegisteredTourists: raw.totalRegisteredTourists ?? raw.totalRegistered ?? 0,
        currentlySharing: raw.currentlySharing ?? 0,
        stoppedSharing: raw.stoppedSharing ?? 0,
        offlineTourists: raw.offlineTourists ?? Math.max(0, (raw.totalRegisteredTourists ?? raw.totalRegistered ?? 0) - (raw.currentlySharing ?? 0) - (raw.stoppedSharing ?? 0)),
        activeEmergencyRequests: raw.activeEmergencyRequests ?? raw.activeAlertsCount ?? loadedAlerts.length
      };
      setMode(data.mode || 'local');
      setMetrics(normalizedMetrics);
      setTrips(loadedTrips);
      setActiveAlerts(loadedAlerts);
>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedEmail = loadSavedAdminEmail();
    if (savedEmail) setLoginEmail((prev) => prev || savedEmail);
    async function checkSession() {
      const res = await apiFetch('/api/admin/auth');
      if (res.ok) {
        const data = await res.json();
        setAdminUser(data.admin);
        await fetchDashboard();
      }
      setAuthChecked(true);
    }
    checkSession();
  }, [fetchDashboard]);

  // Poll dashboard every 15s when logged in
  useEffect(() => {
    if (!adminUser) return;
    const timer = setInterval(fetchDashboard, 15000);
    return () => clearInterval(timer);
  }, [adminUser, fetchDashboard]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await apiFetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Login failed');
        return;
      }
      saveAdminEmail(loginEmail);
      void storeBrowserPasswordCredential(loginEmail, loginPassword, data.admin?.name || loginEmail);
      setAdminUser(data.admin);
      await fetchDashboard();
    } catch {
      setLoginError('We could not reach the server. Check your connection and try again.');
    }
  };

  const handleLogout = async () => {
    await apiFetch('/api/admin/auth', { method: 'DELETE' });
    setAdminUser(null);
  };

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setCreating(true);
    try {
      const res = await apiFetch('/api/admin/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: tripName,
          destination,
          start_date: startDate,
          end_date: endDate,
          max_tourists: Math.min(MAX_PASSENGERS_PER_TRIP, Math.max(1, maxTourists))
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || 'Could not create trip');
        return;
      }
      setShowCreateModal(false);
      setTripName('');
      setDestination('');
      await fetchDashboard();
    } catch {
      setCreateError('We could not create the trip. Check your connection and try again.');
    } finally {
      setCreating(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-sm text-slate-500">
        Loading LTT BD Operations Portal...
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="flex-1 flex flex-col min-h-screen bg-slate-950">
        <MinimalNav tripName="LTT BD" touristLabel="Secure operations access" />
        <main className="ltt-admin-auth">
          <section className="ltt-admin-auth-copy">
            <span className="ltt-eyebrow ltt-eyebrow-light">
              <span className="ltt-eyebrow-dot" /> LTT BD OPERATIONS
            </span>
            <h1>
              Lead the journey.<br />
              <span style={{ color: '#91aaff' }}>See the whole picture.</span>
            </h1>
            <p>
              One command center to launch tours, import rosters, track live group radar, run 30-second roll calls, and respond instantly when any traveller needs support.
            </p>
            <div className="ltt-admin-auth-points">
              <div><CheckCircle2 size={17} /> Live multi-trip group visibility &amp; radar</div>
              <div><CheckCircle2 size={17} /> One-click Excel/CSV roster &amp; QR poster setup</div>
              <div><CheckCircle2 size={17} /> Instant SOS dispatch, announcements, and headcounts</div>
            </div>
          </section>
          <section className="ltt-admin-auth-panel">
            <div className="ltt-admin-auth-card">
              <div className="ltt-auth-card-icon"><Shield size={22} /></div>
              <h2>Welcome back</h2>
              <p>Sign in with your authorised LTT BD operations account.</p>

              {loginError && (
                <div role="alert" className="mt-5 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLogin} method="post" autoComplete="on">
                <div className="ltt-auth-field">
                  <label htmlFor="admin-email">Work email</label>
                  <input
                    id="admin-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    placeholder="name@company.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                  />
                </div>
                <div className="ltt-auth-field">
                  <label htmlFor="admin-password">Password</label>
                  <input
                    id="admin-password"
                    name="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                </div>
                <button type="submit" className="ltt-auth-submit">
                  <Lock size={15} /> Sign in securely <ArrowRight size={15} />
                </button>
              </form>
              <div className="ltt-auth-footnote">
                <strong className="text-slate-600">Protected operations area.</strong> Access is limited to authorised team members. For account access, contact your LTT BD system administrator.
              </div>
              <Link href="/" className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-blue-700">
                <ArrowRight className="rotate-180" size={14} /> Back to LTT BD
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  const staffDisplay = formatStaffDisplayName(adminUser.name, adminUser.email);
  const showSubEmail =
    Boolean(adminUser.email) &&
    adminUser.email.toLowerCase() !== staffDisplay.toLowerCase();

  return (
    <div className="ltt-admin-dashboard flex-1 flex flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <Link href="/" aria-label="LTT BD home" className="inline-flex items-center">
            <BrandIdentity compact tagline="" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-extrabold tracking-tight text-slate-900">
                Operations Dashboard
              </h1>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {mode === 'supabase' ? 'Live Cloud Sync' : 'Local Store'}
                {lastSyncedAt && (
                  <span className="text-emerald-600/80 font-medium">
                    · {lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </span>
            </div>
<<<<<<< HEAD
            <p className="text-xs text-slate-500 mt-0.5">
              Signed in as <strong className="text-slate-800">{staffDisplay}</strong>
              {showSubEmail ? ` · ${adminUser.email}` : ''}
=======
            <p className="text-xs text-slate-500">
              Signed in as <strong>{formatStaffDisplayName(adminUser.name, adminUser.email, adminUser.role)}</strong>
>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchDashboard}
            className="text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-50 active:scale-95 px-3 py-2.5 rounded-xl border border-slate-200 bg-white flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="text-xs font-extrabold text-white bg-gradient-to-r from-brand-600 to-blue-700 hover:from-brand-700 hover:to-blue-800 active:scale-95 px-4 py-2.5 rounded-xl shadow-md shadow-brand-600/20 flex items-center gap-1.5 transition"
          >
            <PlusCircle className="w-4 h-4" />
            New Trip
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="text-xs font-bold text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 active:scale-95 px-3 py-2.5 rounded-xl border border-slate-200 bg-white flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <div className="max-w-7xl w-full mx-auto p-4 sm:p-8 space-y-8">
        {/* Emergency Banner if any active alerts exist */}
        {activeAlerts.length > 0 && (
          <div className="bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white rounded-2xl p-4 sm:p-5 shadow-lg shadow-rose-600/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-rose-400/30">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5 text-amber-200 animate-bounce" />
              <div>
                <h2 className="font-extrabold text-sm sm:text-base">
                  {activeAlerts.length} Active Emergency Assistance Alert(s)
                </h2>
                <p className="text-xs text-rose-100 mt-0.5">
                  Latest: <strong>{activeAlerts[0].passenger_name}</strong> requested help at{' '}
                  {new Date(activeAlerts[0].created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.
                </p>
              </div>
            </div>
            <Link
              href={`/admin/trip?id=${encodeURIComponent(activeAlerts[0].trip_id)}`}
              className="bg-white text-rose-700 hover:bg-rose-50 active:scale-95 font-extrabold text-xs px-4 py-2.5 rounded-xl shrink-0 self-start sm:self-center shadow transition"
            >
              Respond in Trip Console &rarr;
            </Link>
          </div>
        )}

        {/* 8 Required Dashboard Overview Metrics — Always Populated */}
        {metrics && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-brand-600" />
                Operational Overview
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <Link
                href={trips[0] ? `/admin/trip?id=${encodeURIComponent(trips[0].id)}` : '/admin'}
                className="bg-white hover:bg-brand-50/50 hover:border-brand-500 hover:-translate-y-0.5 p-4 rounded-2xl border border-slate-200 shadow-sm transition block"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>Active Trips</span>
                  <Calendar className="w-4 h-4 text-brand-600" />
                </div>
                <div className="text-2xl font-black tracking-tight text-slate-900">{metrics.totalActiveTrips}</div>
              </Link>

              <Link
                href={trips[0] ? `/admin/trip?id=${encodeURIComponent(trips[0].id)}` : '/admin'}
                className="bg-white hover:bg-brand-50/50 hover:border-brand-500 hover:-translate-y-0.5 p-4 rounded-2xl border border-slate-200 shadow-sm transition block"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>Rostered Tourists</span>
                  <Users className="w-4 h-4 text-brand-600" />
                </div>
                <div className="text-2xl font-black tracking-tight text-slate-900">{metrics.totalRegisteredTourists}</div>
              </Link>

              <Link
                href={trips[0] ? `/admin/trip?id=${encodeURIComponent(trips[0].id)}` : '/admin'}
                className="bg-white hover:bg-emerald-50/60 hover:border-emerald-500 hover:-translate-y-0.5 p-4 rounded-2xl border border-slate-200 shadow-sm transition block"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>Sharing Live GPS</span>
                  <Radio className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-black tracking-tight text-emerald-600">{metrics.currentlySharing}</div>
              </Link>

              <Link
                href={trips[0] ? `/admin/trip?id=${encodeURIComponent(trips[0].id)}` : '/admin'}
                className="bg-white hover:bg-amber-50/60 hover:border-amber-400 hover:-translate-y-0.5 p-4 rounded-2xl border border-slate-200 shadow-sm transition block"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>Paused Sharing</span>
                  <WifiOff className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl font-black tracking-tight text-amber-600">{metrics.stoppedSharing}</div>
              </Link>

              <Link
                href={trips[0] ? `/admin/trip?id=${encodeURIComponent(trips[0].id)}` : '/admin'}
                className="bg-white hover:bg-slate-50 hover:border-slate-400 hover:-translate-y-0.5 p-4 rounded-2xl border border-slate-200 shadow-sm transition block"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>Offline / Stale</span>
                  <Clock className="w-4 h-4 text-slate-500" />
                </div>
                <div className="text-2xl font-black tracking-tight text-slate-700">{metrics.offlineTourists}</div>
              </Link>

              <Link
                href={trips[0] ? `/admin/trip?id=${encodeURIComponent(trips[0].id)}` : '/admin'}
                className={`p-4 rounded-2xl border shadow-sm hover:-translate-y-0.5 transition block ${
                  metrics.activeEmergencyRequests > 0
                    ? 'bg-rose-50 border-rose-300 hover:border-rose-500'
                    : 'bg-white border-slate-200 hover:border-rose-300'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>Active Emergencies</span>
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                </div>
                <div className="text-2xl font-black tracking-tight text-rose-600">{metrics.activeEmergencyRequests}</div>
              </Link>

              <Link
                href={trips[0] ? `/admin/trip?id=${encodeURIComponent(trips[0].id)}` : '/admin'}
                className="bg-white hover:bg-blue-50/50 hover:border-blue-400 hover:-translate-y-0.5 p-4 rounded-2xl border border-slate-200 shadow-sm transition block"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>Upcoming Trips</span>
                  <Calendar className="w-4 h-4 text-blue-500" />
                </div>
                <div className="text-2xl font-black tracking-tight text-slate-900">{metrics.upcomingTrips}</div>
              </Link>

              <Link
                href={trips[0] ? `/admin/trip?id=${encodeURIComponent(trips[0].id)}` : '/admin'}
                className="bg-white hover:bg-slate-50 hover:border-slate-400 hover:-translate-y-0.5 p-4 rounded-2xl border border-slate-200 shadow-sm transition block"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>Completed / Archived</span>
                  <CheckCircle2 className="w-4 h-4 text-slate-500" />
                </div>
                <div className="text-2xl font-black tracking-tight text-slate-900">{metrics.completedTrips}</div>
              </Link>
            </div>
          </section>
        )}

        {/* Managed Trips Grid */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Managed Trips ({trips.length})
            </h2>
          </div>

          {trips.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <Sparkles className="w-8 h-8 text-brand-600 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-900">Ready to launch your first tour?</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Create a trip, upload your Excel passenger roster, and share one QR poster so your entire group travels in sync.
              </p>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold px-4 py-2.5 shadow-sm"
              >
                <PlusCircle className="w-4 h-4" /> Create New Trip
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {trips.map((trip) => {
                const rosterCount = typeof trip.rosterCount === 'number' ? trip.rosterCount : null;
                const joinedCount = typeof trip.joinedCount === 'number' ? trip.joinedCount : null;
                const alertCount = typeof trip.activeAlertCount === 'number' ? trip.activeAlertCount : 0;

                return (
                  <div
                    key={trip.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-brand-500 hover:shadow-md transition flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                              trip.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : trip.status === 'upcoming'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {trip.status === 'active' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                            {trip.status}
                          </span>
                          {alertCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                              <AlertTriangle className="w-3 h-3" /> {alertCount} SOS
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-slate-500 font-medium">
                          Capacity: <strong className="text-slate-800">{trip.max_tourists}</strong> pax
                        </span>
                      </div>

                      <h3 className="text-lg font-extrabold tracking-tight text-slate-900">{trip.name}</h3>
                      <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                        {trip.destination}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-1 font-semibold text-slate-700">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {formatFriendlyDateRange(trip.start_date, trip.end_date)}
                        </span>
                        {rosterCount !== null && (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50/70 border border-blue-100 px-2.5 py-1 font-semibold text-blue-800">
                            <Users className="w-3.5 h-3.5 text-blue-600" />
                            {rosterCount} rostered{joinedCount !== null ? ` · ${joinedCount} joined` : ''}
                          </span>
                        )}
                      </div>

                      {trip.ended_at && (
                        <p className="text-[11px] text-slate-500 mt-2">
                          Ended at: {new Date(trip.ended_at).toLocaleString()}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                      <Link
                        href={`/admin/trip?id=${encodeURIComponent(trip.id)}`}
                        className="flex-1 bg-gradient-to-r from-brand-600 to-blue-700 hover:from-brand-700 hover:to-blue-800 active:scale-[0.99] text-white text-xs font-extrabold py-2.5 px-4 rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
                      >
                        Open Trip Console
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      {(trip.status === 'completed' || trip.status === 'archived' || trip.status === 'cancelled') && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/trips/${trip.id}`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ action: 'revive_trip' })
                            });
                            fetchDashboard();
                          }}
                          className="bg-amber-500 hover:bg-amber-600 active:scale-95 text-white text-xs font-extrabold py-2.5 px-3.5 rounded-xl shrink-0 transition"
                        >
                          Revive Tour
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Create Trip Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h2 className="text-lg font-extrabold text-slate-900 mb-1">Create New Trip</h2>
            <p className="text-xs text-slate-500 mb-4">
              Set up your tour basics and passenger ceiling (up to {MAX_PASSENGERS_PER_TRIP} passengers per trip).
            </p>

            {createError && (
              <div className="mb-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateTrip} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Trip Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Malaysia Group Tour"
                  value={tripName}
                  onChange={(e) => setTripName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Destination</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Kuala Lumpur, Malaysia"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (endDate < e.target.value) setEndDate(e.target.value);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Maximum Passengers (1–{MAX_PASSENGERS_PER_TRIP})
                </label>
                <input
                  type="number"
                  min={1}
                  max={MAX_PASSENGERS_PER_TRIP}
                  required
                  value={maxTourists}
                  onChange={(e) => setMaxTourists(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="text-xs font-bold text-slate-600 hover:bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="text-xs font-extrabold text-white bg-brand-600 hover:bg-brand-700 active:scale-95 px-5 py-2.5 rounded-xl shadow-sm transition"
                >
                  {creating ? 'Creating...' : 'Create Trip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
