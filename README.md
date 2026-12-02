# Audio Twin
1. Supabase: create project; run migrations `001_init.sql`, `002_harden_create_match.sql`, `003_match_email_notifications.sql`, and `004_site_visitor_stats.sql` in order; create a **private** Storage bucket `cards` (no policies). For existing projects, run migrations 002–004.
2. Copy `.env.example` to `.env.local` (Vercel: Project Settings → Environment Variables) and fill: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Settings → API; server-only), and `GEMINI_API_KEY` (required for screenshot auto-reading; create one in Google AI Studio). `GEMINI_MODEL` defaults to `gemini-4-hydrogen`. Add `ADMIN_KEY` (`openssl rand -hex 24`). To enable optional match emails, add `RESEND_API_KEY` and `RESEND_FROM_EMAIL` using a sender on a domain verified in Resend.
3. `npm i && npm test && npm run dev`; deploy by importing the repo into Vercel.
Admin: `curl -H "Authorization: Bearer $ADMIN_KEY" https://YOURSITE/api/admin` (no socials/images shown).
Limits: rate limiting is in-memory per instance (use Upstash for strict limits); matching loads up to 5000 open entries. Users may add an email for a match-only notification; it is never shared with their twin.
