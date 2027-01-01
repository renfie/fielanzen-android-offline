# FieLanzen Offline · Change log

[Deutsch](CHANGELOG-OFFLINE.md) | **English**

## 0.2.18 (1 January 2027) – Theme-aware system bars

- Native status and navigation bars follow the selected light, dark or system theme, updating background and icon contrast together.
- Apply appearance on theme changes, app startup and resume; automatic mode responds to Android system appearance.
- Existing safe-area, keyboard and security behavior remains intact. No financial data or dashboard changes. VersionCode 21800; [release notes](docs/releases/v0.2.18.md).

## 0.2.17 (31 December 2026) – Android status bar

- Explicitly show the Android status bar at startup and when returning to the app; resolve conflicting icon styles between Capacitor and Android.
- Consistent light native background with dark status icons, including Android 15/16 edge-to-edge; display cutout, keyboard and navigation insets remain intact.
- No changes to financial data, bank profiles or the finance dashboard. VersionCode 21700; [release notes](docs/releases/v0.2.17.md).

## 0.2.16 (29 December 2026) – International currencies

- Local accounts with fixed currency and decimal precision; separate totals, reports, bookings and CSV exports. No exchange-rate conversion.
- Configurable bank profile currencies, aliases and number formats. Suggestions use only matching accounts in both modes.
- Existing EUR data preserved; foreign-currency JSON backups use schema 5. Standalone Financisto supports multiple currencies; original templates remain EUR-only.
- No finance dashboard changes. VersionCode 21600; [release notes](docs/releases/v0.2.16.md).

## 0.2.15 (29 December 2026) – Bank notification fix
- Recognize amounts with “Euro”, EUR or € even before sentence punctuation; recognize “Geldausgang” as an expense.
- Update unchanged legacy default phrases when loaded; preserve custom phrases, stored mappings and notification opt-in.
- Explain missing amounts, direction and mappings more clearly. No guessing payee/category; bookings still require confirmation.
- EUR accounts only; other currencies are not prefilled as EUR. No finance data, dashboard or API changes. VersionCode 21500; [release notes](docs/releases/v0.2.15.md).

## 0.2.14 (24 December 2026) – Bank notifications
- Configurable bank profiles by Android package, transaction/direction phrases, payee markers and EUR amount format; local dry-run format check. No APK update required for additional compatible banks.
- Prefill and explicitly confirm proposals into the active source; duplicate warnings, unresolved-write lock and existing server idempotency.
- Remove fictitious test data during upgrade; preserve real mappings, clear completed history separately.
- More prominent account balances; no dashboard change. VersionCode 21400; [Release Notes](docs/releases/v0.2.14.md).

## 0.2.13 (23 December 2026) – Subcategories in booking pickers
- Display full server category paths (e.g. Shopping / Groceries) rather than isolated names, including deeper nested categories.
- Search by parent, leaf or complete path; each parent and descendant remains separately selectable, and ambiguous names require explicit selection.
- Recently used categories, alphabetical list and existing selections when editing show full paths. Applies to server bookings and recurring rules.
- Category IDs and booking-kind validation unchanged; no Dashboard, API, SQLite or backup changes. The flat local category structure remains unchanged. Version 0.2.13, versionCode 21300; [release notes](docs/releases/v0.2.13.md).

## 0.2.12 (23 December 2026) – Complete booking pickers and navigation
- Tap Bookings again in the bottom navigation to return to the page heading and new-booking action; preserve filters, search and loaded pages.
- Scrollable full category/payee lists in local and server booking and rule dialogs, without the previous 7/8-item cap. Search covers all entries.
- Separate 44px browse arrow opens the list without the keyboard; compact keyboard-aware suggestions when typing.
- Up to five recently booked categories/payees first, remaining entries alphabetically and without duplicates. Remote recency uses loaded bookings; all loaded master data are selectable.
- Unambiguous exact category text is selected automatically; partial matches require a selection. New payees and explicit local category creation remain available.
- Dashboard, database schema and backup formats unchanged. Version 0.2.12, versionCode 21200; [release notes](docs/releases/v0.2.12.md).

