# CultureLens operations

CultureLens is a Vite/React web app with server-side Supabase access through Vercel functions. Public records and user actions are persisted in Postgres; no API secrets are included in client code.

## Data model

- `cl_traditions`: location, practice, season, multilingual text, context, sources, and visitor guidance.
- `cl_media`: attributed, licensed photographic records linked to a tradition.
- `cl_notes`: sourced editorial field notes, distinguished from community submissions.
- `cl_submissions`: consent, attribution, narrative, translation, private attachments, edit history, and review status.
- `cl_activity`: private saves, itineraries, volunteer applications, verified service hours, pledges, memberships, and accuracy reports.
- `cl_programmes`: volunteer opportunities, fund projects, and membership programmes.
- `cl_newsletter`: consented subscription registrations, not an email delivery system.
- `culturelens-evidence`: private storage bucket for contributor media, with short-lived signed links.

## Access and moderation

Community signup is open. Public signup metadata never confers elevated privileges. A trusted project owner must appoint the first administrator in Supabase Auth using **app_metadata.role = admin**. Do not use the public demo member as an administrator. Appointed administrators can manage programmes and appoint reviewers at `/admin`. Reviewers see the human verification queue at `/review`. A reviewer cannot approve their own material or service hours. The admin dashboard is not public. A role change may require a session refresh before the new navigation is visible.

Moderation remains human-led. New submissions and changed versions are private until approved. A contributor can withdraw a published submission. Public archive images link to the creator, source record, and applicable licence.

## External integrations

Pledges are non-binding intentions, not processed donations. No payment provider, 80G receipt issuance, tax eligibility, email delivery, or machine transcription/translation provider is represented as active. Interview guidance and editable tag suggestions run locally. Calendar date windows are distinguished from confirmed events. Geographic coordinates locate broad cultural localities, not private ritual spaces.

## Build

Run `npm run build`. The provided Supabase URL, public client configuration, and server-only service role must be configured in the deployment environment. Never expose the service role through a Vite-prefixed variable. Leaflet uses attributed CARTO / OpenStreetMap tiles without a paid API key.
