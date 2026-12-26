# Agentix Squad

Agentix Squad's website for **Hostinger Node.js Web App + MySQL**.

| What | Where |
|---|---|
| Public pages | `/`, `/program`, `/projects`, `/scholarship`, `/about`, `/faq`, `/terms`, `/privacy`, `/refund-policy` |
| Four-step application, no account needed | `/apply` |
| Application → your MySQL copy **and** n8n → Google Sheet + email | `/api/applications`, `n8n/agentix-applications-workflow.json` |
| Emails to applicants and members | `lib/email-templates.ts`, `n8n/agentix-emails-workflow.json` |
| Member area: sign in, new password, courses | `/login`, `/set-password`, `/learn` |
| Admin: applications, member approvals, courses, access | `/admin` (sign in at `/admin/login`) |

## Deploy on Hostinger

1. Create a MySQL database and user in hPanel. Grant the user access to the database.
2. Add a **Node.js Web App**, connect this private GitHub repository, branch **main**.
3. Select **Next.js**, **Node 24** (or Node 22.13+), repository root `/`, output directory `.next`.
4. Install command `npm ci`, build command `npm run db:setup && npm run build`, start command `npm start`.
   `db:setup` creates any missing tables and upgrades existing ones in place; it never drops data.
5. Set every environment variable below before the first deployment.
6. Deploy. Open `/admin/login`, sign in, and you are ready.

If hPanel does not allow a custom build command, import `database/schema.sql` with phpMyAdmin
and run `ALTER TABLE applications ADD COLUMN story TEXT NULL AFTER experience;` once.

### Environment variables

| Variable | Value |
| --- | --- |
| APP_URL | Your exact public origin, e.g. https://agentixsquad.com |
| MYSQL_HOST / MYSQL_PORT / MYSQL_DATABASE / MYSQL_USER / MYSQL_PASSWORD | From hPanel |
| MYSQL_SSL | `false` for the local Hostinger database |
| ADMIN_EMAIL | Email used for administrator login |
| ADMIN_PASSWORD_HASH | Output of `npm run admin:password` |
| SESSION_SECRET | Output of `npm run admin:password` (also signs member sessions) |
| N8N_WEBHOOK_URL | Production URL of the n8n Webhook node (see below) |
| N8N_WEBHOOK_SECRET | Long random text, the same in both n8n workflows. Required for emails |
| N8N_EMAIL_WEBHOOK_URL | Production URL of the emails workflow (see below) |
| RESEND_API_KEY / EMAIL_FROM | Instead of the emails workflow: send through Resend, e.g. `Agentix Squad <hello@agentixsquad.com>` |
| APPLICATIONS_SHEET_URL | Optional. Link to the Google Sheet, shown in the admin panel |

On your computer:

```sh
npm ci
npm run admin:password
```

Enter a password of at least 14 characters; the command prints the hash and a random
session secret. Put them into Hostinger environment variables, never GitHub.

## n8n: applications → Google Sheet + email

1. n8n → **Workflows → Import from file** → `n8n/agentix-applications-workflow.json`.
2. Create a Google Sheet with this header row in row 1:
   `Submitted | Name | Email | Phone | Country | Pathway | Experience | Story | Submission ID | Source`
3. **Google Sheets** node: pick your Google credential, the spreadsheet and the tab.
4. **Email me** node: pick your Gmail credential and set *To* to your address.
   Keep **Thank the applicant** switched off: the website now sends that email itself.
5. In **Check secret** replace `change-me` with a long random string and set the
   same value as `N8N_WEBHOOK_SECRET` on Hostinger.
6. **Activate** the workflow, open the **Webhook** node, copy the **Production URL** into
   `N8N_WEBHOOK_URL` on Hostinger and redeploy.

Flow: website server saves the application to MySQL → posts JSON to n8n → n8n checks the
secret, drops junk, appends the Google Sheet row, replies OK, then emails you a formatted
summary with *Reply-To* set to the applicant. If n8n is down, the application is still in
MySQL and visible in `/admin`.

## Emails to applicants and members

The site emails applicants a confirmation, the decision, links to save an application or
choose a password. Pick **one** way to send them. With neither, applications still arrive but
nobody is emailed and decisions cannot be sent.

- **n8n and Gmail:** import `n8n/agentix-emails-workflow.json` and follow the note inside it.
  Set `N8N_EMAIL_WEBHOOK_URL` and `N8N_WEBHOOK_SECRET` on Hostinger, then redeploy.
- **Resend:** verify your domain at Resend, set `RESEND_API_KEY` and `EMAIL_FROM`, then
  redeploy. If both are set, Resend is used.

`/admin → Activity` shows which one is connected and whether each email was accepted.

## Applications, members and courses

- Applying does not create an account. Accepting a **scholarship** opens one and emails a
  private link to accept the terms and choose a password. For the **annual plan**, accept,
  receive the payment, then choose **Payment received, open account**. Checkout is Phase 4.
- Applications and accounts from before this change keep working.
- `/admin → Courses`: add a course with a title, short description, thumbnail (any image; it
  is resized in the browser before upload, or paste an image URL) and its Google Drive link.
  Prefer sharing the Drive folder with each member's Google email: a folder shared as
  "Anyone with the link" stays open to people you later pause or remove.
- On a course, **Access**: **Grant to all approved members** (optionally "…except some"),
  or grant specific emails, or **Remove everyone**. Members with access see the course
  unlocked at `/learn` and open the Drive link with one click; others see it locked.
- Forgot password: `/admin → Members → key icon` generates a temporary password you pass on;
  members change it under **Change password** at `/learn`.

## Launch gate: staging and production builds

Public claims come from two files. `lib/offer.ts` holds the price and trust terms;
`lib/facts.ts` holds facts only the owner can confirm, plus proof (projects, experts,
testimonials, member count).

- While anything there is open, `npm run build` **stops** and lists what is missing. On
  Hostinger the previous version of the site stays online.
- To preview unfinished pages, build with `SITE_STAGE=staging` on a separate staging app with
  its own database. Gaps show as `[VERIFY: …]` or `[PROOF COMING]`, and search engines are
  told not to index it. Never set `SITE_STAGE=staging` on the live app.
- Every claim and its source: `docs/claims-register.md`.

## Local development

Use Node 24 or Node 22.13+. Copy `.env.example` to `.env`, point it at a local MySQL/MariaDB,
set `APP_URL=http://localhost:3000` and a 32+ character `SESSION_SECRET`.

```sh
npm ci
npm run db:setup
npm run dev
```

## Health check

Open `/api/health` on the deployed site. Anyone sees only whether the site and database
are up. Signed in as administrator, you also see missing tables and whether admin, member
sign-in and the n8n webhook are configured. If the site is unhealthy and you cannot sign
in, the same detail is in the Hostinger runtime log. Tables are created automatically at server start and before the
first write, so a deploy that skips `db:setup` still works.

## Verification

```sh
npm test
npm run typecheck
SITE_STAGE=staging npm run build
# with the staging build running (npm start):
BASE_URL=http://localhost:3000 npm run test:pages
```

## Official hosting instructions

- [Deploy a Node.js web app](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)
- [Connect Hostinger MySQL](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/)
- [Configure environment variables](https://www.hostinger.com/support/how-to-add-environment-variables-during-node-js-application-deployment/)

`npm run test:funnel` checks the whole path on a local server (see the top of the file).

Never upload `.env`, database dumps, session secrets, or real application records to GitHub.