## 0.2.11 (17 December 2026) – Definitive server booking rejections
- Explain individual booking edits for recurring or rule-matched transactions; use only the booking API, never modify the rule.
- Display the specific JSON server error for bookings, especially HTTP 409 instead of incorrectly assuming a stale revision.
- Clear encrypted pending intent after a definitive 4xx JSON rejection of the first booking attempt; ambiguous outcomes and rejected retries retain the lock and original UUID.
- Check HTTP 2xx booking receipt for a matching ID and save/delete status; otherwise keep the intent pending.
- Older Dashboard versions may still reject edits of recurring bookings; enabling them requires a separate Dashboard update. Dashboard, SQLite and backup formats unchanged.
- Pin the glob build dependency of rimraf 6.1.5 to compatible, available version 15.0.5 (15.0.6 returned HTTP 404).
- Regular version 0.2.11, versionCode 21100; [release notes](docs/releases/v0.2.11.md).

## 0.2.10 (14 December 2026) – Compact master-data lists and search
- Consistent edit/delete icons with 44px touch targets and non-wrapping actions in local and Dashboard modes.
- Search accounts, categories and payees by name or ID; server categories also match parent name and type. Server filters retained during settings refresh.
- Create actions above each master-data list; no scrolling to the bottom.
- Creation confirmation uses actual line breaks instead of visible escape sequences; bilingual deletion confirmations with existing reference and permission checks.
- Dashboard, schema and backup formats unchanged. Version 0.2.10, versionCode 21000; [release notes](docs/releases/v0.2.10.md).

## 0.2.9 (14 December 2026) – Edit and delete server master data
- Rename and explicitly confirm deletion of accounts, categories and payees under More → Settings. Accounts: admins only; categories/payees: admins and editors.
- Rename only, as on the dashboard. Currency, balances and hierarchies are preserved. Server must protect referenced records; no transaction cascade deletion.
- Separate master_data_edit_delete capability and item revision, If-Match and encrypted UUID pending requests. Older servers retain existing features.
- Management sections remain open after refresh; German and English dialogs.
- Dashboard, local financial data and backup format unchanged. Version 0.2.9, versionCode 20900; [release notes](docs/releases/v0.2.9.md).

## 0.2.8 (13 December 2026) – German / English interface and reliable language switching
- Language choice under **More → Settings → Language**: system default, Deutsch or English. Device-level preference for both modes, including offline use.
- Reuse the dashboard translation catalog read-only and extend it for Android menus, transaction forms, reports, settings, security and backup dialogs.
- Static build localization; account/category/payee names, notes, API fields and confirmation keywords remain unchanged. App-owned biometric prompt text follows the language; system, server and some technical messages may retain their original language.
- Switch languages without WebView restart, reopening the database or reauthentication. Update lock timeout labels immediately.
- Check native SQLite connection consistency, reuse existing connections and prevent concurrent initialization.
- Supersedes faulty intermediate version 0.2.7 (duplicate SQLite connection on language switch). Finance data, schema, backups and dashboard unchanged.
- Regular version 0.2.8, versionCode 20800; [release notes](docs/releases/v0.2.8.md).

## 0.2.6 (13 December 2026) – App lock grace period and retained forms
- Configurable background lock delay: immediate, 30 seconds, 1, 2, 5, 10 or 15 minutes; default 2 minutes, native private preference shared by both modes.
- Finance UI covered in the background; no new fingerprint within the grace period. Authentication after expiry or manual lock.
- Open forms remain in memory even after authentication; no automatic draft persistence or upload. Android process termination may lose unsaved input.
- No competing automatic refresh while a dialog is open. Dashboard, API, SQLite schema and backup formats unchanged.
- Regular version 0.2.6, versionCode 20600; [release notes](docs/releases/v0.2.6.md).

