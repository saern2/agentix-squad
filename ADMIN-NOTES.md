# Administrator guide

Sign in at `/admin/login` with ADMIN_EMAIL and the password used to generate ADMIN_PASSWORD_HASH.

## Applications
Every application arrives in your Google Sheet and inbox through n8n, and a copy is listed here.
Filter by pathway, open one to read the answer, save a private note and a status. Only
scholarship applications can be marked "Scholarship selected"; that unlocks a selection-email
draft you send from your own email account, then mark as sent. Older applications (from the
previous seven-field form) show their original answers.

## Member area switch (waitlist)
The banner at the top of the admin panel shows whether the member area is open. It starts
**closed**: everyone who signs up or applies sees a waitlist screen, even after you approve
them, and no course can be opened. Approve people and add courses at your own pace, then
click **Open member area** when ready. You can close it again at any time.

## Members
This is the main tab. Every applicant creates an account in question 1, so each person is
listed here with their application (pathway, starting level, answer) and a review form.
"Signed up only" means they created an account at `/login` without applying. New accounts
appear under **Awaiting approval**. **Approve** lets the
member into the course area; **Pause** signs them out and blocks sign-in; the key icon resets
their password to a temporary one that is shown to you once.

## Courses
**Add course**: title, short description, thumbnail (upload or paste an image URL) and the
Google Drive link. Untick "Visible to members" to hide a course while you prepare it.
**Access**: **Grant to all approved members** (with an optional "except" list), grant specific
emails, or **Remove everyone**. Remove one email with the ×. Thumbnails can be any size; they
are resized in your browser before upload. A member sees
a course unlocked only when their sign-in email has been granted access to it.

## Homepage
Edits the first line of the hero headline and the sentence under it. The second line,
"with people who already climbed.", is fixed, so write a first line that leads into it.
Changes appear straight away.

## Housekeeping
Sign out from the toolbar. Reset the admin password with `npm run admin:password`, update the
Hostinger environment variables and redeploy; this also invalidates older sessions.
Do not commit generated credentials.
