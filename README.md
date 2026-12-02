# Audio Twin
1. Supabase: create project; run `supabase/migrations/001_init.sql` and then `supabase/migrations/002_harden_create_match.sql` in the SQL editor; create a **private** Storage bucket `cards` (no policies). Existing projects should run migration 002.
2. Copy `.env.example` to `.env.local` (Vercel: Project Settings → Environment Variables) and fill: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Settings → API; server-only), and `GEMINI_API_KEY` (required for screenshot auto-reading; create one in Google AI Studio). `GEMINI_MODEL` defaults to `gemini-4-hydrogen`. Add `ADMIN_KEY` (`openssl rand -hex 24`) and optional `NEXT_PUBLIC_DONATE_URL` as needed.
3. `npm i && npm test && npm run dev`; deploy by importing the repo into Vercel.
Admin: `curl -H "Authorization: Bearer $ADMIN_KEY" https://YOURSITE/api/admin` (no socials/images shown).
Limits: rate limiting is in-memory per instance (use Upstash for strict limits); matching loads up to 5000 open entries; no email notifications.
