# Agentix Squad

Agentix Squad's website, prepared for **Hostinger Node.js Web App + MySQL**.
The selected network logo, responsive homepage and automatic hero animation are included.

## Deploy on Hostinger

1. Create a MySQL database and database user in hPanel. Grant that user access to that database.
2. Add a **Node.js Web App**, connect this private GitHub repository and select branch **main**.
3. Select **Next.js**, **Node 24** (or Node 22.13+), repository root `/`, and output directory `.next`.
4. Use install command `npm ci`, build command `npm run db:setup && npm run build`, and start command `npm start`. Hostinger supplies the server port.
5. Set all environment variables listed below before the first deployment. Use the exact public HTTPS URL for `APP_URL`; update it when connecting a custom domain.
6. Deploy, then open `/admin/login` to sign in. Submit one test application and verify that it appears in admin; remove test data from your database when finished.

If hPanel does not expose a custom build command, import `database/schema.sql` into the new database using phpMyAdmin before deploying with `npm run build`.

### Environment variables

| Variable | Value |
| --- | --- |
| APP_URL | Your exact public origin, e.g. https://agentix.example |
| MYSQL_HOST | Host shown in hPanel, not a guessed value |
| MYSQL_PORT | 3306 unless hPanel specifies another port |
| MYSQL_DATABASE | Full database name, including account prefix |
| MYSQL_USER | Full database username |
| MYSQL_PASSWORD | Database user's password |
| MYSQL_SSL | false for a local database; true only for a verified TLS endpoint |
| ADMIN_EMAIL | Email used for administrator login |
| ADMIN_PASSWORD_HASH | Output of the command below |
| SESSION_SECRET | Output of the command below |

On your computer, run:

```sh
npm ci
npm run admin:password
```

Enter a password of at least 14 characters. The command hides your input and prints the password hash and a random session secret. Put those values into **Hostinger environment variables**, never GitHub. Use your original password, not the hash, when signing in.

Changing the password hash, admin email or session secret invalidates existing sessions. Sessions expire after eight hours. Login is limited to ten attempts per fifteen-minute window across the admin account. HTTPS is required in production.

## Local development

Use Node 24 or Node 22.13+. Copy `.env.example` to `.env`, configure a local MySQL database, and set `APP_URL=http://localhost:3000`.

```sh
npm ci
npm run db:setup
npm run dev
```

## Verification

```sh
npm test
npm run typecheck
npm run build
```

The frontend and API are one Next.js app. MySQL stores applications, private review notes, homepage settings, and login throttling. No Cloudflare D1 binding or ChatGPT sign-in is needed.

## Existing site and data

This is a separate Hostinger-ready copy. The existing Sites deployment remains operational. Its database records, private notes and login accounts are **not** exported into this repository. The setup creates empty tables and never drops records. Existing production data requires a separate, controlled database migration if you want to retain it on Hostinger.

The email workflow creates drafts only; it does not send email automatically. Registering paid interest does not collect payment.

## Official hosting instructions

- [Deploy a Node.js web app](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)
- [Connect Hostinger MySQL](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/)
- [Configure environment variables](https://www.hostinger.com/support/how-to-add-environment-variables-during-node-js-application-deployment/)

Never upload `.env`, database dumps, session secrets, or real application records to GitHub.
