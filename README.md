# ClassSync — shared-data pilot (Team Firefly)

ClassSync helps university students finish their classes back-to-back instead of waiting for long gaps. It shows which rooms are free, handles shift requests with teacher/coordinator approval, and provides shared room holds, announcements, lost & found, resources, calendar events, and a Section Office routine builder with PDF export.

This is **deployment-ready source code** deployed at `https://classsync-k4vl.netlify.app`. It uses Supabase (Postgres + Auth + RLS) and Google OAuth. No secrets are stored in the repository.

## Features

| Area | What it does |
|---|---|
| Timetable | UU Fall 2026 sample routine (436 class rows, 70 rooms) with free-period planner and back-to-back shift suggestions |
| Authentication | Google OAuth via Supabase Auth. A first-login gate collects an access code, name, and (for students) section |
| Roles | Admin, Coordinator, Section Office, Teacher, Student — assigned by secret access code at first login |
| Shift workflow | Request earlier start; teacher approves, then coordinator gives final permission; room/batch/teacher/lunch/lab checks |
| Shared room holds | Atomic `create_room_hold` / `release_room_hold` RPCs with a shared panel |
| Overview | Dashboard with counts, quick actions, latest announcements, and the original Today timetable |
| Announcements / Notifications | Role-targeted announcements; read/unread notifications |
| Lost & Found | Grid cards with photo upload (click a photo to enlarge), reporting and claims |
| Resources | Shared documents, links and videos |
| Calendar events | Events with date, time and capacity, created by staff |
| Profile | Identity summary with My requests embedded |
| Section Office | "Add routine" screen plus **Download routine PDF** — exports every batch as tables in a real multi-page PDF, generated in-browser |
| AI | Optional Netlify function (`/api/ai`) with server-side key and fallback answer |

**Removed:** the old ClassSync Messenger (random chat) and its safety UI are no longer part of the app.

## Files

| File | Purpose |
|---|---|
| `index.html` | Main app (Apon's UI + feature layer). Logo banner, Dashboard button, login gate hook. |
| `classsync-config.js` | Public Supabase URL + publishable key. |
| `er-features.js` | Feature tabs: Overview, Announcements, Notifications, Lost & Found, Resources, Events, Profile. |
| `section-office.js` | Section Office role + PDF export on the Add routine screen. |
| `profile-setup.js` | First-login modal (secret access code + name + section). |
| `pilot-live.js` | Shared room holds panel. |
| `netlify/functions/ai.js` | Optional AI endpoint. |
| `netlify.toml` | Netlify config: publish `.`, functions dir, `/api/ai` redirect and SPA catch-all. |
| `firefly-logo.svg` | Team Firefly logo. |
| `supabase/*.sql` | Numbered migrations (run in order) — see below. |
| `test/ai.test.js` | 19 automated checks for the AI endpoint. |
| `*.md` | Pilot privacy/ownership and acceptance docs, Supabase connection audit. |

## Setup

1. **Supabase** — create a project, then in SQL Editor run, in order:
   1. `01_schema.sql`
   2. `02_security.sql`
   3. `03_seed_routine.sql`
   4. `04_seed_knowledge.sql`
   5. `05_pilot_chat.sql`
   6. `06_live_pilot_hardening.sql`
   7. `07_er_features.sql`
   8. `08_er_seed.sql`
   9. `09_profile_claim.sql`
   - If `03_seed_routine.sql` fails with `classes_check1`, run `fix_lunch_constraint.sql` first and re-run it. `01_schema.sql` already contains the corrected constraint for fresh installs.
   - Run `00_read_only_audit.sql` first on any pre-existing database and follow `SUPABASE_CONNECTION_AUDIT.md`.
2. **Google OAuth** — in Google Cloud Console create an OAuth client, add `https://<your-project>.supabase.co/auth/v1/callback` as an authorized redirect URI and your Netlify URL as an authorized JavaScript origin. In Supabase, enable the Google provider with the client ID/secret, and set Site URL + Redirect URLs to your Netlify URL.
3. **Config** — `classsync-config.js` already holds the project URL and publishable key. These are browser-public; never add a service-role key or Google client secret to the repo.
4. **Netlify** — deploy the whole folder (not just `index.html`) from Git. Publish `.`, functions in `netlify/functions`. Set environment variables: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and optionally `GEMINI_API_KEY`, `GEMINI_MODEL`, `CURRENT_SEMESTER`, `AI_DAILY_LIMIT`.
5. **Sign in** — on first login a modal asks for the access code (distributed privately by the administrator), name, and section for students. Codes are stored as MD5 hashes in `09_profile_claim.sql` and are not printed anywhere in the app or repo.

## First-login access codes

Distributed privately by the administrator. The codes and their meaning are **not** shown in the app or this repo.

## Design notes / safety

- Canonical identities are preserved: `profiles.id` (uuid), `rooms.name` (text PK), `classes.id` (bigint). The ER `timetable` is a read-only view over `classes`, so no data is duplicated.
- No existing function signature was changed — `request_shift`, `book_room`, `create_room_hold`, `mark_request_seen`, `room_usage`, and chat RPCs still work, and `pilot-live.js` continues to work.
- All feature tabs use the configured Supabase client only. No offline demo data is bundled.
- `08_er_seed.sql` resolves user ids from existing profiles at run time and guards every insert, so it is safe to re-run.
- `er-features.js` adds an SPA catch-all via `netlify.toml` so OAuth callback paths always load the app.

## Validation

Run `node test/ai.test.js` (19 checks). Check JS with `node --check` on each `.js` file. SQL must be executed in a real Supabase project; static inspection is not proof of a successful migration or correct RLS behaviour.

## Privacy and data handling

See `PILOT_PRIVACY_AND_OWNERSHIP.md`. Use only the minimum data required. Do not collect student IDs, phone numbers, addresses, grades, or personal records unless the university has approved a specific need and retention period.

## Known prerequisites

This repository cannot supply your private Supabase project, Google OAuth client secret, Netlify site, model API key, or verified user list. Until those are configured and multi-account checks pass, call this a **deployment-ready pilot build**, not a live production service.
