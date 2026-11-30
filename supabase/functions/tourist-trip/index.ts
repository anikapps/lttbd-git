import { handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import {
  appendAuditLog,
  computeEffectiveStatus,
  getServiceClient,
  requireTouristSession
} from '../_shared/core.ts';

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const session = await requireTouristSession(req);
  if (!session) return jsonResponse({ error: 'Unauthorized or expired trip session.' }, 401);

  const url = new URL(req.url);
  const tripId = url.searchParams.get('tripId') || session.tripId;
  if (tripId !== session.tripId) {
    return jsonResponse({ error: 'Cross-trip access denied.' }, 403);
  }

  const sb = getServiceClient();

  try {
    const [{ data: trip }, { data: me }] = await Promise.all([
      sb.from('trips').select('*').eq('id', tripId).maybeSingle(),
      sb.from('trip_members').select('*').eq('id', session.memberId).eq('trip_id', tripId).maybeSingle()
    ]);

    if (!trip || !me || me.session_revoked) {
      return jsonResponse({ error: 'Session revoked or trip unavailable.' }, 401);
    }

    if (req.method === 'GET') {
      const [
        { data: members },
        { data: locs },
        { data: mps },
        { data: anns },
        { data: receipts },
        { data: hcs },
        { data: hcResps },
        { data: chatMsgs },
        { data: myAlerts }
      ] = await Promise.all([
        sb.from('trip_members').select('id, tourist_code, display_name, subgroup_name, sharing_enabled, last_seen_at, session_revoked').eq('trip_id', tripId),
        sb.from('latest_locations').select('member_id, latitude, longitude, accuracy, sharing_status, captured_at').eq('trip_id', tripId),
        sb.from('meeting_points').select('*').eq('trip_id', tripId).eq('is_active', true),
        sb.from('announcements').select('*').or(`trip_id.eq.${tripId},trip_id.is.null`).eq('is_archived', false).order('created_at', { ascending: false }),
        sb.from('announcement_receipts').select('announcement_id, member_id').eq('member_id', me.id),
        sb.from('headcount_sessions').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }),
        sb.from('headcount_responses').select('*').eq('member_id', me.id),
        sb.from('group_messages').select('*').eq('trip_id', tripId).is('deleted_at', null).order('created_at', { ascending: true }).limit(120),
        sb.from('assistance_requests').select('*').eq('trip_id', tripId).eq('member_id', me.id).order('created_at', { ascending: false })
      ]);

      const alertIds = (myAlerts || []).map((a) => a.id);
      const { data: sosMsgs } = alertIds.length
        ? await sb.from('assistance_messages').select('*').in('request_id', alertIds).order('created_at', { ascending: true })
        : { data: [] };

      const locMap = new Map((locs || []).map((l) => [l.member_id, l]));
      const staleSec = trip.stale_threshold_seconds || 240;

      // Strip all passport & phone PII from fellow tourist records
      const peers = (members || [])
        .filter((m) => !m.session_revoked)
        .map((m) => {
          const loc = locMap.get(m.id);
          const eff = computeEffectiveStatus(
            Boolean(m.sharing_enabled),
            loc ? { sharing_status: loc.sharing_status, updated_at: loc.captured_at } : undefined,
            staleSec
          );
          return {
            member_id: m.id,
            tourist_code: m.tourist_code,
            display_name: m.display_name,
            subgroup_name: m.subgroup_name,
            sharing_enabled: Boolean(m.sharing_enabled),
            effective_status: eff,
            latitude: loc?.latitude ?? null,
            longitude: loc?.longitude ?? null,
            accuracy: loc?.accuracy ?? null,
            last_seen_at: loc?.captured_at || m.last_seen_at || null,
            is_me: m.id === me.id
          };
        });

      const readIds = new Set((receipts || []).map((r) => r.announcement_id));

      return jsonResponse({
        trip: {
          id: trip.id,
          name: trip.name,
          destination: trip.destination,
          start_date: trip.start_date,
          end_date: trip.end_date,
          status: trip.status || 'active',
          organizer_contact: trip.organizer_contact,
          update_interval_seconds: trip.update_interval_seconds || 45,
          stale_threshold_seconds: staleSec,
          essentials: trip.essentials || {}
        },
        me: {
          id: me.id,
          tourist_code: me.tourist_code,
          display_name: me.display_name,
          subgroup_name: me.subgroup_name,
          sharing_enabled: Boolean(me.sharing_enabled)
        },
        peers,
        meetingPoints: (mps || []).map((mp) => ({ ...mp, description: mp.notes || '', scheduled_time: mp.scheduled_at || null })),
        announcements: (anns || []).map((a) => ({ ...a, read_by_member_ids: readIds.has(a.id) ? [me.id] : [] })),
        headcounts: (hcs || []).map((hc) => ({ ...hc, responses: (hcResps || []).filter((r) => r.session_id === hc.id) })),
        groupMessages: chatMsgs || [],
        myAlerts: (myAlerts || []).map((a) => ({
          ...a,
          display_name: a.passenger_name,
          message: a.description || '',
          messages: (sosMsgs || []).filter((m) => m.request_id === a.id).map((m) => ({
            id: m.id,
            sender_role: m.sender_role === 'tourist' ? 'tourist' : 'admin',
            sender_name: m.sender_name,
            message: m.message,
            created_at: m.created_at
          }))
        }))
      });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const action = String(body.action || '');
      const now = new Date().toISOString();

      if (action === 'logout_tourist') {
        await sb.from('trip_members').update({ session_revoked: true, sharing_enabled: false }).eq('id', me.id);
        await sb.from('latest_locations').update({ sharing_status: 'disabled', received_at: now }).eq('member_id', me.id);
        await appendAuditLog({ tripId, actorLabel: `${me.display_name} (${me.tourist_code})`, action: 'PASSENGER_LOGOUT' });
        return jsonResponse({ loggedOut: true });
      }

      if (action === 'update_location' || action === 'toggle_sharing') {
        const nextSharing = typeof body.sharingEnabled === 'boolean' ? body.sharingEnabled : Boolean(me.sharing_enabled);
        await sb.from('trip_members').update({ sharing_enabled: nextSharing, last_seen_at: now }).eq('id', me.id);
        if (typeof body.latitude === 'number' && typeof body.longitude === 'number') {
          await sb.from('latest_locations').upsert({
            member_id: me.id,
            trip_id: tripId,
            latitude: body.latitude,
            longitude: body.longitude,
            accuracy: typeof body.accuracy === 'number' ? body.accuracy : 0,
            sharing_status: nextSharing ? 'sharing' : 'disabled',
            location_source: body.source || 'gps',
            permission_status: body.permissionStatus || 'granted',
            captured_at: now,
            received_at: now
          });
          if (nextSharing) {
            await sb.from('location_history').insert({
              trip_id: tripId,
              member_id: me.id,
              latitude: body.latitude,
              longitude: body.longitude,
              accuracy: typeof body.accuracy === 'number' ? body.accuracy : 0,
              captured_at: now
            });
          }
        }
        return jsonResponse({ ok: true, sharing_enabled: nextSharing });
      }

      if (action === 'emergency_help' || action === 'create_sos') {
        const { data: alert } = await sb.from('assistance_requests').insert({
          trip_id: tripId,
          member_id: me.id,
          tourist_code: me.tourist_code,
          passenger_name: me.display_name,
          subgroup_name: me.subgroup_name || 'Main Group',
          contact_details: me.contact_info || '',
          category: body.category || 'Lost / separated from group',
          priority: body.priority || 'High',
          description: String(body.note || body.message || 'I need assistance.'),
          latitude: typeof body.latitude === 'number' ? body.latitude : null,
          longitude: typeof body.longitude === 'number' ? body.longitude : null,
          accuracy: typeof body.accuracy === 'number' ? body.accuracy : null,
          status: 'New'
        }).select('*').single();
        if (alert) {
          const mapPart = (typeof alert.latitude === 'number' && typeof alert.longitude === 'number')
            ? ` | Map: https://www.google.com/maps?q=${alert.latitude.toFixed(6)},${alert.longitude.toFixed(6)}`
            : '';
          await sb.from('group_messages').insert({
            trip_id: tripId,
            sender_id: `sos-alert:${alert.id}`,
            sender_name: me.display_name,
            sender_code: me.tourist_code,
            sender_role: 'system',
            message: `🚨 SOS ALERT (${alert.category}): ${me.display_name} (${me.tourist_code}) — ${alert.description || 'Needs immediate help'}${mapPart}`,
            message_type: 'announcement',
            is_pinned: true,
            latitude: alert.latitude,
            longitude: alert.longitude
          });
        }
        await appendAuditLog({ tripId, actorLabel: `${me.display_name} (${me.tourist_code})`, action: 'SOS_REQUEST_CREATED' });
        return jsonResponse({ alert, acknowledged: true });
      }

      if (action === 'close_sos') {
        await sb.from('assistance_requests').update({ status: 'Closed', resolved_at: now, resolved_by: me.display_name }).eq('id', body.alertId).eq('member_id', me.id);
        await sb.from('group_messages').insert({
          trip_id: tripId,
          sender_id: `sos-closed:${body.alertId || me.id}`,
          sender_name: me.display_name,
          sender_code: me.tourist_code,
          sender_role: 'system',
          message: `✅ SOS RESOLVED: ${me.display_name} (${me.tourist_code}) marked themselves safe.`,
          message_type: 'announcement',
          is_pinned: false
        });
        await appendAuditLog({ tripId, actorLabel: `${me.display_name} (${me.tourist_code})`, action: 'SOS_CLOSED_BY_TOURIST' });
        return jsonResponse({ ok: true });
      }

      if (action === 'reply_sos') {
        await sb.from('assistance_messages').insert({
          request_id: body.alertId,
          sender_name: me.display_name,
          sender_role: 'tourist',
          message: String(body.message || '')
        });
        return jsonResponse({ ok: true });
      }

      if (action === 'headcount_checkin') {
        await sb.from('headcount_responses').upsert(
          {
            session_id: body.sessionId,
            member_id: me.id,
            status: body.status === 'needs_help' ? 'needs_help' : 'present',
            latitude: typeof body.latitude === 'number' ? body.latitude : null,
            longitude: typeof body.longitude === 'number' ? body.longitude : null,
            responded_at: now
          },
          { onConflict: 'session_id,member_id' }
        );
        return jsonResponse({ ok: true });
      }

      if (action === 'mark_announcement_read') {
        await sb.from('announcement_receipts').upsert(
          { announcement_id: body.announcementId, member_id: me.id, read_at: now },
          { onConflict: 'announcement_id,member_id' }
        );
        return jsonResponse({ ok: true });
      }

      if (action === 'send_group_chat') {
        const { data: msg } = await sb.from('group_messages').insert({
          trip_id: tripId,
          sender_id: me.id,
          sender_name: me.display_name,
          sender_code: me.tourist_code,
          sender_role: 'tourist',
          message: String(body.message || '').trim().slice(0, 1000),
          reply_to_id: body.replyToId || null,
          reply_to_preview: body.replyToPreview || null
        }).select('*').single();
        return jsonResponse({ ok: true, message: msg });
      }

      if (action === 'chat_react' && body.messageId && body.emoji) {
        const { data: msg } = await sb.from('group_messages').select('reactions').eq('id', body.messageId).maybeSingle();
        // deno-lint-ignore no-explicit-any
        const reactions: any[] = Array.isArray(msg?.reactions) ? msg.reactions : [];
        const existing = reactions.find((r) => r.emoji === body.emoji);
        if (existing) {
          if (existing.member_ids.includes(me.id)) existing.member_ids = existing.member_ids.filter((id: string) => id !== me.id);
          else existing.member_ids.push(me.id);
        } else {
          reactions.push({ emoji: body.emoji, member_ids: [me.id] });
        }
        const cleaned = reactions.filter((r) => r.member_ids.length > 0);
        await sb.from('group_messages').update({ reactions: cleaned }).eq('id', body.messageId);
        return jsonResponse({ ok: true, message: { reactions: cleaned } });
      }

      if (action === 'chat_edit' && body.messageId && body.message) {
        await sb.from('group_messages').update({ message: String(body.message).trim(), edited_at: now }).eq('id', body.messageId).eq('sender_id', me.id);
        return jsonResponse({ ok: true });
      }

      if (action === 'chat_delete' && body.messageId) {
        await sb.from('group_messages').update({ deleted_at: now }).eq('id', body.messageId).eq('sender_id', me.id);
        return jsonResponse({ ok: true });
      }

      return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
    }

    return jsonResponse({ error: 'Method not allowed' }, 405);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Request failed.' }, 500);
  }
});
