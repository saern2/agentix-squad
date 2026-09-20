# Administrator guide

Visit /admin/login and sign in with ADMIN_EMAIL and the password used to generate ADMIN_PASSWORD_HASH.

Applications can be filtered by paid interest, scholarship, or earlier network pathway. Open an application to review answers, save private notes, and update its status. Only scholarship applications can receive the scholarship-selected status.

Selecting an applicant does not send an email. Prepare a draft, review it, send it from your email account, then mark it sent. The timestamp is your manual record, not a delivery receipt.

Homepage settings use row 3. A missing database uses the existing homepage text, while writes and private admin reads return a clear temporary-unavailability error.

Sign out using the admin toolbar. Reset your password with npm run admin:password, update Hostinger environment variables and redeploy. Do not commit generated credentials. This also invalidates older sessions.

The Hostinger database begins empty. Data in the existing Sites deployment has not been copied.
