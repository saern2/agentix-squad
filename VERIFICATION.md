# Verification

Validated on 21 September 2026 on Node 24 with the production Next.js build
(`next build --webpack` + `next start`) against the bundled MariaDB 11.4 test
database and a local stand-in for the n8n webhook.

- `npm test` (schema, application route with MySQL/n8n fallbacks, admin session,
  member session) and `npm run typecheck` passed. Production build passed.
- `scripts/setup-database.mjs` created the new tables and added
  `applications.story` to an existing database in place; rerun is a no-op.
- Homepage, three-question application: empty name, missing experience and a
  short answer were each rejected inline; a full application produced the
  success screen, one MySQL row and one JSON POST to the webhook. Retrying the
  same submission id returned 201 without a duplicate row. Honeypot submissions
  return 201 and store nothing.
- Member area: sign-up (short password rejected, duplicate email 409), pending
  screen, approval in `/admin`, unlocked course card, `/api/members/open` 302 to
  the Drive link; pending, no-access, blocked and signed-out members are redirected
  instead. Password change works and invalidates the old cookie. Wrong password
  x10 on one email returns 429.
- Admin: wrong password rejected, sign-in, approve member, add course (non-Drive
  link rejected), thumbnail upload (PNG stored and served byte-identical, text
  file rejected, anonymous upload 403), grant access (junk skipped, emails
  lower-cased), cross-origin write 403.
- Mobile-width screenshots of the form, member area and admin were reviewed.

Not exercised: a real n8n instance, Google Sheets and Gmail credentials, the
Hostinger account itself. Follow README.md for those.
