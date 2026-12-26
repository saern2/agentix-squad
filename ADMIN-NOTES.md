# Administrator guide

Sign in at `/admin/login` with ADMIN_EMAIL and the password used to generate ADMIN_PASSWORD_HASH.

## Applications
The panel opens on applications waiting for a decision. Each one shows its reference, how long
is left of the 48 hours you promise, and all the answers. The scholarship reason is shown only
here, not in the Google Sheet or your inbox.

To decide, open an application and choose **Accept**, **Waitlist** or **Not this time**. You see
the exact email first and can add a line of your own. Nothing changes until **Save and send**.
Use **Need more time** before the promise runs out: it emails the person and adds 48 hours.

- **Scholarship:** accepting opens their account and sends a private link, valid for 7 days.
  Send the acceptance again if it runs out.
- **Annual plan:** the email says how to continue. Take the payment, then choose **Payment
  received, open account**.
- **No email service connected:** choose the decision, press **Save and get the email**, then copy
  the message, open Gmail and paste it. Press **I have sent it** when done. Reply within 48 hours.
  Closed the page too early? For an acceptance, use **Send acceptance again**.
- If an email fails, the application says so. Choose the same decision again.
- **Delete application** removes it here. Delete the Google Sheet row separately.

Older applications keep the earlier status menu and selection email.

## Member area switch (waitlist)
The banner at the top of the admin panel shows whether the member area is open. It starts
**closed**: members see a waitlist screen and no course can be opened. Approve people and add courses at your own pace, then
click **Open member area** when ready. You can close it again at any time.

## Members
People with an account, including everyone who signed up before accounts moved to acceptance.
**Pause** signs someone out and blocks sign-in. The key icon sets a temporary password, though
members can now use **Forgot password** on the sign-in page.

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

## Activity
Application steps, emails sent and a log of what was done in this panel. Email records are kept
for one year and the log for two.

## Security
Turn on **two-step sign-in**: scan the code with an authenticator app and save the recovery
codes. If you lose both, open phpMyAdmin in Hostinger, find the table `app_settings` and delete
the row where `k` is `admin_mfa`. Password sign-in then works alone, and you can set it up again.
Changing `SESSION_SECRET` also breaks it, so turn it off first.

## Housekeeping
Sign out from the toolbar. Reset the admin password with `npm run admin:password`, update the
Hostinger environment variables and redeploy; this also invalidates older sessions.
Do not commit generated credentials.
