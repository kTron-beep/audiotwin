# Audio Twin
1. Supabase: create project; run `supabase/migrations/001_init.sql` in the SQL editor; create a **private** Storage bucket `cards` (no policies).
2. Copy `.env.example` to `.env.local` (Vercel: Project Settings → Environment Variables) and fill: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Settings → API; server-only), optional `ANTHROPIC_API_KEY` (console.anthropic.com), `ADMIN_KEY` (`openssl rand -hex 24`), optional `NEXT_PUBLIC_DONATE_URL`.
3. `npm i && npm test && npm run dev`; deploy by importing the repo into Vercel.
Admin: `curl -H "Authorization: Bearer $ADMIN_KEY" https://YOURSITE/api/admin` (no socials/images shown).
Limits: rate limiting is in-memory per instance (use Upstash for strict limits); matching loads up to 5000 open entries; no email notifications.
