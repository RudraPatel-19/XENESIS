# XENESIS

A frontend-only campus tournament application for LDRP-ITR. The project uses Next.js 14 App Router, React 18, strict TypeScript, Tailwind, Framer Motion and Lucide. Fonts and artwork are bundled locally.

## Run locally

Use Node.js 22 or later and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000/ to reach the login page. A signed-in session opens its dashboard instead. Use Event home to visit the showcase at `/home/`. The seven demo accounts support one-click switching. For a new student use Register Now with sample information and a disposable demo password. Login also accepts enrollment, sample account ID or email. The shared password for fictional seeded accounts is `xenesis26`.

## Verify and build

```sh
npm test
npm run typecheck
npm run build
```

The static export goes to `out/`. Serve that directory over HTTP with directory index support. Camera capture requires HTTPS or localhost and browser permission. Manual code entry works without a camera.

## Demo walkthrough

1. Select Student. Arjun Patel has a verified entry and a food pass. Try registering a squad in BGMI or a solo entry in Chess.
2. Select Offline at registration. In a second tab open Login and select Super Admin. Find the student's registration ID in Payments and verify the collection. For the complete locked-to-active food pass flow, create a new student without an existing paid registration.
3. Choose an organizer. Search, select a roster filter and use Export Excel. The file covers every matching page in the assigned game. Click a captain to view the full roster and confirm an eligible pending entry.
4. Open the admin QR Redemption page or `/scanner/`. Enter a coupon ID or enrollment number. An eligible scan immediately records a meal. Repeat to verify that the original time is retained. Switch days to redeem the second meal. The quick-test buttons also change demo state.
5. Faculty can view statistics, registrations and export reports. The faculty role has no write operations. Switching accounts explicitly changes the active demo identity.
6. Update the start date, contact and registration availability in Admin → Settings. The sample dates are 28–29 December 2026. Registration closes at the end of the previous day in India. Announcements are also managed in Settings.

## Admin controls

- **Site lockdown** is in Admin → Settings. Save a maintenance announcement and optional reopening time in IST. The switch takes effect immediately across tabs on this origin. The countdown is informational. The administrator reopens the site manually.
- **Recovery** is at `/admin-access/` or Ctrl + Shift + A on the maintenance screen. Use the direct URL if the browser intercepts the shortcut. Sign in with the demo ID `ADMIN` and password `xenesis26`. Recovery still checks for a Super Admin account. Other accounts cannot use the recovery form.
- **Game controls** are in Admin → Games. Add a game with a fixed size or a range, pick a local thumbnail or HTTPS URL, and set registration and alerts independently. Deletion removes the game, schedule listing and active entries. Assigned organizers lose their assignment. Prior payment records are retained as history. Issued passes keep their payment and redemption history.
- **Food passes** are tied to enrollment. Additional registrations do not issue another pass or clear prior meal redemptions. A single paid entry unlocks both days. Old `XEN-FC` codes with the same numeric suffix are recognized as `XEN-FOOD` codes.

## Campus entry, food passes and reporting

The authentication pages use a local 46,894-byte WebP campus illustration with live institute branding. This is a stylized concept. The asset budget covers the illustration. Next.js, fonts, CSS and shared JavaScript load separately.

- Under Food Coupons, the student pass displays a coupon code, a QR ID and enrollment. For the demo student, try `XEN-FOOD-5001`, `XEN-QR-5001` or `22BECE30142`. All three resolve to the same pass. Enter one value under Manual lookup. Check the day before submitting because an eligible lookup records the meal immediately.
- Camera scanning decodes JSON containing `couponCode`, `enrollmentNo` and `uniqueQrId`. Every supplied identifier must match. Old plain coupon codes are still accepted. Do not share a screenshot of a real pass. This demo uses identifiers and local state, with no server-side authentication of QR codes.
- The organizer overview and roster offer the same Excel control. Admin Reports, Registrations and Payments add game and payment filters. The filters apply across matching pages. Excel and the date selectors use India Standard Time, with both end dates included. The browser may localize the date entry field. The applied range is shown in YYYY-MM-DD format.
- Roster & Payments and Daily Summary use registration dates. Paid Count and Pending Count refer to payments. Pending Registrations counts registrations awaiting confirmation. Unpaid includes pending and failed payments. A failed transaction contributes no revenue. A valid day with no registrations can be exported with a zero daily summary.
- The admin Master Summary includes unique students, pending dues, online and offline receipts, and game totals. A separate section groups collections by actual payment date, including late verification of earlier registrations. For historical records with no payment timestamp, the payment date is estimated using the registration date. The original payment time stays blank in the roster. Payments and Reports preserve removed-game history. Registrations only lists active games.
- Game registration now accepts an optional ten-digit contact for the captain or solo player. New sample records use masked phone numbers. Old records with no phone remain blank. Use fictional data only.

## Project structure

- `src/app/` contains the 28 entry, showcase and portal routes and shared styles.
- `src/types/xenesis.ts` defines the store, account, game, registration, payment, coupon, scan and command types.
- `src/data/mockStore.ts` creates the deterministic, fictional seed data.
- `src/services/store.ts` is the async persistence and authentication adapter. It uses localStorage for records, sessionStorage for the current tab's identity and Web Locks for serialized same-origin writes where supported.
- `src/services/events.ts` scopes results and applies domain rules. The first paid entry activates a single personal coupon, independently redeemable each day. The captain holds the registration. Other squad members are roster names.
- `src/services/access.ts` and the React SiteGuard control which routes mount. `src/services/coupons.ts` and `src/services/migration.ts` reconcile old browser records on upgrade.
- `tests/upgrade.test.ts` covers recovery, route guards, game controls, the one-pass rule and migration.
- `src/services/export.ts` creates formatted Excel workbooks using SheetJS. The application only writes workbooks. Tests reopen these generated files to verify values and formatting.
- `src/services/reports.ts` handles IST dates, game scoping, search and aggregation. `tests/reports.test.ts` covers multi-sheet exports, QR decoding and compatibility.
- `src/components/` contains the React Context provider, shared controls and feature views.
- `tests/xenesis.test.ts` covers role scoping, registrations, payments, QR rendering and decoding, account persistence, and event administration.

## Phase 2

This private demo does not contact a payment processor or college system. Event dates, schedules, contacts, payments and student records are illustrative. Keep real student data and real passwords out of this version. Data is shared by tabs in a single browser profile for the same origin. Clearing this site's browser data restores the seed. Lockdown unmounts private views and blocks unauthorized demo actions, but client-side storage and JavaScript can be changed by the device owner. A browser-local lock cannot control other devices.

Before using the system for a real event, replace the async adapter with an authenticated API, remove demo switching, enforce roles server-side, verify payment provider events, and make slot allocation and per-day redemption atomic in the database. Issue opaque server-validated QR tokens and store an audit trail. The current browser-side checks are for demonstration only. Review dependency versions and institutional privacy requirements before production use.
# XENESIS
