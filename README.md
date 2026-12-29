# FieLanzen Offline · Android

**English** | [Deutsch](README.de.md)

<p align="center">
  <img src="public/sea-wolves-logo.webp" alt="FieLanzen wolf logo" width="155">
</p>

<p align="center"><strong>A standalone Android personal-finance app — local or connected to the finance dashboard.</strong></p>

**Current version:** [0.2.16](https://github.com/renfie/fielanzen-android-offline/releases/tag/v0.2.16) · **Android package ID:** `de.fielanzen.offline`

**[Download the signed APK](https://github.com/renfie/fielanzen-android-offline/releases/latest)** · [Change log](CHANGELOG-OFFLINE.en.md) · [Release notes](docs/releases/v0.2.16.md)

FieLanzen Offline is a standalone Android application built with **TypeScript, Capacitor and SQLite**. Manage personal finances without a server or optionally connect to the Mobile API of the separately developed [finance dashboard](https://github.com/renfie/financisto-dashboard). Both data sources remain strictly separate; there is no automatic synchronization or merging.

## What's new in the current release

- **International currencies:** Local accounts with their own currency and decimal precision; totals are separated by currency. Existing EUR data is unchanged.
- Configure currency, additional currency aliases and number format per bank profile; supported new banks do not need an app update.
- Booking proposals work with matching accounts in local and dashboard modes. No automatic conversion or booking.
- Foreign-currency backups use JSON schema 5. EUR backups remain compatible.

[Full release notes](docs/releases/v0.2.16.md) · [Complete change log](CHANGELOG-OFFLINE.en.md)

## Features

- **Offline mode:** Accounts, bookings, categories, payees, transfers and recurring bookings.
- **Optional server mode:** Connect to the finance dashboard using a personal device API key. Bookings, master data, recurring rules and account reconciliation depend on API capabilities and user permissions.
- **Booking entry:** Searchable, fully scrollable category and payee lists with recently used items; full category hierarchies and subcategories in server mode. Booking notes appear in the list.
- **Master data management:** Search, create, edit and delete accounts, categories and payees, subject to the active data source and permissions.
- **Reports:** Account balances, booking history, monthly comparisons, filters and charts. Complete server-side monthly reports require the relevant API capability; booking searches initially cover loaded pages.
- **Bank notifications:** Configurable bank profiles, account, payee and category mappings, and manually confirmed booking proposals.
- **Financisto compatibility:** Inspect and import `.backup` files; export bookings and locally available scheduled rules.
- **Data recovery:** Complete FieLanzen JSON backup and restore, plus native backup options.
- **Appearance and protection:** German and English, system/light/dark modes, optional biometric app lock with adjustable lock timeout, screen-capture protection and Android Keystore.

## Preview

> Illustrative views using fictional data, not real screenshots or account details. The current interface may differ.

| Overview | Bookings | New booking |
| :---: | :---: | :---: |
| <img src="assets/demo/overview.svg" alt="Android overview with fictional account balances" width="255"> | <img src="assets/demo/bookings.svg" alt="Searchable booking list" width="255"> | <img src="assets/demo/new-booking.svg" alt="New booking form" width="255"> |

## Installation and updates

1. Download the latest signed APK and SHA256 checksum from [GitHub Releases](https://github.com/renfie/fielanzen-android-offline/releases).
2. Before updating, create a complete JSON backup outside the app.
3. Install the APK, or install it over the existing app to update. Package identity and signing certificate must match. Do not uninstall or clear app data to bypass a signing mismatch.

[Detailed installation guide](docs/INSTALLATION.en.md)

## Set up bank notifications

1. Open **More → Bank notifications → Open Android access** and explicitly grant notification access.
2. Review a predefined bank profile or select **+ Add bank**. Choose an installed app or enter its exact package name. Configure transaction, income, expense and payee marker phrases and currency (ISO code), decimal places, currency aliases and number format.
3. Check sample message text without saving a booking, save the profile, then enable it.
4. Under **Accounts & mapping rules**, optionally configure a unique default account and payee/category mappings for each profile.
5. Review and confirm new proposals under **Bookings → Booking suggestions**. You can remember the mapping for subsequent notifications.
6. Clear completed notifications in the history or revoke Android access at any time.

The comdirect profile is provisional. Additional banks and currencies using supported number formats can be configured without an app update. Each bank profile has one currency. Amounts require an explicit currency token and matching precision; review unclear notifications manually. There is no unattended booking, access to bank APIs or historical notification scan. Profiles and mappings are stored encrypted on-device and are not part of finance backups.

## Offline currencies

Select a currency when creating an account; existing account currencies are fixed. Reports and totals are separated by currency. Cross-currency transfers are not supported. Standalone Financisto export supports multiple currencies; original-template export is EUR-only. JSON backups with foreign currencies require this app version or later.

## Connect to the finance dashboard

- Create a personal device API key in the finance dashboard and enter the server address and key in the app settings.
- Verify the connection and explicitly confirm the switch to server mode. Permissions and available API capabilities determine which actions are allowed.
- Resolve uncertain server writes first. Retry an existing request only with the same UUID; check the actual booking before sending a new request.

The finance dashboard is a separate project. An Android update changes neither the dashboard server nor its API.

[Finance dashboard Mobile API documentation](https://github.com/renfie/financisto-dashboard/tree/develop/package/docs)

## Development

A local Android build requires Node.js 22+, Java 21 and an Android SDK. On Debian/Ubuntu, the VM script can install missing build tools:

```bash
bash scripts/build-android-vm.sh
```

The debug APK is written to `release/FieLanzen-Offline-<Version>-debug.apk`. The script publishes nothing to GitHub and does not change the finance dashboard. Debug and release signing certificates may differ.

Build the source and run selected regression tests:

```bash
npm install
npm run build
npx tsc -p tsconfig.preview.json
node --test tests/bank-notice-diagnosis.test.mjs tests/release-version.test.mjs
```

The complete checks are defined in the [Android build workflow](.github/workflows/android-apk.yml). Automated checks and APK builds do not replace real-device testing.

## Documentation

| Topic | Document |
| --- | --- |
| Installation | [English](docs/INSTALLATION.en.md) · [Deutsch](docs/INSTALLATION.de.md) |
| Development | [English](docs/DEVELOPMENT.en.md) · [Deutsch](docs/ENTWICKLUNG.md) |
| Security and privacy | [English](docs/SECURITY.en.md) · [Deutsch](docs/SICHERHEIT.md) |
| Signed releases | [English](docs/RELEASES.en.md) · [Deutsch](docs/RELEASES.de.md) |
| Complete change log | [English](CHANGELOG-OFFLINE.en.md) · [Deutsch](CHANGELOG-OFFLINE.md) |
| All published versions | [GitHub Releases](https://github.com/renfie/fielanzen-android-offline/releases) |

GitHub Actions builds a debug test APK for changes to `main` without a version bump. Increasing the version in `package.json` triggers a regular signed release with a SHA256 checksum and release notes after successful tests and signature verification. The signing key remains in protected GitHub Secrets and in the project owner's independent backup.

## Privacy and license

Never publish real financial exports, databases, API keys, client certificates, signing keys, populated `.env` files or identifying screenshots. JSON and Financisto exports are not automatically encrypted, even if app lock is enabled.

**Copyright © 2026 René Fieler (RenFie).** Original project components are licensed under [GNU GPL v2 only (GPL-2.0-only)](LICENSE). Preserve copyright and SPDX notices when redistributing original files. Third-party notices: [NOTICE.md](NOTICE.md). The full license is also available offline under **More → GPLv2**.

FieLanzen Offline is not an official Financisto release or continuation.
