# Claims register

Every number or promise on the public site, where it comes from and who confirms it.
Update this file, `lib/offer.ts` or `lib/facts.ts`, and `claimsUpdated` in `lib/site.ts` together.

| Claim | Where it is set | Source | Checked | Status |
|---|---|---|---|---|
| $1,000 USD/year, billed annually after approval | `lib/offer.ts` | Owner brief, section 20 | 26 Dec 2026 | Owner decision; listed, no payments taken yet (`paymentsOpen` in `lib/facts.ts`) |
| 30-day money-back guarantee, first payment, once per member | `lib/offer.ts` | Owner brief, section 20.1 | 26 Dec 2026 | Owner to confirm; owner chose to go live before counsel review |
| Renewal reminder, cancel in the member area | `lib/offer.ts` | Owner brief, section 20.1 | 26 Dec 2026 | Not built yet (Phase 4) |
| Scholarship lasts 12 months, renews on participation | `lib/offer.ts` | Owner brief, section 20.1 | 26 Dec 2026 | Owner to confirm |
| No scholarship quota; genuine applicants are approved | `/scholarship` | Owner brief, section 19.4 | 26 Dec 2026 | Owner to confirm |
| Applicants are told the decision by email either way and may reapply | `/`, `/faq`, `/scholarship` | Drafted from the brief | 26 Dec 2026 | Owner to confirm |
| First site took one year (27 Dec to 27 Dec), second 24 hours | `sections.tsx` | Owner's account, brief section 19.2 | 26 Dec 2026 | Told as “we”; no names shown, at the owner's request |
| Four short steps, about four minutes | `/`, `/apply` | The form | 26 Dec 2026 | Steps true; the time is an estimate. Check it with real applicants |
| A person replies within 24 to 48 hours | `lib/facts.ts`, emails | Owner, Phase 3 message | 26 Dec 2026 | Confirmed; the panel flags late replies |
| The scholarship covers the full price of membership | `lib/facts.ts` | Owner, Phase 3 message | 26 Dec 2026 | Confirmed |
| Saved applications deleted after 30 days, records after 1 day / 1 year | `/privacy`, emails | `lib/links.ts`, `lib/housekeeping.ts` | 26 Dec 2026 | True |
| Operated from Pakistan; Pakistani law applies | `/terms`, `/privacy` | Owner, 26 December message | 26 Dec 2026 | Confirmed |
| WhatsApp community is active | `/`, `/about` | Owner brief, section 19.3 | 26 Dec 2026 | Owner to confirm |
| Library holds only material we created, own or may share | `/program` | Owner brief, section 19.7 | 26 Dec 2026 | Needs a rights inventory of current courses |
| Three program phases and their projects | `content.tsx` | Reworded from the previous homepage | 26 Dec 2026 | Owner to confirm |
| What is stored, who sees it, 30-day sign-in cookie | `/privacy` | The code | 26 Dec 2026 | True today; counsel review |

Facts the site is live without are listed in `liveWithout` in `lib/facts.ts`. Any other gap stops a production build.
