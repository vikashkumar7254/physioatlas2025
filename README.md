# PhysioAtlas

PhysioAtlas is a React/Vite clinic portal with an Express API, role-based patient/physiotherapist/admin accounts, appointment scheduling, Supabase PostgreSQL persistence, and optional LiveKit video visits.

## Important before using real patient data

This repository is deployable software, not a legal, clinical, or regulatory compliance certification. The included legal pages are drafts and require review for the clinic's location and operating model. Before using real health information, review access control, retention/deletion, backups, incident response, consent, applicable privacy laws, and the required agreements with Supabase and LiveKit. Do not claim HIPAA/GDPR compliance based solely on this app.

The application currently creates its own password-hashed user accounts in the `physioatlas_users` table; it does not use Supabase Auth. The Supabase secret key is used only by the server and must never be exposed in frontend code or committed. No demo patients, admin accounts, or appointments are seeded. An optional clinician placeholder seed is documented below.

Authenticated API requests check the account status, role, token version, and session revocation against Supabase rather than trusting a warm Vercel function's in-memory authentication snapshot.

## Requirements

- Node.js 20.19+ or 22.12+
- A Supabase project
- A LiveKit Cloud project for video visits (optional during setup; visits return a clear unavailable error until configured)

## Local setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env.local` and set:
   - `SUPABASE_URL`
   - `SUPABASE_SECRET_KEY` (server-only secret key)
   - `SESSION_SECRET` (unique random value, at least 32 characters)
   - `ADMIN_PASSCODE` (unique bootstrap passcode, at least 16 characters)
   - `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` when enabling video

   Do not paste secrets into chat, frontend variables, source files, or screenshots. Do not use a `VITE_` prefix for any secret.

3. In the Supabase Dashboard, open **SQL Editor**, paste and run the complete migration from [`supabase/migrations/20261216053114_physioatlas_schema.sql`](./supabase/migrations/20261216053114_physioatlas_schema.sql). It creates the separate `physioatlas_*` tables; the migration must complete successfully before the API can persist data. It does not create demo users.

4. Start the development server:

   ```sh
   npm run dev
   ```

5. Open the app and complete the one-time administrator setup with the real administrator name, email, password, and `ADMIN_PASSCODE`. Register patients through the app. In the admin portal, add real clinician profiles, configure each clinician's actual availability, and create/publish the clinic's real services. The booking flow remains empty until those records are configured.

### Optional clinician setup placeholders

To prepare the admin roster with placeholder records, run [`supabase/seeds/demo_clinician_placeholders.sql`](./supabase/seeds/demo_clinician_placeholders.sql) in the Supabase SQL Editor. It adds only enough blocked `DEMO` clinician accounts to bring the total clinician-account count up to five. These accounts have no real credentials, schedule, photo, or password; they stay hidden from public clinician listings and cannot be booked. In the admin dashboard, replace the placeholder profile details with clinic-verified information. Then use User Directory to activate the account and issue a one-time password reset code so the clinician can set a password. Do not activate a placeholder until its credentials, schedule, and account details are verified.

## Video visits

Video uses LiveKit rooms, server-signed short-lived access tokens, authenticated appointment membership, camera/microphone controls, screen sharing, remote media, and in-room data-channel chat. The API secret stays on the server. Create a LiveKit Cloud project and set the three `LIVEKIT_*` variables in `.env.local` and in Vercel. No LiveKit credentials are included in this repository.

The free plan has provider limits and is not by itself evidence that a deployment is suitable for regulated clinical information. Confirm current plan terms and required vendor agreements before real patient use. Browser camera/microphone permissions and a working HTTPS deployment are required.

## Vercel deployment

1. Push the project to a Git provider and import it into Vercel.
2. Add the required variables from `.env.example` in Vercel Project Settings → Environment Variables. Add them for the production environment (and preview only if preview data use is appropriate).
3. **Vercel deployment does not create Supabase tables automatically.** Before the first deployment, open the Supabase Dashboard → SQL Editor, paste the complete contents of [`supabase/migrations/20261216053114_physioatlas_schema.sql`](./supabase/migrations/20261216053114_physioatlas_schema.sql), and run it once. Confirm it succeeds before opening the deployed site. The migration creates the empty `physioatlas_*` tables; it does not add example users or clinic records.
4. Deploy with the configured `npm run build` command and `dist` output directory.
5. Visit `/api/health` and verify Supabase is configured. Then create the first administrator and test patient/clinician access using real test accounts with non-sensitive data.
6. Configure LiveKit variables and test a two-participant video visit before enabling bookings that promise video.

The Supabase secret key is used by the API to access the tables; it cannot safely or automatically create the database schema during a normal Vercel build. Never put it in a `VITE_` variable. The `LIVEKIT_*` values are optional server-side video-call credentials and are not database settings.

The contact form currently records submissions in Supabase and displays a reference number; it does not send email. Contact replies and password recovery email delivery are not configured. Do not promise email notifications until a trusted mail provider is integrated and tested.

## Commands

```sh
npm run dev       # Local API + Vite development server
npm test          # Focused unit tests
npm run lint      # TypeScript check
npm run build     # Production frontend build
npm start         # Start the Express server
```

`npm start` serves the production build when `NODE_ENV=production`; build first with `npm run build`.
