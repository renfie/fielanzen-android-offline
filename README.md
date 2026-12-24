# FieLanzen Offline · Android

**English** | [Deutsch](README.de.md)

<p align="center">
  <img src="public/sea-wolves-logo.webp" alt="FieLanzen wolf logo" width="155">
</p>

<p align="center"><strong>A standalone Android personal-finance app — local first, optional dashboard connection.</strong></p>

**Copyright © 2026 René Fieler (RenFie)** · Licensed under [GNU GPL v2 only](LICENSE).


**Current version:** `0.2.14` · **Release:** standard · **Android package ID:** `de.fielanzen.offline`

FieLanzen Offline is a separate Android application built with **TypeScript, Capacitor and SQLite**. Accounts, payees, categories, bookings, transfers, recurring rules and reports can be managed on the phone without a server. A separately enabled server mode connects to the [FieLanzen/Financisto Dashboard](https://github.com/renfie/financisto-dashboard) through its Mobile API. The two data sources are **not silently merged or synchronized**.

## Preview

> **Illustrative UI mockups with fictional finance data, not real screenshots or user account data.** Actual layouts may differ in alpha builds.

| Overview | Bookings | New booking |
| :---: | :---: | :---: |
| <img src="assets/demo/overview.svg" alt="Illustrative Android overview with demo balances" width="255"> | <img src="assets/demo/bookings.svg" alt="Illustrative searchable booking list with transaction tags" width="255"> | <img src="assets/demo/new-booking.svg" alt="Illustrative new booking form" width="255"> |

## Set up bank notifications

1. Open **More → Bank notifications → Open Android access** and explicitly grant access.
2. Review a predefined profile or select **+ Add bank**. Pick an installed app or enter its exact package name, edit transaction, income, expense and payee phrases and choose the EUR amount format. Check a sample, save, then enable.
3. Optionally select a unique default account and merchant/category mappings under Accounts & mapping rules for each profile and source.
4. Review a new proposal under **Bookings → Booking suggestions** and explicitly confirm. Only confirmation creates a booking. Optionally remember the mapping. Resolve an uncertain server write using the original idempotency key, not another booking.
5. Expand history under More to clear completed notices; revoke notification access at any time.

The comdirect profile is provisional. Additional banks using supported EUR formats can be configured without an APK update; other formats may require development. No unattended booking, bank API access or historical scan. Profiles and mappings are encrypted on-device and are not part of finance backups.

## Features

- **Offline-first** accounts, bookings, payees, categories, transfers and recurring transactions.
- **Financisto compatibility:** inspect/import `.backup` files; export bookings and locally available scheduled rules without an extra export toggle.
- **Data recovery:** full application JSON backup/restore, plus on-device backup options. JSON is the lossless format for FieLanzen-specific data.
- **Optional server mode:** explicitly confirm the connection before switching; return to local storage without copying server entries into it.
- **Lists and reports:** search, sorting, 30/50/100 default items and load-more controls. Server searches operate on loaded API pages until more are fetched.
- **Android protection:** optional device biometrics/credential lock, Android Keystore for server credentials and native safe-area handling.

## Build a debug APK on Debian/Ubuntu

Use Node.js 22+, Java 21 and an Android SDK, or let the VM script install missing build tools. From the repository root:

```bash
bash scripts/build-android-vm.sh
```

Expected output: `release/FieLanzen-Offline-0.2.0-debug.apk` (after a successful build). The script does not publish anything to GitHub or update the dashboard.

**Important:** Make an external JSON backup before updating an installed app. Android updates require the **same signing key** and package ID. Do not uninstall the app or clear its data to work around a signature mismatch. See [German VM instructions](ANLEITUNG-ANDROID-DEBIAN.txt) and [installation guide](docs/INSTALLATION.en.md).

## Development and verification

```bash
npm install
npm run build
npx tsc -p tsconfig.preview.json
node --test tests/alpha26-full-backup.test.mjs tests/alpha27-display-lock.test.mjs tests/alpha28-home-search-safearea.test.mjs
```

The focused source checks do not replace a complete Android APK build and a real-device test. Historical regression tests include outdated expectations; their failures must be reviewed separately.

## Separate projects, separate versions

| Android application (this repository) | [Dashboard](https://github.com/renfie/financisto-dashboard) |
| --- | --- |
| Capacitor, SQLite, local backups, Android UI & Mobile API client | Docker web app, server APIs, database and deployment scripts |
| Android versions `0.1.0-alpha.*` | Dashboard versions `1.9.*` |
| Android code changes live **here** | Server changes live **there** |

## Documentation

- [German README / Deutsche Projektübersicht](README.de.md)
- [English development notes](docs/DEVELOPMENT.en.md) · [Deutsch](docs/ENTWICKLUNG.md)
- [English security and privacy](docs/SECURITY.en.md) · [Deutsch](docs/SICHERHEIT.md)
- [Version history (EN)](CHANGELOG-OFFLINE.en.md) · [Version history (DE)](CHANGELOG-OFFLINE.md)
- [Current Dashboard Mobile API documentation](https://github.com/renfie/financisto-dashboard/tree/develop/package/docs)
- [Installation](docs/INSTALLATION.en.md) · [Deutsch](docs/INSTALLATION.de.md)
- [Signed releases](docs/RELEASES.en.md) · [Deutsch](docs/RELEASES.de.md)

## Privacy, license and attribution

Never commit real financial exports, databases, `.env` secrets, API keys, client certificates, signing keys or personally identifiable screenshots. Financisto and JSON exports are **not necessarily encrypted** even when the app-lock option is enabled. Sample URLs use `example.org`.

**Copyright (C) 2026 René Fieler (RenFie).** Original project components are licensed under [GPL-2.0-only](LICENSE). SPDX and copyright headers identify original source files. Preserve these notices and the GPL text when redistributing, and follow GPLv2 requirements for modified and binary distributions. See [NOTICE.md](NOTICE.md) for attribution. This is **not** an official Financisto release, fork or continuation. Source publication does not imply a Play Store-ready or fully tested APK.

## Automatic APK builds and signed GitHub releases

Every push to `main` without a **new version** builds a **debug test APK**. When the Android app version in `package.json` increases on `main` (e.g. 0.2.0 → 0.2.1), GitHub Actions **automatically** builds, tests, signs and publishes the new prerelease APK + SHA256 checksum under [Releases](https://github.com/renfie/fielanzen-android-offline/releases). The matching Git tag is created by the workflow. **No personal token, Linux VM or separate approval click is needed** for version-bumped releases. A manual "Run workflow → Publish signed prerelease" option also remains available; it won't create a duplicate release for the same version. The signing keystore and credentials remain in protected GitHub Secrets and in the owner's independent offline backup.

[Release guide (English)](docs/RELEASES.en.md) · [Deutsche Release-Anleitung](docs/RELEASES.de.md).

**Visible author notice:** Settings → GPLv2 shows **Copyright © 2026 René Fieler (RenFie)** in both local and server modes.

**License in the app:** Under **Mehr → GPLv2 · Rechte & Pflichten**, both local and dashboard-server modes show the rights and distribution obligations directly. The full GPL v2 text, warranty notice and third-party notices remain bundled offline under **Volltext**.

**Safe area:** Android uses a single native window-insets handler for status bar, display cutout, bottom navigation and on-screen keyboard (no conflicting Capacitor/CSS padding). Web/PWA continues to use CSS safe-area insets. Real-device verification is still required.

## Current functionality: version 0.2.0

- **Shared UI, isolated data:** Overview and booking screens look and work consistently in offline and server modes. Local SQLite records are never merged with Dashboard data.
- **History:** Month comparisons, account/category/currency filters, SVG bars and category donuts. Server mode obtains complete monthly figures from `GET /api/mobile/v1/reports/monthly` when `monthly_reports: true`; partially loaded booking pages are never treated as complete reports.
- **Recurring rules:** Server rules are retrieved and changed only when `recurring_rules: true` and the API permissions permit it. Offline rules remain independent.
- **Reconciliation:** Available inside Android with `account_reconciliation: true`, a write-enabled key and `finance_mode=web`. The server alone persists adjustments. Ambiguous writes require manual replay with the exact original payload and UUID.
- **Payees and categories:** Keyboard-aware suggestions. Server booking search operates on loaded pages and can fetch older pages explicitly.

**Verification:** Alpha 37 passed GitHub Actions tests and an APK build. Real-device verification remains a separate requirement. Current API contracts are maintained in [the Dashboard project](https://github.com/renfie/financisto-dashboard/tree/develop/package/docs), and historical changes are in the [change logs](CHANGELOG-OFFLINE.en.md).

## Version 0.2.0 – regular release

Signed APK, SHA256 checksum and substantive bilingual [release notes](docs/releases/v0.2.0.md) are now published for the regular 0.2.0 version. Older alpha versions remain in GitHub as historic test prereleases. A matching signing certificate is required for in-place upgrades; real-device testing is still recommended.

## Appearance in local and server mode (0.2.2)

**More → Appearance → Color scheme** now works in **both local mode and Dashboard server mode**. Choose **System (automatic)**, **Light**, or **Dark**. One existing device-local preference applies to both modes; changing the data source does not reset it and no Dashboard API write is involved.

See the [full bilingual v0.2.2 release notes](docs/releases/v0.2.2.md) for signing, installation and SHA256 details.

## Data-source switch and screen-capture controls (0.2.3)

The switch from Dashboard server to local finances has moved exclusively to **More → Settings → Change data source**. A confirmation is required and unresolved server writes block switching. The former prominent overview shortcut has been removed.

**More → Settings → Screen captures** offers **Block** or **Allow** on native Android, sharing one private device preference across both modes. Secure-window capture blocking is applied at startup and when the setting changes. Allowing screenshots requires an explicit warning confirmation; recent-apps previews remain protected on supported Android versions.

See the [full bilingual v0.2.3 release notes](docs/releases/v0.2.3.md). Finance records, backups and the server API remain unchanged.

## Transaction notes in booking lists (0.2.4)

Transaction cards now show a **“Notiz: …”** preview directly below the date/category without opening details. It works in **Overview → Bookings** and **Bookings** in both local SQLite and authenticated Dashboard server mode, matching the mobile Dashboard web page. Blank notes do not add a row; long notes are clamped to two lines in compact lists, and the complete text stays available in expanded details. It reuses existing local and Mobile API `note` data with no extra network calls, database changes or finance data migration.

See the [full bilingual v0.2.4 release notes](docs/releases/v0.2.4.md), including upgrade and SHA256 instructions.

## Creating Dashboard server master data (0.2.5)

Under **More → Settings**, users with appropriate permissions can now **create accounts, categories including children, and payees** on the connected Dashboard server. Account creation is admin-only and starts at zero balance; editors can create categories and payees. All writes use the encrypted pending UUID workflow and never touch local SQLite finance records.

**Server prerequisite:** The running Dashboard must have the Mobile API from **1.9.62-dev.5** or a later implementation advertising **`master_data_write`**. Without it, the app continues to show read-only master-data lists and does not submit unsupported operations. Upgrading the Android APK does not automatically deploy the server extension. See [bilingual v0.2.5 release notes](docs/releases/v0.2.5.md).

## App lock grace period and retained forms (0.2.6)

Under **More → Settings → App lock → Automatically lock after**, select immediately, 30 seconds, 1, 2, 5, 10 or 15 minutes (default: 2 minutes). This private device setting applies to local and Dashboard server modes. The finance view is covered in the background. Returning within the grace period does not require another fingerprint; after expiry or manual lock, Android authentication is required. An open booking form retains its input even after reauthentication while the same WebView remains alive. Drafts are not written to storage or the server; a cold start requires authentication and unsaved input may be lost if Android terminates the app. See [bilingual release notes](docs/releases/v0.2.6.md).

## German / English interface (0.2.8)

**More → Settings → Language** offers **System default (automatic)**, **Deutsch** and **English**. This device-only preference applies to local and dashboard server modes, including offline use. The existing dashboard translation catalog was reused as a read-only baseline and extended for Android. Menus, forms, reports, labels and security confirmations are localized; user data, API fields, confirmation keywords and storage formats remain unchanged. Android system dialogs, server messages and some technical texts may retain their original language.

Changing language re-renders the UI without restarting the WebView, reconnecting to SQLite or requesting a new fingerprint. Startup checks connection consistency and reuses an existing connection where possible. App lock remains active on a cold startup.

**Upgrade note:** Version 0.2.7 was superseded by 0.2.8 due to a SQLite connection error. If the older version cannot start, force-stop and reopen it or install 0.2.8 over it. Do not uninstall or clear app data. Create an external JSON backup before updating when possible.

[Bilingual 0.2.8 release notes](docs/releases/v0.2.8.md)

## Edit and delete server master data (0.2.9)

Under **More → Settings → Accounts / Categories / Payees**, administrators can rename or delete server accounts and authorized admins/editors can rename or delete server categories and payees. This matches the web dashboard's title-edit behavior. Currency, balances, category structure and existing references are not edited. Deletion requires explicit confirmation and the server must reject referenced records (including recurring rules and child categories); no cascade deletion of transactions. Local management remains independent. Open management sections stay open after refresh. Requires the dashboard's `features.master_data_edit_delete: true` and per-item `revision`; older API versions still work with their existing read/create functions. PUT sends `{"title":"New name"}`, DELETE sends `{}`, both with If-Match and Idempotency-Key. No automatic new UUID after an uncertain outcome. See [bilingual notes](docs/releases/v0.2.9.md).

## Compact master-data management (0.2.10)

Under **More → Settings → Accounts / Categories / Payees**, all three lists offer a search field in local and server mode. Search covers names and IDs; server categories also match their parent name and type. Creation actions are above the lists, including long lists of payees. Edit and delete icons have consistent 44px touch targets and accessible labels; local deletion uses the existing reference checks, server deletion uses the existing permissions and revision checks. Creation confirmations now use actual line breaks in German and English. Existing dashboard APIs and finance data formats are unchanged. See [bilingual notes](docs/releases/v0.2.10.md).

## Server bookings and definitive rejections (0.2.11)

Editing an individual booking generated by or matched to a recurring rule sends only `PUT /api/mobile/v1/bookings/{id}` with the current booking revision and UUID. It does not modify the rule. Whether the change is accepted depends on the server Mobile API: older Dashboard versions can still return HTTP 409 directing users to the web interface. Supporting this edit server-side requires a separate Dashboard update and deployment.

A definitive JSON rejection (HTTP 400/401/403/404/409/412/422/428) on the first attempt of a booking write clears the encrypted pending intent and exposes the specific server error. Network/TLS failures, timeouts, rate limits, 5xx, ambiguous replies and rejection of an already pending retry retain the safety lock. The original intent can be checked again only with the same UUID or manually cleared after verifying the Dashboard. A successful HTTP response must also contain the matching booking receipt. Accounts, local data, backups and the recurring-rule API are unchanged. [Release notes](docs/releases/v0.2.11.md).

## Categories and subcategories (0.2.13)

In server mode, the scrollable category picker displays the full hierarchy, for example **Shopping / Groceries** or **Shopping / Household items**. Searching for “Shopping” finds the parent and all of its descendants; searching for “Groceries” also works directly. Each category is individually selectable. If the same leaf name occurs under different parents, explicitly select the intended category. Recently booked categories show their full paths. This applies to new and edited bookings and recurring rules without changing stored category IDs. The existing flat local category structure remains unchanged in standalone offline mode. [Release notes](docs/releases/v0.2.13.md).

## Complete booking pickers (0.2.12)

Tap **Bookings** in the bottom navigation again to return to the top and the new-booking action without resetting filters or loaded pages. In booking and rule dialogs, the arrow beside each category/payee field opens the complete scrollable list without the soft keyboard. Up to five recently booked entries appear first, followed by every other entry alphabetically. Typing searches the complete list, not just the visible rows. An unambiguous exact category name is selected automatically; choose partial matches deliberately. New payees and explicit local category creation remain available. Remote recency uses loaded bookings; choices are exclusively the master data supplied by the server. [Release notes](docs/releases/v0.2.12.md).