## 0.2.5 (2026-12-13) – Create server accounts, categories and payees
- Add **More → Settings** actions to create Dashboard server accounts, income/expense categories including children, and standalone payees.
- Admin-only account creation; authorized editors/admins may create categories and payees. Capability `master_data_write` gates features safely on older servers.
- New accounts start at zero balance and require a configured server currency. Creation forms validate and confirm before writing; server lists reload after acknowledged success.
- Encrypted pending requests use stable UUID idempotency keys; definitive HTTP rejections allow correcting the request. Local SQLite records, backups and exports are unchanged.
- **Backend dependency:** Deploy Dashboard Mobile API `1.9.62-dev.5` or later advertising `master_data_write` to the actual running server before use.
- Stable signed Android **0.2.5**, `versionCode` **20500**, full [bilingual release notes](docs/releases/v0.2.5.md) and SHA256.

## 0.2.4 (2026-12-12) – Show notes directly in transaction lists
- Show an inline **“Notiz: …”** preview beneath date/category on collapsed booking cards, matching the mobile Finanzdashboard website.
- Applies to both **Overview → Bookings** and **Bookings**, in both **local SQLite** and **Dashboard server** mode through the shared card renderer.
- Display up to two preview lines for long notes with the complete value still available in expanded details; do not render empty rows for blank notes.
- Improve small-screen wrapping and dark-mode contrast; escape note contents to prevent HTML/script injection.
- Existing Mobile API `note` field; no extra server requests, financial data, schema, backup or API changes.
- Regular signed **0.2.4**, Android `versionCode` **20400**, unchanged app identity/signature, complete [bilingual notes](docs/releases/v0.2.4.md) and SHA256.

## 0.2.3 (2026-12-07) – Confirm source switching and control screenshots
- Remove the one-tap server-to-local shortcut from the overview banner; provide the switch under **More → Settings → Change data source** only.
- Require explicit confirmation before switching. Block switching with unresolved server writes and report native mode-change failures; do not merge finance data.
- Add native **More → Settings → Screen captures** control with **Block** and **Allow** choices shared across both modes, saved privately on the device. Granting screenshot access requires an explicit security warning confirmation.
- Use Android `FLAG_SECURE` immediately and on startup. Preserve the existing effective app-lock default for existing installs and disable Android 13+ recent-apps previews.
- No changes to financial data, backups, Dashboard Mobile API, or existing write protections.
- Regular signed **0.2.3** release, `versionCode` **20300**, existing package/signature, complete [bilingual notes](docs/releases/v0.2.3.md) and SHA256.

## 0.2.2 (2026-12-07) – Appearance settings in Dashboard server mode
- Add **More → Appearance → Color scheme** to the Dashboard server settings, offering **System (automatic)**, **Light**, and **Dark**.
- Both local and server screens share one preference component and the existing device-local `AppSettings.theme` value. Switching data sources preserves the selected theme; there is no Dashboard API write.
- No changes to finances, existing bookings, balances, recurring rules, historical views, local SQLite data, backups, or pending-write safeguards.
- Signed standard update **0.2.2**, native `versionCode` **20200** (previously **20100**) with unchanged package/signature. Full bilingual [release notes](docs/releases/v0.2.2.md) and SHA256.

## 0.2.1 (2026-11-26) – Hotfix: deleting server bookings
- Booking DELETE requests always send a valid empty JSON object when encrypted legacy pending data was null, matching the Dashboard Flask API. The original UUID, revision, request target and stored pending intent remain unchanged.
- Deletion of recurring server rules preserves its mandatory `confirm_title` payload.
- Display detailed safe server error reasons and the exact target endpoint for a pending operation.
- Require explicit verification and confirmation before re-sending a stored DELETE with the same idempotency key. Never silently retry a write with unknown outcome.
- Stable 0.2.1 maintenance release with the same application ID, release signing identity and financial data formats. Android versionCode 20100 (previously 20000).

## 0.2.0 (2026-11-26) – First regular Android release
- Consolidate alphas 32–37 into regular version 0.2.0: unified UI, month comparisons, SVG history, server recurring rules and native balance reconciliation.
- Signed APK is published **without the prerelease flag**, with detailed bilingual [release notes](docs/releases/v0.2.0.md), SHA256 checksum and tagged source.
- Increase native versionCode from 36 to 20000 while preserving the package ID, signing configuration, financial data, backups and Mobile API semantics.
- Backfill historic alpha release descriptions while keeping their original tags and prerelease status.
- Automated tests and signed APK build run before publication; on-device testing is still recommended.

