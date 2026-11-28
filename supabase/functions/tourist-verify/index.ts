import { handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import {
  appendAuditLog,
  getServiceClient,
  hashSensitiveIdentifier,
  hashSessionToken,
  normalizePassengerName,
  normalizePassportNumber,
  normalizePhoneNumber,
  requireTouristSession,
  signToken
} from '../_shared/core.ts';

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const sb = getServiceClient();

  try {
    if (req.method === 'DELETE') {
      return jsonResponse({ cleared: true });
    }

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const token = (url.searchParams.get('token') || '').trim();
      const existingSession = await requireTouristSession(req);
      let activeSession = null;

      if (existingSession) {
        const { data: m } = await sb
          .from('trip_members')
          .select('id, trip_id, session_revoked')
          .eq('id', existingSession.memberId)
          .eq('trip_id', existingSession.tripId)
          .maybeSingle();
        if (m && !m.session_revoked) {
          activeSession = { tripId: m.trip_id, memberId: m.id };
        }
      }

      if (token) {
        const { data: inv } = await sb
          .from('trip_invitations')
          .select('*')
          .or(`token.eq.${token},invitation_code.eq.${token.toUpperCase()}`)
          .maybeSingle();

        if (!inv || inv.is_revoked || new Date(inv.expires_at).getTime() < Date.now()) {
          return jsonResponse({ error: 'Invitation link is invalid, revoked, or expired.', activeSession }, 404);
        }

        const { data: trip } = await sb
          .from('trips')
          .select('id, name, destination, start_date, end_date, status, require_passport')
          .eq('id', inv.trip_id)
          .maybeSingle();

        if (!trip || ['completed', 'cancelled', 'archived'].includes(trip.status)) {
          return jsonResponse({ error: 'This trip is no longer active.', activeSession }, 404);
        }

        return jsonResponse({ valid: true, trip, activeSession });
      }

      // Auto-select the running active tour for Join a Trip
      const { data: activeTrip } = await sb
        .from('trips')
        .select('id, name, destination, start_date, end_date, status')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      return jsonResponse({ valid: true, smartJoin: true, activeTrip: activeTrip || null, activeSession });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const token = String(body.token || '').trim();
      const selectedTripId = String(body.selectedTripId || '').trim();
      const fullName = String(body.fullName || '').trim();
      const identifier = String(body.identifier || body.contactNumber || body.passportNumber || '').trim();
      const consentGranted = body.consentGranted === true;
      const rememberMe = body.rememberMe === true;

      const normName = normalizePassengerName(fullName);
      const normPassport = normalizePassportNumber(identifier);
      const normPhone = normalizePhoneNumber(identifier);

      if (!normName || (!normPassport && !normPhone)) {
        return jsonResponse({ error: 'Please enter your name and either your passport or mobile number.' }, 400);
      }

      let targetTripId = selectedTripId;
      if (!targetTripId && token) {
        const { data: inv } = await sb
          .from('trip_invitations')
          .select('*')
          .or(`token.eq.${token},invitation_code.eq.${token.toUpperCase()}`)
          .maybeSingle();
        if (!inv || inv.is_revoked || new Date(inv.expires_at).getTime() < Date.now()) {
          return jsonResponse({ error: 'This invitation link is invalid, revoked, or expired.' }, 403);
        }
        targetTripId = inv.trip_id;
      }

      const { data: activeTrips } = await sb
        .from('trips')
        .select('id, name, destination, start_date, end_date, status')
        .in('status', ['active', 'upcoming']);

      const tripIds = (activeTrips || []).map((t) => t.id);
      if (tripIds.length === 0) {
        return jsonResponse({ error: 'No active trips are currently open for joining.' }, 404);
      }

      const { data: allRosters } = await sb.from('passenger_roster').select('*').in('trip_id', tripIds);

      const matches = [];
      for (const r of allRosters || []) {
        const nameMatch = r.normalized_name.includes(normName) || normName.includes(r.normalized_name);
        if (!nameMatch) continue;
        const pHash = normPassport ? await hashSensitiveIdentifier(r.trip_id, normPassport) : '';
        const cHash = normPhone ? await hashSensitiveIdentifier(r.trip_id, normPhone) : '';
        if ((pHash && r.passport_hash === pHash) || (cHash && r.contact_hash === cHash)) {
          matches.push(r);
        }
      }

      if (matches.length === 0) {
        return jsonResponse({
          error: 'No matching passenger record found. Please check your spelling, passport number, or registered mobile number.'
        }, 403);
      }

      const inTarget = targetTripId ? matches.filter((m) => m.trip_id === targetTripId) : matches;
      const autoSwitched = Boolean(targetTripId && inTarget.length === 0 && matches.length > 0);
      const scopedMatches = inTarget.length > 0 ? inTarget : matches;

      if (scopedMatches.length > 1) {
        return jsonResponse({
          ambiguous: true,
          candidates: scopedMatches.map((m) => ({
            tripId: m.trip_id,
            tripName: (activeTrips || []).find((t) => t.id === m.trip_id)?.name || 'Tour',
            subgroup: m.subgroup_name,
            maskedName: m.full_name_display
          })),
          error: 'Multiple passenger records matched. Please enter your full name and exact phone or passport number.'
        }, 300);
      }

      const matchedRoster = scopedMatches[0];
      const matchedTrip = (activeTrips || []).find((t) => t.id === matchedRoster.trip_id)!;
      const now = new Date().toISOString();
      const rawSessionId = crypto.randomUUID();
      const sessionHash = await hashSessionToken(rawSessionId);

      let memberRecord;
      if (matchedRoster.is_claimed && matchedRoster.claimed_member_id) {
        const { data: existing } = await sb
          .from('trip_members')
          .select('*')
          .eq('id', matchedRoster.claimed_member_id)
          .maybeSingle();
        if (existing) {
          await sb.from('trip_members').update({
            session_token_hash: sessionHash,
            session_revoked: false,
            last_seen_at: now
          }).eq('id', existing.id);
          memberRecord = existing;
        }
      }

      if (!memberRecord) {
        const touristCode = `LTT-${String(matchedRoster.serial_no).padStart(3, '0')}`;
        const { data: created, error: createErr } = await sb.from('trip_members').insert({
          trip_id: matchedRoster.trip_id,
          roster_id: matchedRoster.id,
          tourist_code: touristCode,
          full_name: matchedRoster.full_name_display,
          display_name: matchedRoster.full_name_display,
          subgroup_name: matchedRoster.subgroup_name || 'Main Group',
          contact_info: matchedRoster.contact_number_admin,
          passport_masked: matchedRoster.passport_masked,
          sharing_enabled: consentGranted,
          session_token_hash: sessionHash,
          session_revoked: false,
          joined_at: now,
          last_seen_at: now
        }).select('*').single();

        if (createErr || !created) return jsonResponse({ error: createErr?.message || 'Registration failed.' }, 500);

        await sb.from('passenger_roster').update({
          is_claimed: true,
          claimed_member_id: created.id,
          claimed_at: now
        }).eq('id', matchedRoster.id);
        memberRecord = created;
      }

      await appendAuditLog({
        tripId: matchedTrip.id,
        actorLabel: `${memberRecord.display_name} (${memberRecord.tourist_code})`,
        action: 'PASSENGER_LOGIN',
        details: { auto_switched: autoSwitched }
      });

      const sessionToken = await signToken({
        sessionId: rawSessionId,
        tripId: matchedTrip.id,
        memberId: memberRecord.id,
        touristCode: memberRecord.tourist_code,
        displayName: memberRecord.display_name,
        issuedAt: Date.now()
      });

      const remembered = rememberMe
        ? {
            displayName: memberRecord.display_name,
            maskedIdentifier: normPhone ? `${normPhone.slice(0, 6)}****${normPhone.slice(-2)}` : matchedRoster.passport_masked,
            tripId: matchedTrip.id,
            tripName: matchedTrip.name
          }
        : undefined;

      return jsonResponse({
        verified: true,
        tripId: matchedTrip.id,
        tripName: matchedTrip.name,
        autoSwitched,
        member: memberRecord,
        sessionToken,
        remembered
      });
    }

    return jsonResponse({ error: 'Method not allowed' }, 405);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Verification failed.' }, 500);
  }
});
