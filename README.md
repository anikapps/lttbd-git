# LTT BD V4 — GitHub Pages Free + Supabase Free (200 Pax)

![Cost](https://img.shields.io/badge/Hosting%20Cost-%240%2Fmonth-16a34a)
![Next.js](https://img.shields.io/badge/Next.js-16%20Static%20Export-black?logo=next.js)
![Supabase](https://img.shields.io/badge/Backend-Normalized%20Supabase%20%2B%205%20Edge%20Functions-3ecf8e?logo=supabase)

**Every Group. Every Journey. Every Tourist. Connected.**

This edition packages the complete **LTT BD V4** platform to run **100% free (\$0/month, no credit card)** on **GitHub Pages** (static Next.js 16 + React 19 PWA) + **Supabase Free** (Normalized PostgreSQL, Supabase Auth, Realtime Broadcast/Presence, and 5 Edge Functions).

---

## Step-by-Step Setup (\$0/month)

1. **Run SQL in Supabase:** Run `supabase/schema.sql`, then `supabase/migrations/20261124_v4_normalized_upgrade.sql` (and `20261125_production_hardening.sql` if present) in **Supabase → SQL Editor**.
2. **Create Admin User:** In **Supabase → Authentication → Users → Add user**, create your admin email + password with **Auto Confirm User** checked.
3. **Add 2 Edge Function Secrets in Supabase:** In **Edge Functions → Secrets**, add random 64-char strings for `LTTBD_ROSTER_PEPPER` and `LTTBD_SESSION_SECRET`.
4. **Deploy the 5 Edge Functions:** Double-click **`deploy-supabase-functions.bat`** on Windows and enter your Supabase Project Ref (e.g., `accyzkzpltpchheggjli`).
5. **Publish to a Public GitHub Repo:** Add this `ltt-bd` folder in **GitHub Desktop** and publish to a **public** GitHub repo (e.g., `LTT-BD-Pages`).
6. **Enable GitHub Pages & Variables:**
   - Go to **Settings → Pages** → set **Source** to **GitHub Actions**.
   - Go to **Settings → Secrets and variables → Actions → Variables** and add:
     - `NEXT_PUBLIC_SUPABASE_URL` = `https://accyzkzpltpchheggjli.supabase.co`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase `anon` public key
     - `NEXT_PUBLIC_BASE_PATH` = `/LTT-BD-Pages` *(must match your exact repo name with a leading `/`)*
     - `NEXT_PUBLIC_MAP_TILE_URL` = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}`
7. **Deploy:** Open the **Actions** tab and run **Deploy LTT BD V4 to GitHub Pages**. Your live site will open at `https://anikapps.github.io/LTT-BD-Pages/`!
