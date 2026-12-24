# FieLanzen Offline · Android

[English](README.md) | **Deutsch**

<p align="center">
  <img src="public/sea-wolves-logo.webp" alt="FieLanzen-Wolfslogo" width="155">
</p>

<p align="center"><strong>Eigenständige Android-Finanzverwaltung – zuerst lokal, optional mit Dashboard-Verbindung.</strong></p>

**Copyright © 2026 René Fieler (RenFie)** · Lizenziert unter [GNU GPL v2 ausschließlich](LICENSE).


**Aktuelle Version:** `0.2.14` · **Release:** reguläre Version · **Android-Paketkennung:** `de.fielanzen.offline`

FieLanzen Offline ist eine eigenständige Android-App auf Basis von **TypeScript, Capacitor und SQLite**. Konten, Empfänger, Kategorien, Buchungen, Umbuchungen, Wiederholungsregeln und Auswertungen funktionieren ohne Server. Ein optionaler, ausdrücklich aktivierter Servermodus nutzt die Mobile-API des getrennt entwickelten [FieLanzen/Financisto-Dashboards](https://github.com/renfie/financisto-dashboard). Die Datenquellen werden **nicht automatisch zusammengeführt oder synchronisiert**.

## Einblicke

> **Illustrative Beispielansichten mit erfundenen Finanzdaten, keine echten Bildschirmfotos oder privaten Kontodaten.** Die Darstellung kann sich in Alpha-Versionen unterscheiden.

| Übersicht | Buchungen | Neue Buchung |
| :---: | :---: | :---: |
| <img src="assets/demo/overview.svg" alt="Beispiel einer Android-Übersicht mit fiktiven Kontoständen" width="255"> | <img src="assets/demo/bookings.svg" alt="Beispiel einer durchsuchbaren Buchungsliste" width="255"> | <img src="assets/demo/new-booking.svg" alt="Beispiel der Buchungserfassung" width="255"> |

## Bankbenachrichtigungen einrichten

1. **Mehr → Bankbenachrichtigungen → Android-Zugriff öffnen**. Den Zugriff ausdrücklich erlauben.
2. Vorkonfiguriertes Bankprofil prüfen oder **+ Bank hinzufügen** wählen. Installierte App auswählen (alternativ exakter Paketname), Transaktionsbegriffe, Einnahmen/Ausgaben, Empfänger-Marker und EUR-Betragsformat anpassen. Mit Beispieltext unverbindlich prüfen, speichern und aktivieren.
3. Unter **Konten & Zuordnungsregeln** pro Profil optional ein eindeutiges Standardkonto und passende Regeln speichern. Datenquellen bleiben getrennt.
4. Eine neue Meldung unter **Buchungen → Buchungsvorschläge** prüfen und bestätigen. Nur dann entsteht eine Buchung. Optional Zuordnung merken. Bei unklarer Serverantwort den bestehenden Auftrag mit gleicher UUID klären, niemals eine neue Buchung erstellen.
5. Verlauf unter Mehr aufklappen und erledigte Meldungen löschen. Der Zugriff kann jederzeit deaktiviert werden.

Das comdirect-Profil ist vorläufig. Bankprofile sind ohne APK-Update konfigurierbar für die unterstützten EUR-Formate. Andere Formate können weitere Entwicklung erfordern. Es gibt keine vollautomatischen Buchungen, keinen Zugriff auf die Bank-API und keinen historischen Benachrichtigungsscan. Zuordnungen und Profile sind verschlüsselt auf dem Gerät und nicht Teil des Finanzbackups.

## Funktionen

- **Eigenständiger Offline-Modus** mit Konten, Buchungen, Empfängern, Kategorien, Umbuchungen und wiederkehrenden Buchungen.
- **Financisto-Kompatibilität:** `.backup`-Dateien prüfen/importieren; Buchungen und lokal vorhandene Terminregeln ohne separaten Exportschalter ausgeben.
- **Datensicherung:** Vollständige FieLanzen-JSON-Sicherung und Wiederherstellung sowie native Sicherungsfunktionen. JSON ist für App-spezifische Daten das verlustfreie Sicherungsformat.
- **Optionaler Servermodus:** Verbindungsprüfung und ausdrückliche Bestätigung, Wechsel zurück auf lokale Daten ohne automatische Übernahme von Serverbuchungen.
- **Übersicht und Listen:** Suche, Sortierung, Standardanzeige 30/50/100 und Nachladen. Im Servermodus zunächst Suche in geladenen API-Seiten.
- **Android-Schutz:** Optionale App-Sperre mit Fingerabdruck/Geräte-PIN, Android Keystore für API-Schlüssel und sichere Abstände zu Systemleisten.

## Debug-APK unter Debian/Ubuntu erstellen

Benötigt werden Node.js 22+, Java 21 und ein Android SDK. Das VM-Skript kann fehlende Werkzeuge einrichten. Im Projektverzeichnis:

```bash
bash scripts/build-android-vm.sh
```

Nach einem erfolgreichen Build liegt die APK unter `release/FieLanzen-Offline-0.2.0-debug.apk`. Das Skript lädt nichts zu GitHub hoch und verändert das Dashboard nicht.

**Vor jedem Update:** Vollständige JSON-Sicherung außerhalb der App erstellen. Zur Aktualisierung müssen **Paketkennung und Signaturschlüssel identisch** sein. Nicht deinstallieren und keine App-Daten löschen, um einen Signaturfehler zu umgehen. Siehe [VM-Anleitung](ANLEITUNG-ANDROID-DEBIAN.txt) und [Installationsanleitung](docs/INSTALLATION.de.md).

## Entwicklung und Tests

```bash
npm install
npm run build
npx tsc -p tsconfig.preview.json
node --test tests/alpha26-full-backup.test.mjs tests/alpha27-display-lock.test.mjs tests/alpha28-home-search-safearea.test.mjs
```

Die gezielten Quellcodeprüfungen ersetzen weder den vollständigen Android-Build noch den Test auf einem echten Gerät. Die historischen Tests enthalten teilweise veraltete Annahmen.

## Zwei Projekte, zwei Versionierungen

| Android-App (dieses Repository) | [Dashboard](https://github.com/renfie/financisto-dashboard) |
| --- | --- |
| Capacitor, SQLite, lokale Sicherung, Android-Oberfläche & Mobile-API-Client | Docker-Webanwendung, Server-API, Datenbank & Updateskripte |
| Android-Versionen `0.1.0-alpha.*` | Dashboard-Versionen `1.9.*` |
| Änderungen an der Android-App **hier** | Änderungen am Server **dort** |

## Dokumentation

- [English README](README.md)
- [Entwicklung](docs/ENTWICKLUNG.md) · [English](docs/DEVELOPMENT.en.md)
- [Sicherheit und Datenschutz](docs/SICHERHEIT.md) · [English](docs/SECURITY.en.md)
- [Änderungsverlauf (DE)](CHANGELOG-OFFLINE.md) · [Change log (EN)](CHANGELOG-OFFLINE.en.md)
- [Aktuelle Mobile-API-Dokumentation des Finanzdashboards](https://github.com/renfie/financisto-dashboard/tree/develop/package/docs)
- [Installation](docs/INSTALLATION.de.md) · [English](docs/INSTALLATION.en.md)
- [Signierte Releases](docs/RELEASES.de.md) · [English](docs/RELEASES.en.md)

## Datenschutz, Lizenz und Herkunft

Keine echten Finanzdaten, `.backup`-Dateien, Datenbanken, API-Schlüssel, Client-Zertifikate, Signaturschlüssel, ausgefüllte `.env`-Dateien oder identifizierende Bildschirmfotos veröffentlichen. JSON- und Financisto-Sicherungen sind **nicht automatisch verschlüsselt**, auch wenn die App-Sperre aktiv ist. Beispiel-URLs verwenden `example.org`.

**Copyright (C) 2026 René Fieler (RenFie).** Eigene Projektbestandteile stehen unter [GPL-2.0-only](LICENSE); Copyright- und SPDX-Vermerke in den eigenen Quelldateien sowie der GPL-Lizenztext sind bei Weitergabe zu erhalten. Änderungen und Binärverbreitung unterliegen den entsprechenden GPLv2-Bedingungen. Hinweise zu Dritten in [NOTICE.md](NOTICE.md). Dieses Projekt ist **keine** offizielle Financisto-Version oder -Fortsetzung. Verfügbarer Quellcode bedeutet nicht, dass eine fertige APK vollständig auf Android getestet ist.

## Automatische APKs und signierte GitHub-Releases

Jede Änderung auf `main` **ohne neue Version** erzeugt eine **Debug-Test-APK**. Sobald die Android-Versionsnummer in `package.json` auf `main` steigt (z. B. von 0.2.0 auf 0.2.1), erstellt GitHub Actions **automatisch** die neue signierte APK und ihre SHA256-Prüfsumme und veröffentlicht beides unter [Releases](https://github.com/renfie/fielanzen-android-offline/releases). Das passende Git-Tag wird automatisch erzeugt. **Weder persönlicher GitHub-Token noch Linux-VM oder zusätzlicher Klick** sind beim regulären Versionswechsel erforderlich. Der manuelle Weg „Run workflow → Publish signed prerelease“ bleibt optional und verhindert doppelte Releases. Signaturschlüssel und Passwörter bleiben als GitHub-Secrets und in deiner unabhängigen Sicherung erhalten.

[Release-Anleitung (Deutsch)](docs/RELEASES.de.md) · [English](docs/RELEASES.en.md).

**Sichtbarer Urheberrechtshinweis:** Unter Mehr → GPLv2 steht **Copyright © 2026 René Fieler (RenFie)**, sowohl im lokalen als auch im Servermodus.

**GPLv2 in der App:** Unter **Mehr → GPLv2 · Rechte & Pflichten** stehen die wichtigsten Nutzungs-/Änderungs-/Weitergaberechte und Pflichten bei Weitergabe unmittelbar im Einstellungsbereich, sowohl lokal als auch im Servermodus. Über **Volltext** sind der vollständige englische GPL-Text, der Gewährleistungsausschluss und die Hinweise zu Fremdsoftware auch offline erreichbar.

**Statusleisten-Schutz:** Android verwendet nur noch einen nativen WindowInsets-Mechanismus für Statusleiste, Kameraaussparung, untere Systemnavigation und Tastatur (keine konkurrierenden Capacitor-/CSS-Abstände). In Web/PWA bleibt der CSS-Safe-Area-Fallback. Ein echter Gerätetest steht noch aus.

## Aktueller Funktionsstand: Version 0.2.2

- **Gleiche Android-Oberfläche:** Übersicht und Buchungen sind lokal wie im Servermodus einheitlich gestaltet. Lokale SQLite-Daten und Serverdaten bleiben vollständig getrennt.
- **Historie:** Monatsvergleich, Filter, SVG-Balken und Kategorien-Kreisdiagramme. Im Servermodus stammen vollständige Monate aus `GET /api/mobile/v1/reports/monthly` bei aktivierter `monthly_reports`-Capability; unvollständige Buchungsseiten gelten nicht als vollständiger Monatsbericht.
- **Wiederkehrende Regeln:** Der Servermodus verwaltet die Dashboard-Regeln nur bei `recurring_rules: true` und passenden API-Rechten; lokale Regeln werden nicht übernommen.
- **Kontostandsabgleich:** Direkt in Android, wenn `account_reconciliation: true`, ein Write-Key und `finance_mode=web` vorliegen. Die API schreibt die Korrekturbuchung; unsichere Netzwerkantworten erfordern die ausdrückliche Wiederholung mit identischem Auftrag und identischer UUID.
- **Empfänger/Kategorien:** Tastaturfreundliche Vorschläge. Serverseitige Buchungssuche umfasst nur geladene Buchungsseiten; ältere Seiten können ausdrücklich nachgeladen werden.

**Teststand:** Alpha 37 wurde in GitHub Actions automatisiert geprüft und als APK gebaut. Gerätetests bleiben gesondert erforderlich. Die aktuellen Schnittstellenverträge liegen im [Finanzdashboard](https://github.com/renfie/financisto-dashboard/tree/develop/package/docs), Änderungen seit früheren Alphas in den [Changelogs](CHANGELOG-OFFLINE.md).

## Version 0.2.0 – reguläres Release

Die bisherige Alpha-Versionierung wurde durch **0.2.0** ersetzt. Der signierte Release enthält eine APK, SHA256-Prüfsumme und zweisprachige [Änderungsnotizen](docs/releases/v0.2.0.md). Historische Alpha-Releases bleiben als frühere Testversionen erhalten. Die APK benötigt zur Aktualisierung einer bestehenden Installation dasselbe Signaturzertifikat. Ein echter Gerätetest bleibt empfohlen.

## Darstellung in beiden Betriebsarten (0.2.2)

Unter **Mehr → Darstellung → Farbschema** können nun sowohl im **lokalen Modus** als auch im **Dashboard-Servermodus** die Optionen **Systemeinstellung (automatisch)**, **Hell** und **Dunkel** ausgewählt werden. Die Auswahl wird lokal auf dem Gerät gespeichert, gilt in beiden Modi und ist unabhängig vom Server. Das Umschalten zwischen den Datenquellen verändert die Darstellungseinstellung nicht.

Die vollständigen [Release Notes zu v0.2.2](docs/releases/v0.2.2.md) enthalten die Hinweise zum regulär signierten Update, zur unveränderten Datenhaltung und zur SHA256-Prüfsumme.

## Datenschutz bei Datenquellenwechsel und Bildschirmaufnahmen (0.2.3)

Der Wechsel vom Dashboard-Server zur lokalen Datenbank befindet sich nur noch unter **Mehr → Einstellungen → Datenquelle wechseln**. Der Schnellwechsel aus der Kopfzeile entfällt. Vor jedem Wechsel muss die ausdrückliche Sicherheitsabfrage bestätigt werden; bei ungeklärtem Server-Schreibauftrag bleibt die Funktion gesperrt.

Unter **Mehr → Einstellungen → Bildschirmaufnahmen** können Android-Screenshots und Bildschirmaufnahmen für beide Modi **blockiert** oder ausdrücklich **zugelassen** werden. Die App verwendet dafür die native Android-Fenstersperre, speichert die Auswahl gerätelokal und warnt vor dem Zulassen. Der Schutz der App-Sperre und der Vorschau zuletzt verwendeter Apps bleibt soweit vom Android-System unterstützt erhalten.

Alle Details stehen in den [vollständigen deutsch-englischen Release Notes](docs/releases/v0.2.3.md). Finanzdaten, Sicherungen und Dashboard-API bleiben unverändert.

## Buchungsnotizen in der Übersicht (0.2.4)

In der Android-App werden Notizen jetzt **ohne Aufklappen** direkt bei jeder Buchung als **„Notiz: …“** angezeigt – sowohl im Bereich **Übersicht → Buchungen** als auch im Reiter **Buchungen**, im lokalen SQLite-Modus und im Dashboard-Servermodus. Damit entspricht die Darstellung der mobilen Finanzdashboard-Webseite. Nur Buchungen mit einer vorhandenen Notiz erhalten die zusätzliche Zeile. Lange Texte werden in der Vorschau auf zwei Zeilen begrenzt und bleiben in den aufgeklappten Details vollständig erhalten. Die Buchungsfelder werden unverändert aus der lokalen Datenbank bzw. der bereits vorhandenen Mobile-API-Antwort gelesen; keine zusätzliche API oder Datenbankmigration.

Die vollständigen [Release Notes für Version 0.2.4](docs/releases/v0.2.4.md) beschreiben die Änderungen auf Deutsch und Englisch einschließlich Upgrade- und SHA256-Informationen.

## Stammdaten auch im Dashboard-Servermodus anlegen (0.2.5)

Unter **Mehr → Einstellungen** können jetzt – sofern die serverseitige Capability **`master_data_write`** und die nötigen Rechte vorliegen – **Konten**, **Kategorien** (auch Unterkategorien) und **Empfänger** direkt auf dem Dashboard-Server angelegt werden. Konten starten mit 0 Saldo; ein Ist-Saldo lässt sich anschließend separat abgleichen. Nur Administratoren dürfen Konten anlegen, Kategorien und Empfänger auch berechtigte Editoren.

**Abhängigkeit:** Auf dem produktiven Dashboard muss die neue Mobile-API aus **1.9.62-dev.5** oder neuer mit der genannten Capability installiert sein. Ohne Server-Update bleibt die Android-Anzeige bewusst lesend; ein Android-Release allein installiert keine Serverfunktionen. Neue Schreibaufträge werden nach dem vorhandenen UUID-/Pending-Verfahren abgesichert und verändern nie die lokale SQLite-Datenbank. Siehe die [vollständigen deutschen und englischen Release Notes für v0.2.5](docs/releases/v0.2.5.md).

## Einstellbare App-Sperrzeit und erhaltene Formulare (0.2.6)

Unter **Mehr → Einstellungen → App-Sperre → Automatisch sperren nach** stehen sofort, 30 Sekunden, 1, 2, 5, 10 oder 15 Minuten zur Auswahl (Standard: 2 Minuten). Die geräteinterne Einstellung gilt lokal und im Dashboard-Servermodus. Im Hintergrund wird die Finanzansicht verdeckt. Bei kurzer Rückkehr ist kein weiterer Fingerabdruck nötig; nach Ablauf oder „Jetzt sperren“ ist die Android-Entsperrung erforderlich. Offene Buchungsformulare behalten auch nach erneuter Entsperrung ihre Eingaben, solange dieselbe WebView läuft. Entwürfe werden nicht gespeichert oder an den Server geschickt. Beim vollständigen Neustart ist eine Entsperrung nötig; beendet Android den Prozess, können ungespeicherte Eingaben verloren gehen. Siehe [zweisprachige Release Notes](docs/releases/v0.2.6.md).

## Deutsche und englische Oberfläche (0.2.8)

Unter **Mehr → Einstellungen → Sprache** stehen **Systemeinstellung (automatisch)**, **Deutsch** und **English** zur Auswahl. Die geräteinterne Einstellung gilt lokal und im Dashboard-Servermodus, auch ohne Internet. Der Deutsch-/Englisch-Katalog des Finanzdashboards wurde lesend übernommen und um Android-Texte ergänzt. Menüs, Formulare, Beschriftungen, Auswertungen und Sicherheitsabfragen werden übersetzt; Nutzerdaten, interne API-Felder, Bestätigungswörter und Speicherformate bleiben unverändert. Android-Systemdialoge, Servermeldungen und einzelne technische Texte können weiterhin in ihrer ursprünglichen Sprache erscheinen.

Der Sprachwechsel aktualisiert die Oberfläche direkt, ohne WebView-Neustart, neue SQLite-Verbindung oder erneute Fingerabdruckabfrage. Beim Start wird die Verbindungskonsistenz geprüft und eine vorhandene Verbindung nach Möglichkeit wiederverwendet. Die App-Sperre bleibt beim vollständigen Start aktiv.

**Update-Hinweis:** Version 0.2.7 wurde wegen eines SQLite-Verbindungsfehlers durch 0.2.8 ersetzt. Falls die alte Version nicht startet, die App zwangsweise beenden und öffnen oder 0.2.8 darüber installieren. Nicht deinstallieren und keine App-Daten löschen. Vor dem Update nach Möglichkeit eine externe JSON-Sicherung erstellen.

[Deutsche und englische Release Notes für 0.2.8](docs/releases/v0.2.8.md)

## Server-Stammdaten bearbeiten und löschen (0.2.9)

Unter **Mehr → Einstellungen → Konten / Kategorien / Empfänger** können Administratoren Serverkonten umbenennen oder löschen; berechtigte Admins und Editoren können Serverkategorien und Empfänger umbenennen oder löschen. Wie im Web-Dashboard wird nur der Name bearbeitet. Währung, Salden, Kategoriehierarchie und vorhandene Zuordnungen bleiben unverändert. Löschen erfordert ausdrückliche Bestätigung und serverseitigen Schutz verwendeter Datensätze, Regeln und Unterkategorien; keine kaskadierende Buchungslöschung. Lokale Verwaltung bleibt getrennt. Geöffnete Verwaltungsbereiche bleiben beim Aktualisieren offen. Voraussetzung: `features.master_data_edit_delete: true` und `revision` je Datensatz. Ältere APIs behalten ihre bisherigen Lese-/Anlagefunktionen. PUT sendet `{"title":"Neuer Name"}`, DELETE sendet `{}`, jeweils mit If-Match und Idempotency-Key. Bei unklarer Antwort keine neue UUID automatisch erzeugen. Siehe [zweisprachige Release Notes](docs/releases/v0.2.9.md).

## Kompakte Stammdatenverwaltung (0.2.10)

Unter **Mehr → Einstellungen → Konten / Kategorien / Empfänger** besitzen alle drei Listen lokal und im Servermodus ein Suchfeld. Namen und IDs sind durchsuchbar; Serverkategorien zusätzlich nach Oberkategorie und Art. Die Neuanlage befindet sich oberhalb der jeweiligen Liste, auch bei vielen Empfängern. Bearbeiten- und Löschen-Symbole bleiben mit 44px großen, beschrifteten Touchflächen nebeneinander. Lokales Löschen verwendet die bisherigen Referenzprüfungen, serverseitig gelten weiterhin Rechte und Revisionen. Bestätigungen zur Neuanlage verwenden echte Zeilenumbrüche auf Deutsch und Englisch. Keine Änderung der Dashboard-API oder Finanzdatenformate. Siehe [zweisprachige Release Notes](docs/releases/v0.2.10.md).

## Serverbuchungen und eindeutige Ablehnungen (0.2.11)

Beim Bearbeiten einer einzelnen, aus einer Wiederholungsregel erzeugten oder ihr zugeordneten Buchung sendet die App ausschließlich `PUT /api/mobile/v1/bookings/{id}` mit der aktuellen Buchungsrevision und einer UUID. Die Regel selbst wird nicht geändert. Ob der Server diese Änderung annimmt, hängt von seiner Mobile-API ab: Ältere Dashboard-Versionen können noch HTTP 409 mit dem Hinweis auf die Weboberfläche zurückgeben. Die entsprechende Serverfreigabe muss separat im Dashboard-Projekt umgesetzt und installiert werden.

Eine eindeutige JSON-Ablehnung (HTTP 400/401/403/404/409/412/422/428) beim ersten Senden einer Buchung gibt den verschlüsselt gespeicherten Auftrag frei und zeigt den konkreten Serverfehler an. Bei Netzwerk-/TLS-Fehler, Timeout, Rate-Limit, 5xx, unklarer Antwort oder einer Ablehnung eines bereits offenen Auftrags bleibt die Sicherheitssperre bestehen. Der ursprüngliche Auftrag kann ausschließlich mit seiner UUID erneut geprüft werden; nach manueller Prüfung im Dashboard kann er freigegeben werden. Auch eine erfolgreiche HTTP-Antwort muss eine passende Buchungsbestätigung enthalten. Konten, lokale Daten, Backups und Regel-API bleiben unverändert. [Release Notes](docs/releases/v0.2.11.md).

## Kategorien und Unterkategorien (0.2.13)

Im Servermodus zeigt die scrollbare Kategorieauswahl jetzt die vollständige Hierarchie an, etwa **Einkauf / Lebensmittel** oder **Einkauf / Haushaltsartikel**. Die Suche nach „Einkauf“ findet sowohl die Oberkategorie als auch alle zugehörigen Unterkategorien; nach „Lebensmittel“ kann ebenfalls direkt gesucht werden. Jede Kategorie ist separat auswählbar. Bei gleichen Unterkategorienamen unter verschiedenen Oberkategorien muss die passende Kategorie bewusst ausgewählt werden. Die zuletzt gebuchten Kategorien erscheinen mit ihrem vollständigen Pfad. Dies gilt für neue und bearbeitete Buchungen sowie Wiederholungsregeln, ohne Änderung der gespeicherten Kategorie-IDs. Im reinen Offline-Modus bleibt die bisherige flache lokale Kategorienstruktur unverändert. [Release Notes](docs/releases/v0.2.13.md).

## Vollständige Buchungsauswahl (0.2.12)

Ein erneuter Tipp auf **Buchungen** in der unteren Navigation bringt dich direkt nach oben zur neuen Buchung. Filter und bereits geladene Buchungen bleiben erhalten. In Buchungs- und Regeldialogen öffnet der kleine Pfeil neben Kategorie oder Empfänger die vollständige, scrollbar dargestellte Liste ohne Bildschirmtastatur. Oben stehen bis zu fünf zuletzt gebuchte Einträge, danach alle weiteren alphabetisch. Tippen filtert die vollständige Liste, nicht nur den sichtbaren Ausschnitt. Eindeutige exakte Kategorienamen werden übernommen, Teiltreffer bewusst ausgewählt. Neue Empfänger können weiterhin eingegeben und lokale Kategorien ausdrücklich angelegt werden. Im Servermodus basiert die Reihenfolge auf geladenen Buchungen; die Auswahl verwendet ausschließlich die vom Server gelieferten Stammdaten. [Release Notes](docs/releases/v0.2.12.md).