## 0.1.0-alpha.37 (2026-11-26) – Native Dashboard account reconciliation (main)
- **Documentation cleanup:** Removed obsolete milestone checklists, historical Mobile API handoffs, and superseded planning files from `docs/`. Refreshed README, development, installation, security and release guidance without changing the app version or finance data.
- Use the existing local-style balance reconciliation form inside Android server mode; remove the link to the web Dashboard. Local SQLite finances and the offline reconciliation routine remain unchanged.
- Require `account_reconciliation: true` together with an authorized write-enabled web-finance session; only eligible active accounts can be selected.
- Signed current and actual balances support 0–3 decimal places. The client previews the delta; the server alone calculates and persists the adjustment.
- Persist the exact request and UUID securely before POST; on unclear replies allow only an explicit identical UUID replay. HTTP 409 refreshes the authoritative balance and requires fresh confirmation.
- Refresh server account, booking and active monthly reports after success. No changes to backup formats, financial schemas or server-write semantics; Alpha 32–37 merged to `main` with the signed-prerelease workflow. Obsolete milestone docs removed from the working tree; history remains accessible in Git. Physical-device testing is still pending.

## 0.1.0-alpha.36 (2026-11-26) – Fix history charts in Android WebView (developer)
- Replace invisible CSS `conic-gradient` category charts with native SVG donut arcs; the app CSP blocks inline `style` attributes.
- Monthly income/expense bars now use proportional SVG rectangles without forbidden inline width styles.
- Improve category legend color swatches, alignment and mobile spacing while retaining all category rows.
- Preserve the strict CSP (no `unsafe-inline`), offline operation, data isolation, backups and Mobile API semantics. On-device visual verification still pending.

## 0.1.0-alpha.35 (2026-11-26) – Historical analysis replaces monthly tab (developer)
- Rename **Monat** to **Historie** and introduce the same historical layout in local and server modes: period KPIs, monthly income/expense bars, and expense/income category donut charts.
- Filter by 2–36 months, account, category and currency. Local figures come exclusively from on-device SQLite.
- Server history and homepage comparisons use authenticated, fully aggregated `/api/mobile/v1/reports/monthly` when `features.monthly_reports: true` is advertised; never mistake partial bookings for full reports.
- The highest individual income/expense highlights in server mode require a backwards-compatible optional `highlights` API extension. Until then, the UI explicitly marks them unavailable; the local mode derives them from the complete local ledger.
- No changes to database schemas, backup formats or server write APIs. Developer debug build only, pending on-device verification.

## 0.1.0-alpha.34 (2026-11-26) – Month comparison, account display and honest partial-trend handling (developer)
- Both home screens share month A/B selection with currency, account and category filters plus comparable income/expense bars.
- Server account list prioritizes active accounts with balances, identifies inactive accounts, and links to Dashboard reconciliation without creating unauthorized or inconsistent API writes.
- Server 12-month trend avoids fabricated zero months and full bars for missing history; partially loaded figures are labelled as provisional and historical API pages can be loaded on explicit request.
- Currency filtering prevents mixing monetary units in server reports. No change to finance databases, API mutations, backups or Dashboard deployment.
- An authenticated server-side monthly summary API is still needed for instant full-history reports; physical-device validation is pending.

## 0.1.0-alpha.33 (2026-11-26) – Keyboard-aware payee and category selection (developer)
- Shared compact, searchable suggestions for **local and server bookings and recurring-rule editors**.
- As in the Dashboard mobile website, lists position themselves above or below each input using the visible viewport with the Android software keyboard. Roughly four rows remain visible at once; additional matches can scroll.
- Suggestions prioritize frequently used names, then prefix matches when typing; existing selections can be replaced easily.
- New payee names remain free text. Categories continue to require explicit selection; local category creation remains available. Local and server financial data are kept separate.
- No changes to Dashboard, API write semantics, finance storage or backups. Debug-test developer build only; on-device verification remains pending.

