import { handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import {
  appendAuditLog,
  computeEffectiveStatus,
  getDistanceMeters,
  getServiceClient,
  isResolvedStatus,
  MAX_PASSENGERS_PER_TRIP,
  requireAdminSession
} from '../_shared/core.ts';

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const admin = await requireAdminSession(req);
  if (!admin) return jsonResponse({ error: 'Unauthorized administrator session.' }, 401);

  const url = new URL(req.url);
  const tripId = url.searchParams.get('tripId') || '';
  const sb = getServiceClient();

  try {
    if (req.method === 'GET') {
      if (!tripId) {
        const isSuper = admin.role === 'super_admin' || admin.role === 'main_admin';
        const [{ data: trips }, { data: roster }, { data: members }, { data: locs }, { data: alerts }, { data: assignments }] =
          await Promise.all([
            sb.from('trips').select('*').order('created_at', { ascending: false }),
            sb.from('passenger_roster').select('id, trip_id'),
            sb.from('trip_members').select('id, trip_id, sharing_enabled'),
            sb.from('latest_locations').select('member_id, trip_id, sharing_status, captured_at'),
            sb.from('assistance_requests').select('*').order('created_at', { ascending: false }),
            sb.from('organizer_assignments').select('trip_id, admin_email, role')
          ]);

        let visibleTrips = trips || [];
        if (!isSuper) {
          const assignedIds = new Set(
            (assignments || [])
              .filter((a) => a.admin_email?.toLowerCase() === admin.email.toLowerCase())
              .map((a) => a.trip_id)
          );
          if (assignedIds.size > 0) {
            visibleTrips = visibleTrips.filter((t) => assignedIds.has(t.id));
          }
        }

        const tripMap = new Map(visibleTrips.map((t) => [t.id, t]));
        const locMap = new Map((locs || []).map((l) => [l.member_id, l]));
        let currentlySharing = 0;
        let stoppedSharing = 0;
        let offlineTourists = 0;

        for (const m of members || []) {
          const trip = tripMap.get(m.trip_id);
          if (!trip) continue;
          const loc = locMap.get(m.id);
          const eff = computeEffectiveStatus(
            Boolean(m.sharing_enabled),
            loc ? { sharing_status: loc.sharing_status, updated_at: loc.captured_at } : undefined,
            trip.stale_threshold_seconds || 240
          );
          if (eff === 'sharing') currentlySharing++;
          else if (eff === 'disabled') stoppedSharing++;
          else offlineTourists++;
        }

        const activeAlerts = (alerts || []).filter((a) => !isResolvedStatus(a.status) && tripMap.has(a.trip_id));
        const activeTripsCount = visibleTrips.filter((t) => t.status === 'active').length;
        const upcomingTripsCount = visibleTrips.filter((t) => t.status === 'upcoming').length;
<<<<<<< HEAD
        const completedTripsCount = visibleTrips.filter((t) => t.status === 'archived' || t.status === 'completed').length;
        const totalRosteredCount = (roster || []).filter((r) => tripMap.has(r.trip_id)).length;
        const totalRegisteredCount = (members || []).filter((m) => tripMap.has(m.trip_id)).length;
=======
        const completedTripsCount = visibleTrips.filter((t) => t.status === 'completed' || t.status === 'archived').length;
        const registeredCount = (members || []).filter((m) => tripMap.has(m.trip_id)).length;
>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229

        return jsonResponse({
          mode: 'supabase',
          role: admin.role,
          metrics: {
<<<<<<< HEAD
            totalTrips: visibleTrips.length,
            activeTrips: activeTripsCount,
            totalActiveTrips: activeTripsCount,
            upcomingTrips: upcomingTripsCount,
            archivedTrips: completedTripsCount,
            completedTrips: completedTripsCount,
            totalRostered: totalRosteredCount,
            totalRegistered: totalRegisteredCount,
            totalRegisteredTourists: totalRosteredCount,
            currentlySharing,
            stoppedSharing,
            offlineTourists,
            activeAlertsCount: activeAlerts.length,
            activeEmergencyRequests: activeAlerts.length
=======
            totalActiveTrips: activeTripsCount,
            upcomingTrips: upcomingTripsCount,
            completedTrips: completedTripsCount,
            totalRegisteredTourists: registeredCount,
            currentlySharing,
            stoppedSharing,
            offlineTourists,
            activeEmergencyRequests: activeAlerts.length,
            totalTrips: visibleTrips.length,
            activeTrips: activeTripsCount,
            archivedTrips: completedTripsCount,
            totalRostered: (roster || []).filter((r) => tripMap.has(r.trip_id)).length,
            totalRegistered: registeredCount,
            activeAlertsCount: activeAlerts.length
>>>>>>> 17918368c6dce3096c03ba2a947c6e0043680229
          },
          trips: visibleTrips.map((t) => ({
            ...t,
            rosterCount: (roster || []).filter((r) => r.trip_id === t.id).length,
            joinedCount: (members || []).filter((m) => m.trip_id === t.id).length,
            activeAlertCount: activeAlerts.filter((a) => a.trip_id === t.id).length
          })),
          activeAlerts: activeAlerts.map((a) => ({
            ...a,
            display_name: a.passenger_name,
            message: a.description || ''
          }))
        });
      }

      const { data: trip } = await sb.from('trips').select('*').eq('id', tripId).maybeSingle();
      if (!trip) return jsonResponse({ error: 'Trip not found.' }, 404);

      const [
        { data: admins },
        { data: invites },
        { data: roster },
        { data: members },
        { data: locs },
        { data: alerts },
        { data: meetingPoints },
        { data: headcounts },
        { data: hcResponses },
        { data: announcements },
        { data: annReceipts },
        { data: groupMessages },
        { data: auditLogs }
      ] = await Promise.all([
        sb.from('organizer_assignments').select('*').eq('trip_id', tripId).order('added_at', { ascending: true }),
        sb.from('trip_invitations').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }),
        sb.from('passenger_roster').select('*').eq('trip_id', tripId).order('serial_no', { ascending: true }),
        sb.from('trip_members').select('*').eq('trip_id', tripId),
        sb.from('latest_locations').select('*').eq('trip_id', tripId),
        sb.from('assistance_requests').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }),
        sb.from('meeting_points').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }),
        sb.from('headcount_sessions').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }),
        sb.from('headcount_responses').select('*'),
        sb.from('announcements').select('*').or(`trip_id.eq.${tripId},trip_id.is.null`).order('created_at', { ascending: false }),
        sb.from('announcement_receipts').select('*'),
        sb.from('group_messages').select('*').eq('trip_id', tripId).is('deleted_at', null).order('created_at', { ascending: true }).limit(200),
        sb.from('audit_logs').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }).limit(80)
      ]);

      const alertIds = (alerts || []).map((a) => a.id);
      const { data: sosMessages } = alertIds.length
        ? await sb.from('assistance_messages').select('*').in('request_id', alertIds).order('created_at', { ascending: true })
        : { data: [] };

      const memberMap = new Map((members || []).map((m) => [m.id, m]));
      const locMap = new Map((locs || []).map((l) => [l.member_id, l]));
      const activeAlerts = (alerts || []).filter((a) => !isResolvedStatus(a.status));
      const activeMp = (meetingPoints || []).find((mp) => mp.is_active) || (meetingPoints || [])[0];
      const sepThreshold = trip.separation_threshold_meters || 500;

      const passengers = (roster || []).map((r) => {
        const member = (members || []).find((m) => m.id === r.claimed_member_id || m.roster_id === r.id);
        const loc = member ? locMap.get(member.id) : undefined;
        const effectiveStatus = member
          ? computeEffectiveStatus(
              Boolean(member.sharing_enabled),
              loc ? { sharing_status: loc.sharing_status, updated_at: loc.captured_at } : undefined,
              trip.stale_threshold_seconds || 240
            )
          : 'not_joined';
        const openAlert = member ? activeAlerts.find((a) => a.member_id === member.id) : undefined;
        const dist =
          activeMp && loc && typeof loc.latitude === 'number' && typeof loc.longitude === 'number'
            ? getDistanceMeters(loc.latitude, loc.longitude, activeMp.latitude, activeMp.longitude)
            : null;
        return {
          roster_id: r.id,
          member_id: member?.id || null,
          serial_no: r.serial_no,
          tourist_code: member?.tourist_code || `LTT-${String(r.serial_no).padStart(3, '0')}`,
          full_name_display: r.full_name_display,
          display_name: member?.display_name || r.full_name_display,
          subgroup_name: member?.subgroup_name || r.subgroup_name || 'Main Group',
          passport_masked: r.passport_masked,
          contact_number_admin: r.contact_number_admin,
          is_claimed: Boolean(r.is_claimed),
          joined_at: member?.joined_at || null,
          sharing_enabled: Boolean(member?.sharing_enabled),
          effective_status: effectiveStatus,
          latitude: loc?.latitude ?? null,
          longitude: loc?.longitude ?? null,
          accuracy: loc?.accuracy ?? null,
          last_seen_at: loc?.captured_at || member?.last_seen_at || null,
          has_active_alert: Boolean(openAlert),
          active_alert_id: openAlert?.id || null,
          outside_safe_zone: dist !== null && dist > (activeMp?.radius_meters || sepThreshold),
          distance_from_meeting_meters: dist
        };
      });

      const hydratedHeadcounts = (headcounts || []).map((hc) => ({
        ...hc,
        responses: (hcResponses || [])
          .filter((resp) => resp.session_id === hc.id)
          .map((resp) => {
            const m = memberMap.get(resp.member_id);
            return {
              member_id: resp.member_id,
              tourist_code: m?.tourist_code || 'LTT',
              display_name: m?.display_name || 'Passenger',
              subgroup_name: m?.subgroup_name || 'Main Group',
              status: resp.status,
              latitude: resp.latitude,
              longitude: resp.longitude,
              responded_at: resp.responded_at
            };
          })
      }));

      const hydratedAnnouncements = (announcements || []).map((a) => ({
        ...a,
        read_by_member_ids: (annReceipts || []).filter((r) => r.announcement_id === a.id).map((r) => r.member_id)
      }));

      const hydratedAlerts = (alerts || []).map((a) => ({
        ...a,
        display_name: a.passenger_name,
        message: a.description || '',
        messages: (sosMessages || [])
          .filter((m) => m.request_id === a.id)
          .map((m) => ({
            id: m.id,
            sender_role: m.sender_role === 'tourist' ? 'tourist' : 'admin',
            sender_name: m.sender_name,
            message: m.message,
            created_at: m.created_at
          }))
      }));

      const disabledCount = passengers.filter((p) => p.effective_status === 'disabled').length;
      const outsideSafeZoneCount = passengers.filter((p) => p.outside_safe_zone).length;
      const stats = {
        rosterTotal: (roster || []).length,
        rosterCount: (roster || []).length,
        registeredCount: (members || []).length,
        sharingCount: passengers.filter((p) => p.effective_status === 'sharing').length,
        disabledCount,
        pausedCount: disabledCount,
        offlineCount: passengers.filter((p) => p.effective_status === 'offline').length,
        unjoinedCount: passengers.filter((p) => p.effective_status === 'not_joined').length,
        separatedCount: outsideSafeZoneCount,
        outsideSafeZoneCount,
        activeAlertsCount: activeAlerts.length
      };

      return jsonResponse({
        trip,
        admins: admins || [],
        invites: invites || [],
        passengers,
        alerts: hydratedAlerts,
        meetingPoints: (meetingPoints || []).map((mp) => ({ ...mp, description: mp.notes || '', scheduled_time: mp.scheduled_at || null })),
        headcounts: hydratedHeadcounts,
        announcements: hydratedAnnouncements,
        groupMessages: groupMessages || [],
        auditLogs: auditLogs || [],
        logs: auditLogs || [],
        stats
      });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const now = new Date().toISOString();

      if (!tripId) {
        const cap = Math.max(1, Math.min(MAX_PASSENGERS_PER_TRIP, Number(body.max_tourists || MAX_PASSENGERS_PER_TRIP)));
        const essentials = {
          hotel_name: '',
          hotel_address: '',
          hotel_phone: '',
          airport_name: '',
          airport_terminal: '',
          organizer_hotline: String(body.organizer_contact || ''),
          local_emergency_police: '',
          local_emergency_medical: '',
          embassy_name: '',
          embassy_phone: '',
          flights: [],
          checklist: [
            { id: crypto.randomUUID(), label: 'Passport & printed visa copy', category: 'Documents', required: true },
            { id: crypto.randomUUID(), label: 'Return flight ticket & hotel voucher', category: 'Documents', required: true }
          ],
          itinerary: []
        };
        const { data: trip, error } = await sb
          .from('trips')
          .insert({
            name: String(body.name || '').trim(),
            destination: String(body.destination || '').trim(),
            start_date: String(body.start_date || now.slice(0, 10)),
            end_date: String(body.end_date || now.slice(0, 10)),
            max_tourists: cap,
            status: 'active',
            organizer_contact: String(body.organizer_contact || ''),
            stale_threshold_seconds: 240,
            update_interval_seconds: 45,
            retention_days: 7,
            separation_threshold_meters: 500,
            require_passport: Boolean(body.require_passport),
            essentials
          })
          .select('*')
          .single();

        if (error || !trip) return jsonResponse({ error: error?.message || 'Failed to create trip.' }, 500);

        const token = `${trip.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20) || 'ltt'}-${crypto.randomUUID().slice(0, 8)}`;
        const [{ data: invite }] = await Promise.all([
          sb.from('trip_invitations').insert({
            trip_id: trip.id,
            token,
            invitation_code: token.slice(-8).toUpperCase(),
            is_revoked: false,
            expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString()
          }).select('*').single(),
          sb.from('organizer_assignments').insert({
            trip_id: trip.id,
            admin_email: admin.email,
            admin_name: admin.name,
            role: 'super_admin'
          }),
          appendAuditLog({ tripId: trip.id, actorLabel: admin.email, action: 'TRIP_CREATED', details: { name: trip.name } })
        ]);
        return jsonResponse({ trip, invite }, 201);
      }

      const action = String(body.action || '');

      if (action === 'revive_trip') {
        await sb.from('trips').update({ status: 'active', ended_at: null, archived_at: null }).eq('id', tripId);
        await Promise.all([
          sb.from('trip_members').update({ sharing_enabled: false, session_revoked: true }).eq('trip_id', tripId),
          sb.from('trip_invitations').update({ is_revoked: true }).eq('trip_id', tripId)
        ]);
        const freshToken = `ltt-revived-${crypto.randomUUID().slice(0, 8)}`;
        await sb.from('trip_invitations').insert({
          trip_id: tripId,
          token: freshToken,
          invitation_code: freshToken.slice(-8).toUpperCase(),
          is_revoked: false,
          expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString()
        });
        await appendAuditLog({ tripId, actorLabel: admin.email, action: 'TRIP_REVIVED', details: { freshToken } });
        return jsonResponse({ ok: true });
      }

      if (action === 'archive_trip') {
        await sb.from('trips').update({ status: 'archived', archived_at: now }).eq('id', tripId);
        await appendAuditLog({ tripId, actorLabel: admin.email, action: 'TRIP_ARCHIVED' });
        return jsonResponse({ ok: true });
      }

      if (action === 'end_and_purge') {
        await sb.from('trips').update({ status: 'completed', ended_at: now }).eq('id', tripId);
        await Promise.all([
          sb.from('location_history').delete().eq('trip_id', tripId),
          sb.from('latest_locations').delete().eq('trip_id', tripId),
          sb.from('assistance_requests').delete().eq('trip_id', tripId),
          sb.from('remembered_devices').delete().eq('trip_id', tripId),
          sb.from('trip_members').delete().eq('trip_id', tripId),
          sb.from('passenger_roster').delete().eq('trip_id', tripId),
          sb.from('trip_invitations').update({ is_revoked: true }).eq('trip_id', tripId)
        ]);
        await appendAuditLog({ tripId, actorLabel: admin.email, action: 'TRIP_ENDED_AND_PII_PURGED' });
        return jsonResponse({ ok: true, purged: true });
      }

      if (action === 'create_meeting_point') {
        await sb.from('meeting_points').insert({
          trip_id: tripId,
          title: String(body.title || 'Meeting Point'),
          notes: String(body.description || ''),
          latitude: Number(body.latitude),
          longitude: Number(body.longitude),
          radius_meters: Number(body.radius_meters || 250),
          scheduled_at: body.scheduled_time || null,
          is_active: true
        });
        return jsonResponse({ ok: true });
      }

      if (action === 'toggle_meeting_point' || action === 'delete_meeting_point') {
        if (action === 'delete_meeting_point') {
          await sb.from('meeting_points').delete().eq('id', body.meetingPointId);
        } else {
          const { data: mp } = await sb.from('meeting_points').select('is_active').eq('id', body.meetingPointId).maybeSingle();
          await sb.from('meeting_points').update({ is_active: !mp?.is_active }).eq('id', body.meetingPointId);
        }
        return jsonResponse({ ok: true });
      }

      if (action === 'start_headcount') {
        await sb.from('headcount_sessions').insert({
          trip_id: tripId,
          title: String(body.title || 'Group Headcount'),
          subgroup_name: body.subgroup_name || 'All',
          status: 'open',
          created_by: admin.name
        });
        return jsonResponse({ ok: true });
      }

      if (action === 'close_headcount') {
        await sb.from('headcount_sessions').update({ status: 'closed', closed_at: now }).eq('id', body.sessionId);
        return jsonResponse({ ok: true });
      }

      if (action === 'create_announcement') {
        const destinations = Array.isArray(body.destinations) && body.destinations.length > 0
          ? body.destinations
          : ['essentials', 'notifications', 'chat'];
        const priority = ['normal', 'important', 'urgent'].includes(body.priority) ? body.priority : 'normal';
        const { data: ann } = await sb.from('announcements').insert({
          trip_id: tripId,
          title: String(body.title || 'Update'),
          body: String(body.body || ''),
          priority,
          subgroup_name: body.subgroup_name || body.subgroupName || 'All',
          destinations,
          created_by: admin.name
        }).select('*').single();

        if (destinations.includes('chat')) {
          await sb.from('group_messages').insert({
            trip_id: tripId,
            sender_id: 'admin-ops',
            sender_name: admin.name,
            sender_code: 'STAFF',
            sender_role: 'admin',
            message: `📢 ${body.title}: ${body.body}`,
            message_type: 'announcement',
            is_pinned: priority === 'urgent'
          });
        }
        await appendAuditLog({ tripId, actorLabel: admin.email, action: 'ANNOUNCEMENT_PUBLISHED', details: { title: body.title } });
        return jsonResponse({ ok: true, announcement: ann });
      }

      if (action === 'rotate_invite') {
        await sb.from('trip_invitations').update({ is_revoked: true }).eq('trip_id', tripId);
        const token = `ltt-${crypto.randomUUID().slice(0, 10)}`;
        await sb.from('trip_invitations').insert({
          trip_id: tripId,
          token,
          invitation_code: token.slice(-8).toUpperCase(),
          is_revoked: false,
          expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString()
        });
        return jsonResponse({ ok: true });
      }

      if (action === 'update_alert_status') {
        const { data: updatedAlert } = await sb.from('assistance_requests').update({
          status: body.status,
          assigned_responder: body.assignedResponder || undefined,
          internal_notes: body.internalNotes || undefined,
          resolution_notes: body.resolutionNotes || undefined,
          ...(body.status === 'Acknowledged' ? { acknowledged_at: now, acknowledged_by: admin.name } : {}),
          ...(['Resolved', 'Closed'].includes(body.status) ? { resolved_at: now, resolved_by: admin.name } : {})
        }).eq('id', body.alertId).select('*').maybeSingle();

        if (updatedAlert) {
          const isRes = ['Resolved', 'Closed', 'Cancelled'].includes(String(body.status));
          const icon = isRes ? '✅' : '🟡';
          const noteSuffix = body.resolutionNotes ? ` — ${String(body.resolutionNotes).trim()}` : '';
          await sb.from('group_messages').insert({
            trip_id: tripId,
            sender_id: `sos-status:${updatedAlert.id}`,
            sender_name: admin.name,
            sender_code: 'SOS',
            sender_role: 'system',
            message: `${icon} SOS ${String(body.status).toUpperCase()}: ${updatedAlert.passenger_name} (${updatedAlert.tourist_code}) handled by ${admin.name}${noteSuffix}`,
            message_type: 'announcement',
            is_pinned: false
          });
        }
        return jsonResponse({ ok: true });
      }

      if (action === 'reply_alert') {
        await sb.from('assistance_messages').insert({
          request_id: body.alertId,
          sender_name: admin.name,
          sender_role: 'organizer',
          message: String(body.message || '')
        });
        return jsonResponse({ ok: true });
      }

      if (action === 'send_group_chat') {
        const { data: msg } = await sb.from('group_messages').insert({
          trip_id: tripId,
          sender_id: 'admin-ops',
          sender_name: admin.name,
          sender_code: 'STAFF',
          sender_role: 'admin',
          message: String(body.message || '').trim().slice(0, 1000),
          reply_to_id: body.replyToId || null,
          reply_to_preview: body.replyToPreview || null
        }).select('*').single();
        return jsonResponse({ ok: true, message: msg, result: msg });
      }

      if (action === 'chat_react' && body.messageId && body.emoji) {
        const { data: msg } = await sb.from('group_messages').select('reactions').eq('id', body.messageId).maybeSingle();
        // deno-lint-ignore no-explicit-any
        const reactions: any[] = Array.isArray(msg?.reactions) ? msg.reactions : [];
        const existing = reactions.find((r) => r.emoji === body.emoji);
        if (existing) {
          if (existing.member_ids.includes('admin-ops')) existing.member_ids = existing.member_ids.filter((id: string) => id !== 'admin-ops');
          else existing.member_ids.push('admin-ops');
        } else {
          reactions.push({ emoji: body.emoji, member_ids: ['admin-ops'] });
        }
        const cleaned = reactions.filter((r) => r.member_ids.length > 0);
        await sb.from('group_messages').update({ reactions: cleaned }).eq('id', body.messageId);
        return jsonResponse({ ok: true, result: { reactions: cleaned } });
      }

      if (action === 'chat_pin' && body.messageId) {
        const { data: msg } = await sb.from('group_messages').select('is_pinned').eq('id', body.messageId).maybeSingle();
        await sb.from('group_messages').update({ is_pinned: !msg?.is_pinned }).eq('id', body.messageId);
        return jsonResponse({ ok: true, result: { is_pinned: !msg?.is_pinned } });
      }

      if (action === 'chat_edit' && body.messageId && body.message) {
        await sb.from('group_messages').update({ message: String(body.message).trim(), edited_at: now }).eq('id', body.messageId);
        return jsonResponse({ ok: true });
      }

      if (action === 'chat_delete' && body.messageId) {
        await sb.from('group_messages').update({ deleted_at: now }).eq('id', body.messageId);
        return jsonResponse({ ok: true });
      }

      if (action === 'update_essentials') {
        const { data: tr } = await sb.from('trips').select('essentials').eq('id', tripId).maybeSingle();
        await sb.from('trips').update({ essentials: { ...(tr?.essentials || {}), ...(body.essentials || {}) } }).eq('id', tripId);
        return jsonResponse({ ok: true });
      }

      if (action === 'remove_passenger') {
        await sb.from('trip_members').update({ session_revoked: true, sharing_enabled: false }).eq('id', body.memberId);
        await sb.from('latest_locations').update({ sharing_status: 'disabled' }).eq('member_id', body.memberId);
        return jsonResponse({ ok: true });
      }

      if (action === 'update_trip' || action === 'update_settings') {
        const { data: existingTrip } = await sb.from('trips').select('*').eq('id', tripId).maybeSingle();
        if (!existingTrip) return jsonResponse({ error: 'Trip not found.' }, 404);

        const patch: Record<string, unknown> = {};
        if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim();
        if (typeof body.destination === 'string' && body.destination.trim()) patch.destination = body.destination.trim();
        if (typeof body.start_date === 'string' && body.start_date.trim()) patch.start_date = body.start_date.trim();
        if (typeof body.end_date === 'string' && body.end_date.trim()) patch.end_date = body.end_date.trim();
        if (typeof body.max_tourists === 'number' || typeof body.maxTourists === 'number') {
          const rawMax = Number(body.max_tourists ?? body.maxTourists);
          if (Number.isFinite(rawMax)) patch.max_tourists = Math.max(1, Math.min(MAX_PASSENGERS_PER_TRIP, rawMax));
        }
        if (typeof body.status === 'string' && ['upcoming', 'active', 'completed', 'cancelled', 'archived'].includes(body.status)) {
          patch.status = body.status;
        }
        if (typeof body.organizerContact === 'string' || typeof body.organizer_contact === 'string') {
          patch.organizer_contact = String(body.organizerContact ?? body.organizer_contact ?? '').trim();
        }
        if (body.staleThresholdSeconds !== undefined || body.stale_threshold_seconds !== undefined) {
          const val = Number(body.staleThresholdSeconds ?? body.stale_threshold_seconds);
          if (Number.isFinite(val) && val >= 30) patch.stale_threshold_seconds = val;
        }
        if (body.updateIntervalSeconds !== undefined || body.update_interval_seconds !== undefined) {
          const val = Number(body.updateIntervalSeconds ?? body.update_interval_seconds);
          if (Number.isFinite(val) && val >= 5) patch.update_interval_seconds = val;
        }
        if (body.retentionDays !== undefined || body.retention_days !== undefined) {
          const val = Number(body.retentionDays ?? body.retention_days);
          if (Number.isFinite(val) && val >= 1) patch.retention_days = val;
        }
        if (body.separationThresholdMeters !== undefined || body.separation_threshold_meters !== undefined) {
          const val = Number(body.separationThresholdMeters ?? body.separation_threshold_meters);
          if (Number.isFinite(val) && val >= 50) patch.separation_threshold_meters = val;
        }
        if (typeof body.require_passport === 'boolean' || typeof body.requirePassport === 'boolean') {
          patch.require_passport = Boolean(body.require_passport ?? body.requirePassport);
        }

        const existingEss = (existingTrip.essentials && typeof existingTrip.essentials === 'object') ? existingTrip.essentials : {};
        const incomingEss = (body.essentials && typeof body.essentials === 'object') ? body.essentials : {};
        const mergedEss: Record<string, unknown> = { ...existingEss, ...incomingEss };
        if (typeof patch.organizer_contact === 'string' && patch.organizer_contact) {
          mergedEss.organizer_hotline = patch.organizer_contact;
        }
        if (typeof body.organizerName === 'string' || typeof body.organizer_name === 'string') {
          mergedEss.organizer_name = String(body.organizerName ?? body.organizer_name ?? '').trim();
        }
        patch.essentials = mergedEss;

        let { data: updatedTrip, error: updErr } = await sb.from('trips').update(patch).eq('id', tripId).select('*').single();
        if (updErr && /column/i.test(updErr.message || '')) {
          const safePatch = { ...patch };
          delete safePatch.require_passport;
          delete safePatch.separation_threshold_meters;
          const retry = await sb.from('trips').update(safePatch).eq('id', tripId).select('*').single();
          updatedTrip = retry.data;
          updErr = retry.error;
        }
        if (updErr) return jsonResponse({ error: updErr.message }, 500);
        await appendAuditLog({ tripId, actorLabel: admin.email, action: 'TRIP_UPDATED', details: { fields: Object.keys(patch) } });
        return jsonResponse({ ok: true, trip: updatedTrip });
      }

      if (action === 'add_admin') {
        const email = String(body.email || '').trim().toLowerCase();
        const name = String(body.name || email).trim();
        const allowedRoles = ['super_admin', 'trip_organizer', 'tour_manager', 'responder', 'main_admin', 'tour_leader', 'assistant_leader'];
        const role = allowedRoles.includes(String(body.role)) ? String(body.role) : 'tour_leader';
        if (!email) return jsonResponse({ error: 'Tour leader email is required.' }, 400);

        const { data: assigned, error: assignErr } = await sb
          .from('organizer_assignments')
          .upsert(
            { trip_id: tripId, admin_email: email, admin_name: name, role },
            { onConflict: 'trip_id,admin_email' }
          )
          .select('*')
          .single();
        if (assignErr) return jsonResponse({ error: assignErr.message }, 500);
        await appendAuditLog({ tripId, actorLabel: admin.email, action: 'TOUR_LEADER_ASSIGNED', details: { email, name, role } });
        return jsonResponse({ ok: true, admin: assigned });
      }

      if (action === 'remove_admin') {
        const adminId = String(body.adminId || '').trim();
        if (!adminId) return jsonResponse({ error: 'Missing adminId.' }, 400);
        await sb.from('organizer_assignments').delete().eq('id', adminId).eq('trip_id', tripId);
        await appendAuditLog({ tripId, actorLabel: admin.email, action: 'TOUR_LEADER_REMOVED', details: { adminId } });
        return jsonResponse({ ok: true });
      }

      return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
    }

    return jsonResponse({ error: 'Method not allowed' }, 405);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Server error' }, 500);
  }
});
