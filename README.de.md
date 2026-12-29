# FieLanzen Offline · Android

[English](README.md) | **Deutsch**

<p align="center">
  <img src="public/sea-wolves-logo.webp" alt="FieLanzen-Wolfslogo" width="155">
</p>

<p align="center"><strong>Eigenständige Android-Finanzverwaltung – lokal oder mit dem Finanzdashboard verbunden.</strong></p>

**Aktuelle Version:** [0.2.16](https://github.com/renfie/fielanzen-android-offline/releases/tag/v0.2.16) · **Android-Paketkennung:** `de.fielanzen.offline`

**[Signierte APK herunterladen](https://github.com/renfie/fielanzen-android-offline/releases/latest)** · [Änderungsverlauf](CHANGELOG-OFFLINE.md) · [Release Notes](docs/releases/v0.2.16.md)

FieLanzen Offline ist eine eigenständige Android-App auf Basis von **TypeScript, Capacitor und SQLite**. Sie verwaltet private Finanzen ohne Server oder nutzt bei Bedarf die Mobile-API des separat entwickelten [Finanzdashboards](https://github.com/renfie/financisto-dashboard). Beide Datenquellen bleiben vollständig getrennt; es gibt keine automatische Synchronisierung oder Zusammenführung.

## Neuerungen im aktuellen Release

- **Internationale Währungen:** Lokale Konten mit eigener Währung, passenden Nachkommastellen und getrennten Summen. Bestehende EUR-Daten bleiben unverändert.
- Bankprofile können Währung, zusätzliche Währungsbegriffe und Zahlenformat frei konfigurieren; neue Banken benötigen dafür kein Update.
- Buchungsvorschläge sind mit passenden Konten im lokalen und im Dashboard-Modus nutzbar. Es gibt keine automatische Umrechnung oder Buchung.
- Fremdwährungs-Backups nutzen JSON-Schema 5. EUR-Sicherungen bleiben kompatibel.

[Ausführliche Release Notes](docs/releases/v0.2.16.md) · [Vollständiger Änderungsverlauf](CHANGELOG-OFFLINE.md)

## Funktionen

- **Offline-Modus:** Konten, Buchungen, Kategorien, Empfänger, Umbuchungen und wiederkehrende Buchungen.
- **Optionaler Servermodus:** Zugriff auf das Finanzdashboard mit persönlichem Geräte-API-Schlüssel. Buchungen, Stammdaten, wiederkehrende Regeln und Kontostandsabgleich entsprechend den API-Funktionen und Benutzerrechten.
- **Buchungserfassung:** Durchsuchbare, vollständig scrollbare Kategorie- und Empfängerlisten mit zuletzt verwendeten Einträgen; im Servermodus auch vollständige Kategoriehierarchien und Unterkategorien. Buchungsnotizen sind in der Liste sichtbar.
- **Stammdatenverwaltung:** Konten, Kategorien und Empfänger suchen, anlegen, bearbeiten und löschen, soweit Datenquelle und Berechtigungen dies zulassen.
- **Auswertungen:** Kontostände, Buchungsverlauf, Monatsvergleiche, Filter und Diagramme. Serverseitige Vollmonatsberichte setzen die passende API-Funktion voraus; die Buchungssuche umfasst zunächst geladene Seiten.
- **Bankbenachrichtigungen:** Konfigurierbare Bankprofile, Kontozuordnung, Empfänger- und Kategorieregeln sowie manuell bestätigte Buchungsvorschläge.
- **Financisto-Kompatibilität:** `.backup`-Dateien prüfen und importieren; Buchungen und lokal vorhandene Terminregeln exportieren.
- **Datensicherung:** Vollständige FieLanzen-JSON-Sicherung und Wiederherstellung sowie native Sicherungsfunktionen.
- **Darstellung und Sicherheit:** Deutsch und Englisch, System-/Hell-/Dunkelmodus, optionale biometrische App-Sperre mit einstellbarer Sperrzeit, Bildschirmaufnahmeschutz und Android-Keystore.

## Einblicke

> Beispielansichten mit fiktiven Finanzdaten; keine echten Bildschirmfotos oder Kontodaten. Die aktuelle Oberfläche kann abweichen.

| Übersicht | Buchungen | Neue Buchung |
| :---: | :---: | :---: |
| <img src="assets/demo/overview.svg" alt="Android-Übersicht mit fiktiven Kontoständen" width="255"> | <img src="assets/demo/bookings.svg" alt="Durchsuchbare Buchungsliste" width="255"> | <img src="assets/demo/new-booking.svg" alt="Formular für eine neue Buchung" width="255"> |

## Installation und Aktualisierung

1. Die aktuelle signierte APK und die SHA256-Prüfsumme unter [GitHub Releases](https://github.com/renfie/fielanzen-android-offline/releases) herunterladen.
2. Vor einem Update eine vollständige JSON-Sicherung außerhalb der App erstellen.
3. APK installieren bzw. als Update über die vorhandene App installieren. Paketkennung und Signatur müssen übereinstimmen. Bei Signaturfehlern nicht die App deinstallieren oder ihre Daten löschen.

[Ausführliche Installationsanleitung](docs/INSTALLATION.de.md)

## Bankbenachrichtigungen einrichten

1. **Mehr → Bankbenachrichtigungen → Android-Zugriff öffnen** und den Benachrichtigungszugriff bewusst erlauben.
2. Vorkonfiguriertes Bankprofil prüfen oder **+ Bank hinzufügen** wählen. Installierte App auswählen oder den exakten Paketnamen eingeben. Transaktionsbegriffe, Einnahmen/Ausgaben, Empfänger-Marker und Währung (ISO-Code), Nachkommastellen, Währungsbegriffe und Zahlenformat anpassen.
3. Meldungsformat mit Beispieltext unverbindlich prüfen, Profil speichern und aktivieren.
4. Unter **Konten & Zuordnungsregeln** pro Profil optional ein eindeutiges Standardkonto und Empfänger-/Kategorieregeln hinterlegen.
5. Neue Meldungen unter **Buchungen → Buchungsvorschläge** prüfen und bestätigen. Dabei kann die Zuordnung für künftige Meldungen gespeichert werden.
6. Erledigte Meldungen im Verlauf löschen oder den Android-Zugriff jederzeit widerrufen.

Das comdirect-Profil ist vorläufig. Weitere Banken und Währungen mit unterstützten Zahlenformaten lassen sich ohne App-Update einrichten. Pro Bankprofil gilt eine Währung. Beträge müssen mit eindeutigem Währungskennzeichen und passender Präzision vorliegen; unklare Meldungen manuell prüfen. Es gibt keine vollautomatischen Buchungen, keinen Zugriff auf die Bank-API und keinen historischen Benachrichtigungsscan. Profile und Zuordnungen werden lokal verschlüsselt gespeichert und sind nicht Bestandteil des Finanzbackups.

## Währungen im Offline-Modus

Beim Anlegen eines Kontos die Währung auswählen. Die Währung eines bestehenden Kontos bleibt fest. Berichte und Summen werden nach Währung getrennt, Umbuchungen zwischen unterschiedlichen Währungen sind nicht möglich. Der eigenständige Financisto-Export unterstützt mehrere Währungen; der Export mit Originalvorlage bleibt EUR vorbehalten. JSON-Sicherungen mit Fremdwährungen benötigen diese oder eine neuere App-Version.

## Finanzdashboard verbinden

- Im Finanzdashboard einen persönlichen Geräte-API-Schlüssel erstellen und in den App-Einstellungen die Serveradresse sowie den Schlüssel hinterlegen.
- Verbindung überprüfen und den Wechsel in den Servermodus ausdrücklich bestätigen. Berechtigungen und verfügbare API-Funktionen bestimmen, welche Aktionen zulässig sind.
- Ungeklärte Server-Schreibaufträge zuerst prüfen. Einen bestehenden Auftrag nur mit derselben UUID wiederholen; vor einem neuen Auftrag die tatsächliche Buchung kontrollieren.

Das Finanzdashboard ist ein separates Projekt. Ein Android-Update aktualisiert weder den Dashboard-Server noch dessen API.

[Mobile-API-Dokumentation des Finanzdashboards](https://github.com/renfie/financisto-dashboard/tree/develop/package/docs)

## Entwicklung

Für einen lokalen Android-Build werden Node.js 22+, Java 21 und ein Android SDK benötigt. Unter Debian/Ubuntu kann das VM-Skript fehlende Werkzeuge einrichten:

```bash
bash scripts/build-android-vm.sh
```

Die Debug-APK wird unter `release/FieLanzen-Offline-<Version>-debug.apk` abgelegt. Das Skript veröffentlicht nichts auf GitHub und verändert das Finanzdashboard nicht. Debug- und Release-Signaturen können sich unterscheiden.

Quellcode bauen und ausgewählte Regressionstests ausführen:

```bash
npm install
npm run build
npx tsc -p tsconfig.preview.json
node --test tests/bank-notice-diagnosis.test.mjs tests/release-version.test.mjs
```

Die vollständigen Prüfungen sind im [Android-Build-Workflow](.github/workflows/android-apk.yml) definiert. Automatisierte Prüfungen und APK-Builds ersetzen keine Tests auf einem echten Gerät.

## Dokumentation

| Thema | Dokument |
| --- | --- |
| Installation | [Deutsch](docs/INSTALLATION.de.md) · [English](docs/INSTALLATION.en.md) |
| Entwicklung | [Deutsch](docs/ENTWICKLUNG.md) · [English](docs/DEVELOPMENT.en.md) |
| Sicherheit und Datenschutz | [Deutsch](docs/SICHERHEIT.md) · [English](docs/SECURITY.en.md) |
| Signierte Releases | [Deutsch](docs/RELEASES.de.md) · [English](docs/RELEASES.en.md) |
| Vollständiger Änderungsverlauf | [Deutsch](CHANGELOG-OFFLINE.md) · [English](CHANGELOG-OFFLINE.en.md) |
| Alle veröffentlichten Versionen | [GitHub Releases](https://github.com/renfie/fielanzen-android-offline/releases) |

GitHub Actions erstellt bei Änderungen auf `main` ohne Versionswechsel eine Debug-Test-APK. Eine Erhöhung der Version in `package.json` löst nach erfolgreichen Prüfungen und Signaturprüfung ein reguläres signiertes Release mit SHA256-Prüfsumme und Release Notes aus. Der Signaturschlüssel bleibt in geschützten GitHub-Secrets und in einer unabhängigen Sicherung des Projektinhabers.

## Datenschutz und Lizenz

Keine echten Finanzexporte, Datenbanken, API-Schlüssel, Client-Zertifikate, Signaturschlüssel, ausgefüllte `.env`-Dateien oder identifizierende Bildschirmfotos veröffentlichen. JSON- und Financisto-Exporte sind trotz optionaler App-Sperre nicht automatisch verschlüsselt.

**Copyright © 2026 René Fieler (RenFie).** Die eigenen Projektbestandteile stehen unter [GNU GPL v2 ausschließlich (GPL-2.0-only)](LICENSE). Copyright- und SPDX-Hinweise in den Originaldateien sind bei Weitergabe zu erhalten. Hinweise zu Drittsoftware: [NOTICE.md](NOTICE.md). Den vollständigen Lizenztext findest du auch in der App unter **Mehr → GPLv2**.

FieLanzen Offline ist keine offizielle Financisto-Version oder -Fortsetzung.
