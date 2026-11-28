import { handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import {
  appendAuditLog,
  getServiceClient,
  hashSensitiveIdentifier,
  maskPassportNumber,
  MAX_PASSENGERS_PER_TRIP,
  normalizePassengerName,
  normalizePassportNumber,
  normalizePhoneNumber,
  requireAdminSession,
  sanitizeCellText
} from '../_shared/core.ts';

function parseCsvRow(line: string): string[] {
  const cols: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

function parseCsvLines(csvText: string): Array<Record<string, string>> {
  const lines = csvText.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = parseCsvRow(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const rows: Array<Record<string, string>> = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvRow(lines[i]);
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = cols[idx] || '';
    });
    rows.push(rec);
  }
  return rows;
}

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  const admin = await requireAdminSession(req);
  if (!admin) return jsonResponse({ error: 'Unauthorized administrator session.' }, 401);

  const url = new URL(req.url);
  const tripId = url.searchParams.get('tripId') || '';
  if (!tripId) return jsonResponse({ error: 'Missing tripId query parameter.' }, 400);

  const sb = getServiceClient();

  try {
    const { data: trip } = await sb.from('trips').select('id, max_tourists').eq('id', tripId).maybeSingle();
    if (!trip) return jsonResponse({ error: 'Trip not found.' }, 404);

    let rawRows: Array<Record<string, string>> = [];
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');
      if (!(file instanceof File)) {
        return jsonResponse({ error: 'Please upload a .csv roster file.' }, 400);
      }
      if (file.size > 5 * 1024 * 1024) {
        return jsonResponse({ error: 'Roster file must be smaller than 5 MB.' }, 400);
      }
      rawRows = parseCsvLines(await file.text());
    } else {
      const body = await req.json();
      rawRows = Array.isArray(body.rows) ? body.rows : parseCsvLines(String(body.csv || ''));
    }

    if (rawRows.length === 0) {
      return jsonResponse({ error: 'No passenger rows found. Export your Excel sheet as CSV and upload again.' }, 400);
    }

    const cap = Math.min(MAX_PASSENGERS_PER_TRIP, Number(trip.max_tourists || MAX_PASSENGERS_PER_TRIP));
    if (rawRows.length > cap) {
      return jsonResponse({ error: `Free-tier trip capacity is limited to ${cap} passengers per trip.` }, 400);
    }

    const records = [];
    for (let i = 0; i < rawRows.length; i++) {
      const r = rawRows[i];
      const fullName = sanitizeCellText(r.fullname || r.passengername || r.name || r.touristname || '');
      const passport = sanitizeCellText(r.passportnumber || r.passportno || r.passport || r.ppno || '');
      const phone = r.contactnumber || r.contact || r.phonenumber || r.phone || r.mobile || r.whatsapp || '';
      const subgroup = sanitizeCellText(r.subgroup || r.subgroupname || r.bus || r.coach || r.group || 'Main Group');

      const normName = normalizePassengerName(fullName);
      const normPassport = normalizePassportNumber(passport);
      const normPhone = normalizePhoneNumber(phone);
      if (!normName || (!normPassport && !normPhone)) continue;

      records.push({
        trip_id: tripId,
        serial_no: i + 1,
        full_name_display: fullName,
        normalized_name: normName,
        passport_hash: normPassport ? await hashSensitiveIdentifier(tripId, normPassport) : '',
        passport_masked: maskPassportNumber(normPassport),
        contact_hash: normPhone ? await hashSensitiveIdentifier(tripId, normPhone) : '',
        contact_number_admin: normPhone || phone,
        subgroup_name: subgroup || 'Main Group',
        is_claimed: false
      });
    }

    await sb.from('passenger_roster').delete().eq('trip_id', tripId);
    if (records.length > 0) {
      const { error } = await sb.from('passenger_roster').insert(records);
      if (error) return jsonResponse({ error: error.message }, 500);
    }

    await appendAuditLog({ tripId, actorLabel: admin.email, action: 'ROSTER_IMPORTED', details: { count: records.length } });
    return jsonResponse({ ok: true, importedCount: records.length, totalRows: rawRows.length, validationErrors: [] });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Roster upload failed.' }, 500);
  }
});
