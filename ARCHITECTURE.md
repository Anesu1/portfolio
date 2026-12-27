# Architecture

Static pages with one API route.

- `/` reads `contributions.json` (or GitHub live, with a token), `activity.json` and `search.json`, and is regenerated every six hours.
- `/work/[slug]` is generated from `src/content/work.ts`.
- `/api/contact` validates with zod, drops honeypot submissions, limits each address to five messages in ten minutes per server instance, and sends through Resend.
- Share images are drawn from the same contribution data in `src/lib/og.tsx`.

The hero is an SVG rendered on the server, so it works without JavaScript. The canvas on top adds the moving drops and stops when off screen, paused or when the visitor prefers reduced motion.