## 0.1.0-alpha.32 (2026-11-26) – Unified UI and server recurring-rule preparation (developer)
- **Unified interface:** Local and server bookings share cards, colors, status tags, spacing, collapsible details and action sizes.
- **Server overview:** Matches the local section order for accounts, monthly summaries, booking search, filtering and sorting. Reports based on fetched API pages are marked as potentially incomplete.
- **Server recurring rules:** Android UI is prepared to view, create, edit, pause, select Manual/Automatic modes, confirm due postings, and archive rules. Local rules remain separate.
- **API dependency:** These controls stay disabled until the Dashboard exposes the full Mobile API with `features.recurring_rules: true`. The backend contract describes authorization, admin approval, `If-Match` and idempotency; these endpoints are not supplied by this Android change.
- **Safety and compatibility:** Existing permissions, pending-write protections and separate data sources remain intact. No local finance-data migration or changes to backup formats or the Dashboard.
- **Release status:** Developer branch only, debug test APK; no signed release on `main`. Real-device verification is still pending.

## 0.1.0-alpha.31 (2026-11-23) – Copyright and SPDX source headers
- Original TypeScript, Java, scripts, workflows and test sources now carry GPL-2.0-only SPDX and `Copyright (C) 2026 René Fieler (RenFie)` notices with syntax appropriate to each file. Generated code and third-party dependencies remain separately attributed.
- The full copyright holder name appears in Settings → GPLv2 and the offline license dialog in local and server modes. The GPLv2 license text remains unchanged.
- English/German READMEs and NOTICE files updated. Package ID, data schema, backups and Financisto export unchanged.
- A signed APK prerelease is requested automatically by the version bump.
- Removed an obsolete assistant-specific instruction from a historical test checklist; the current repository wording is provider-neutral.

The German change log contains the detailed historical alpha notes. The highlights below describe current version milestones rather than claiming all older tests pass.

## 0.1.0-alpha.30 (2026-11-23) – Android safe areas, GPLv2, automated signed releases
- One native Android content-root inset handler now covers status bar, display cutout, bottom navigation and the on-screen keyboard, avoiding duplicate Capacitor/CSS padding on Android 15/16. Browser/PWA continues to use CSS safe-area variables.
- GPLv2 user rights and redistribution obligations appear directly in Settings; the full GPL and attribution notices remain available offline.
- Updating the application version on GitHub `main` automatically initiates a signed prerelease build with SHA256. Ordinary commits still build test-only debug artifacts.
- Android application ID, personal financial storage and complete Financisto export are unchanged; the separate dashboard is untouched.
- Actual Galaxy S26 rendering and migration from an existing debug signature are not yet device-verified.

## 0.1.0-alpha.28
- Overview and booking list share the 30/50/100 default page size and sorting preferences.
- Both views have search and load-more controls; server search is limited to fetched API pages.
- Android status bar / cutout spacing uses native window insets, with CSS safe-area fallback.
- Existing backup and export functionality stays unchanged.

## 0.1.0-alpha.27
- Compact booking cards with expandable details, transaction badges and search-field alignment.
- Native optional app lock with Android biometrics or device credential.
- Shared booking list preferences.

## 0.1.0-alpha.26
- Complete Financisto export always includes locally stored recurring rules; no extra export toggle.
- Manual and automatic export paths use the same underlying rule inclusion policy.

## 0.1.0-alpha.25
- Adjusted scheduled Financisto records to the dashboard-compatible pattern and validated scheduled records in exported archives.

## 0.1.0-alpha.24
- Improved server-side account defaults and searchable payee/category input fields.

## 0.1.0-alpha.23
- Android Keystore IV handling corrected. The user must explicitly activate the server mode after a successful connection preview.

## Earlier alpha versions
- Offline accounts, SQLite persistence, JSON backup, Financisto import/export, recurring rules, reports, native Android bridge and optional Mobile API client.

See the [full German change log](CHANGELOG-OFFLINE.md) for earlier work.

## 0.1.0-alpha.29 (2026-11-23)
- GPLv2 full text and German rights/obligations summary available offline under More in both data modes; includes German and English attribution notices.
- GitHub Actions now builds a debug APK after each `main` push, and creates signed prereleases only from version tags with user-managed signing secrets.
- Android versionCode is derived from project alpha version; source and Financisto backup format remain unchanged.
