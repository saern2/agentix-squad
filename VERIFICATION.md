# Hostinger migration verification

Validated locally on Node 24 with a clean dependency installation and the production Next.js build.

- TypeScript check and application/authentication tests passed.
- Next.js production build passed.
- Real MariaDB 11.4 test database: table setup and safe rerun, application insert and duplicate retry, admin filtering/review, scholarship email drafts, sent timestamp, and homepage settings insert/update passed.
- Session expiry, tampering and credential rotation tests passed.
- Cross-origin writes and spoofed identity headers were rejected.
- Persistent login-attempt limit, secure cookie attributes, browser sign-in and sign-out passed.
- Production homepage checked at 1440, 390 and 320 pixels with no horizontal overflow or browser errors.
- Homepage, hero animation, stylesheet and selected logo match the existing Site source (apart from line endings).
- Export scanned for credential patterns; only blank environment placeholders are included.

The actual Hostinger account, domain and production database have not been configured or deployed by this task. Follow README.md for those steps. Existing Sites database records have not been migrated.
