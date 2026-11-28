import { handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { appendAuditLog, getServiceClient, requireAdminSession, signToken } from '../_shared/core.ts';

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (req.method === 'GET') {
    const admin = await requireAdminSession(req);
    if (!admin) return jsonResponse({ authenticated: false }, 401);
    return jsonResponse({ authenticated: true, admin });
  }

  if (req.method === 'DELETE') {
    const admin = await requireAdminSession(req);
    if (admin) {
      await appendAuditLog({
        tripId: null,
        actorLabel: `${admin.name} (${admin.email})`,
        action: 'ADMIN_LOGOUT',
        details: { role: admin.role }
      });
    }
    return jsonResponse({ authenticated: false });
  }

  if (req.method === 'POST') {
    try {
      const body = await req.json();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!email || !password) {
        return jsonResponse({ error: 'Please enter both administrator email and password.' }, 400);
      }

      const sb = getServiceClient();
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        return jsonResponse({ error: 'Invalid administrator credentials.' }, 401);
      }

      let adminName = data.user.user_metadata?.full_name || email;
      let role = 'super_admin';

      const { data: profile } = await sb
        .from('profiles')
        .select('full_name, role')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profile) {
        adminName = profile.full_name || adminName;
        if (profile.role === 'tourist') {
          return jsonResponse({ error: 'This account does not have operations administrator access.' }, 403);
        }
        role = profile.role;
      } else {
        await sb.from('profiles').upsert({
          id: data.user.id,
          email,
          full_name: adminName,
          role: 'super_admin'
        });
      }

      const payload = {
        userId: data.user.id,
        email,
        name: adminName,
        role,
        issuedAt: Date.now()
      };
      const sessionToken = await signToken(payload);

      await appendAuditLog({
        tripId: null,
        actorLabel: `${adminName} (${email})`,
        action: 'ADMIN_LOGIN',
        details: { role }
      });

      return jsonResponse({ authenticated: true, admin: payload, sessionToken });
    } catch {
      return jsonResponse({ error: 'Authentication request failed.' }, 500);
    }
  }

  return jsonResponse({ error: 'Method not allowed' }, 405);
});
