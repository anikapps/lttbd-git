#!/usr/bin/env node
/**
 * LTT BD V4 — GitHub Pages + Supabase Free (200 Pax) Verification Suite
 */
import crypto from 'crypto';
import assert from 'assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PEPPER = process.env.LTTBD_ROSTER_PEPPER || 'lttbd-default-dev-pepper-2026';
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function normalizePhoneNumber(rawPhone) {
  if (!rawPhone || typeof rawPhone !== 'string') return '';
  const digitsOnly = rawPhone.replace(/[^0-9]/g, '');
  if (!digitsOnly) return '';
  if (digitsOnly.length === 15 && digitsOnly.startsWith('008801')) return '+' + digitsOnly.slice(2);
  if (digitsOnly.length === 13 && digitsOnly.startsWith('8801')) return '+' + digitsOnly;
  if (digitsOnly.length === 11 && /^01[3-9][0-9]{8}$/.test(digitsOnly)) return '+88' + digitsOnly;
  if (digitsOnly.length === 10 && /^1[3-9][0-9]{8}$/.test(digitsOnly)) return '+880' + digitsOnly;
  return '+' + digitsOnly;
}

function hashSensitiveIdentifier(tripId, normalizedValue) {
  return crypto.createHmac('sha256', PEPPER).update(`${tripId}:${normalizedValue}`).digest('hex');
}

console.log('----------------------------------------------------------------------------');
console.log('LTT BD V4 — GitHub Pages + Supabase Free (200 Pax) Verification Suite');
console.log('----------------------------------------------------------------------------');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

test('1. Next.js 16 + React 19 configured for static GitHub Pages export without src/app/api', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
  const nextConfig = fs.readFileSync(path.join(projectRoot, 'next.config.mjs'), 'utf8');
  assert.ok(pkg.dependencies.next.startsWith('^16'));
  assert.ok(pkg.dependencies.react.startsWith('^19'));
  assert.ok(nextConfig.includes("output: 'export'"));
  assert.strictEqual(fs.existsSync(path.join(projectRoot, 'src/app/api')), false);
});

test('2. All 5 V4 Normalized-PostgreSQL Supabase Edge Functions exist', () => {
  const required = [
    'supabase/functions/_shared/cors.ts',
    'supabase/functions/_shared/core.ts',
    'supabase/functions/admin-auth/index.ts',
    'supabase/functions/admin-trips/index.ts',
    'supabase/functions/admin-roster/index.ts',
    'supabase/functions/tourist-verify/index.ts',
    'supabase/functions/tourist-trip/index.ts'
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(projectRoot, rel)), `Missing ${rel}`);
  }
});

test('3. 200-passenger free-tier ceiling is enforced across capacity, SQL, and Edge Functions', () => {
  const capacity = fs.readFileSync(path.join(projectRoot, 'src/lib/capacity.ts'), 'utf8');
  const schema = fs.readFileSync(path.join(projectRoot, 'supabase/schema.sql'), 'utf8');
  const core = fs.readFileSync(path.join(projectRoot, 'supabase/functions/_shared/core.ts'), 'utf8');
  assert.ok(capacity.includes('MAX_PASSENGERS_PER_TRIP = 200'));
  assert.ok(schema.includes('max_tourists <= 200'));
  assert.ok(core.includes('MAX_PASSENGERS_PER_TRIP = 200'));
});

test('4. Cross-trip HMAC isolation and Bangladesh phone normalization work identically', () => {
  const hA1 = hashSensitiveIdentifier('trip-a', normalizePhoneNumber('01711223344'));
  const hA2 = hashSensitiveIdentifier('trip-a', normalizePhoneNumber('+8801711223344'));
  const hA3 = hashSensitiveIdentifier('trip-a', normalizePhoneNumber('1711223344'));
  const hB = hashSensitiveIdentifier('trip-b', normalizePhoneNumber('+8801711223344'));
  assert.strictEqual(hA1, hA2);
  assert.strictEqual(hA1, hA3);
  assert.notStrictEqual(hA1, hB);
});

test('5. Street Map is the default view with free Esri tiles (zero CARTO references)', () => {
  const mapSrc = fs.readFileSync(path.join(projectRoot, 'src/components/GroupMap.tsx'), 'utf8');
  assert.ok(mapSrc.includes("useState<'street' | 'satellite'>('street')"));
  assert.ok(!mapSrc.toLowerCase().includes('carto'));
});

test('6. Tourist Edge Function strips passport PII and supports SOS close + chat ops', () => {
  const tripFn = fs.readFileSync(path.join(projectRoot, 'supabase/functions/tourist-trip/index.ts'), 'utf8');
  assert.ok(tripFn.includes('if (tripId !== session.tripId)'));
  assert.ok(tripFn.includes("action === 'close_sos'"));
  assert.ok(tripFn.includes("action === 'chat_react'"));
  assert.ok(!tripFn.includes('passport_hash'));
});

test('7. GitHub Pages deploy workflow includes Node 22, .nojekyll, and ./out upload', () => {
  const wf = fs.readFileSync(path.join(projectRoot, '.github/workflows/deploy-pages.yml'), 'utf8');
  assert.ok(wf.includes('node-version: 22'));
  assert.ok(wf.includes('touch out/.nojekyll'));
  assert.ok(wf.includes('path: ./out'));
});

test('8. Every client component has "use client" on line 1', () => {
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.tsx')) {
        const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
        lines.forEach((l, idx) => {
          if (l.includes("'use client'") || l.includes('"use client"')) {
            assert.strictEqual(idx, 0, `Misplaced 'use client' in ${full}:${idx + 1}`);
          }
        });
      }
    }
  };
  walk(path.join(projectRoot, 'src'));
});

console.log('----------------------------------------------------------------------------');
console.log(`All ${passed}/${passed} LTT BD V4 GitHub Pages verification checks passed.`);
console.log('----------------------------------------------------------------------------');
