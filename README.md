# Good Human Branding

Erin Maxson's portfolio and umbrella site for Confluence Creative Co., The Little Wild Library, Every Pet Matters, and Desk Pets — the "national park" design.

## What's here

- `index.html`: the home page (no build step)
- `contact.html`: the "trail register" contact page, served at `/contact`
- `contact.js`: sends contact form messages to Supabase. Until Supabase is set up, it opens the visitor's email app with the message filled in
- `config.js`: Supabase project URL and anon key (empty until Supabase is connected)
- `supabase/contact_messages.sql`: creates the `contact_messages` table (visitors can submit messages but can't read them)
- `favicon.svg`: the rubber duck browser-tab icon
- `vercel.json`: Vercel settings (clean URLs, basic security headers)

## Deploying on Vercel

1. In Vercel, choose **Add New → Project** and import this GitHub repo.
2. Framework preset: **Other**. Leave the build command and output directory empty.
3. Deploy. Every push to `main` redeploys automatically.

## Supabase (contact form)

Live: messages save to `contact_messages` in the **confluence-creative-co** Supabase project. Read them in Table Editor → contact_messages.

Email alerts: each new message triggers the `notify-contact-message` Edge Function (`supabase/functions/`, trigger in `supabase/contact_email_notify.sql`), which emails erin@confluencecreativeco.com through Resend. It needs a `RESEND_API_KEY` secret (Supabase → Edge Functions → Secrets).

To set it up from scratch:

1. Create a Supabase project.
2. In **SQL Editor**, run `supabase/contact_messages.sql`.
3. From **Project Settings → API**, copy the project URL and the `anon` public key into `config.js`, then push.
4. New messages show up in **Table Editor → contact_messages**.

## Editing

The design lives in Claude Design ("Good Human Branding Website", artboard "Home page · national park"). Changes made there get re-exported into `index.html`.

## Events page (Eventbrite)

`/events` lists upcoming events from The Little Wild Library and Every Pet Matters.
`api/events.js` (a Vercel function) calls the Eventbrite API with the `EVENTBRITE_TOKEN`
environment variable and returns a cleaned-up list, cached ~15 minutes. `events.js` draws the
cards on `/events` and fills the two "Coming soon!" slots on the home page Ranger Programs board.
With no events (or no token) the designed "nothing on the board" message shows instead.
