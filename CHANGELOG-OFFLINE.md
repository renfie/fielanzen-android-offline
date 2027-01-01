# Änderungsverlauf · FieLanzen Offline

[English](CHANGELOG-OFFLINE.en.md) | **Deutsch**

## 0.2.18 (01.01.2027) – Systemleisten passend zum App-Design

- Native Status- und Navigationsleiste folgen dem gewählten Farbschema Hell, Dunkel oder System; Hintergrund und Symbolkontrast ändern sich gemeinsam.
- Einstellung gilt bei Designwechsel, App-Start und Rückkehr zur App; automatischer Modus reagiert auf Androids Systemfarbschema.
- Bestehende Safe-Area-, Tastatur- und Schutzfunktionen bleiben unverändert. Keine Änderung an Finanzdaten oder Finanzdashboard. VersionCode 21800; [Release Notes](docs/releases/v0.2.18.md).

## 0.2.17 (31.12.2026) – Android-Statusleiste

- Android-Statusleiste beim Start und nach Rückkehr zur App explizit einblenden; widersprüchliche Symbolfarben zwischen Capacitor und Android beseitigt.
- Durchgängig heller nativer Hintergrund mit dunklen Statussymbolen, auch bei Edge-to-edge auf Android 15/16; Abstände für Displayausschnitt, Tastatur und Navigation bleiben erhalten.
- Keine Änderungen an Finanzdaten, Bankprofilen oder Finanzdashboard. VersionCode 21700; [Release Notes](docs/releases/v0.2.17.md).

## 0.2.16 (29.12.2026) – Internationale Währungen

- Lokale Konten mit fester Währung und passenden Nachkommastellen; getrennte Summen, Berichte, Buchungen und CSV-Exporte. Keine Wechselkursumrechnung.
- Konfigurierbare Bankprofil-Währungen, Währungsbegriffe und Zahlenformate. Vorschläge nutzen ausschließlich passende Konten in beiden Betriebsarten.
- Bestandsschutz für EUR-Daten; Fremdwährungs-JSON-Sicherungen verwenden Schema 5. Financisto-Standalone unterstützt mehrere Währungen; Originalvorlagen bleiben EUR vorbehalten.
- Keine Änderung am Finanzdashboard. VersionCode 21600; [Release Notes](docs/releases/v0.2.16.md).

## 0.2.15 (29.12.2026) – Korrektur Bankbenachrichtigungen
- Beträge mit ausgeschriebenem „Euro“, EUR oder € auch vor Satzzeichen erkennen; „Geldausgang“ als Ausgabe.
- Unveränderte ältere Standardbegriffe beim Laden aktualisieren; eigene Erkennungsbegriffe, gespeicherte Zuordnungen und Aktivierung bleiben erhalten.
- Fehlende Beträge, Richtung und Zuordnungen verständlicher anzeigen. Kein Raten von Empfänger/Kategorie; die Buchung bleibt bestätigungspflichtig.
- Nur EUR-Konten; andere Währungen werden nicht als EUR vorausgefüllt. Keine Änderung an Finanzdaten, Dashboard oder API. VersionCode 21500; [Release Notes](docs/releases/v0.2.15.md).

## 0.2.14 (24.12.2026) – Bankbenachrichtigungen
- Frei konfigurierbare Bankprofile per Android-Paketname, Transaktions-/Richtungsbegriffen, Empfänger-Markern und EUR-Betragsformat; lokale Formatprüfung ohne Buchung. Kein APK-Update für weitere kompatible Banken nötig.
- Buchungsvorschläge mit Konto, Kategorie und Empfänger vorbelegen und bewusst in der aktiven Datenquelle speichern. Duplikatwarnungen, Sperre für ungeklärte Schreibvorgänge und vorhandene Server-Idempotenz.
- Testmeldungen und Testzuordnungen beim Upgrade löschen; echte Zuordnungen erhalten, erledigten Verlauf separat löschen.
- Hervorgehobene Kontostände; kein Dashboard-Update. VersionCode 21400; [Release Notes](docs/releases/v0.2.14.md).

## 0.2.13 (23.12.2026) – Unterkategorien in der Buchungsauswahl
- Serverkategorien mit vollständigem Hierarchiepfad (z. B. Einkauf / Lebensmittel) statt isolierter Namen anzeigen; auch tiefer verschachtelte Unterkategorien bleiben auffindbar.
- Suche nach Ober-, Unterkategorie oder vollständigem Pfad; Oberkategorien und ihre Unterkategorien bleiben einzeln auswählbar, mehrdeutige Namen erfordern eine bewusste Auswahl.
- Zuletzt verwendete Kategorien, alphabetische Liste und bestehende Auswahl bei Bearbeitung zeigen den vollständigen Pfad. Gilt für Serverbuchungen und Wiederholungsregeln.
- Unveränderte Kategorie-IDs und Buchungsartprüfung; keine Dashboard-, API-, SQLite- oder Sicherungsänderungen. Die lokale flache Kategorienstruktur bleibt unverändert. Version 0.2.13, versionCode 21300; [Release Notes](docs/releases/v0.2.13.md).

## 0.2.12 (23.12.2026) – Vollständige Buchungsauswahl und Navigation
- Erneuter Tipp auf „Buchungen“ in der unteren Navigation scrollt zur Seitenüberschrift und zur neuen Buchung. Filter, Suche und geladene Buchungen bleiben erhalten.
- Kategorien und Empfänger in lokalen und Server-Buchungs-/Regeldialogen vollständig scrollbar, ohne die bisherige 7-/8-Einträge-Grenze. Suchbegriff filtert alle Einträge.
- Separater 44px Auswahlpfeil öffnet alle Einträge ohne Bildschirmtastatur; kompakte, tastaturgerechte Vorschläge beim Tippen.
- Bis zu fünf zuletzt gebuchte Kategorien bzw. Empfänger zuerst, übrige alphabetisch und ohne Duplikate. Server-Reihenfolge basiert auf geladenen Buchungen; alle geladenen Stammdaten sind auswählbar.
- Eindeutige exakte Kategorieeingabe wird übernommen; Teiltreffer müssen gewählt werden. Neue Empfänger und explizite lokale Kategorieanlage bleiben möglich.
- Keine Änderung am Dashboard, Datenbankschema oder Sicherungsformat. Version 0.2.12, versionCode 21200; [Release Notes](docs/releases/v0.2.12.md).

## 0.2.11 (17.12.2026) – Eindeutige Ablehnungen von Serverbuchungen
- Bearbeitung einer einzelnen mit einer Wiederholungsregel verknüpften Buchung erläutert; ausschließlich Buchungs-API, keine Regeländerung.
- Konkrete JSON-Serverfehler bei Buchungen anzeigen, insbesondere HTTP 409 statt fälschlich pauschal abgelaufener Revision.
- Bei eindeutiger 4xx-JSON-Ablehnung des ersten Buchungsauftrags verschlüsselten Auftrag freigeben; unklare Antworten und abgelehnte Wiederholungsversuche behalten die Sicherheitssperre und ursprüngliche UUID.
- HTTP-2xx-Buchungsbestätigung auf passende ID und Speicher-/Löschstatus prüfen; sonst Auftrag offen lassen.
- Ältere Dashboard-Versionen können die Änderung wiederkehrender Buchungen noch ablehnen; serverseitige Freigabe erfordert separates Dashboard-Update. Keine Änderung an Dashboard, SQLite oder Sicherungsformat.
- Build-Abhängigkeit glob für rimraf 6.1.5 auf verfügbare, kompatible Version 15.0.5 begrenzt (15.0.6 lieferte HTTP 404).
- Reguläre Version 0.2.11, versionCode 21100; [Release Notes](docs/releases/v0.2.11.md).

## 0.2.10 (14.12.2026) – Kompakte Stammdatenlisten und Suche
- Einheitliche Bearbeiten-/Löschen-Symbole mit 44px Touchflächen, ohne Umbruch der Aktionsleiste, lokal und auf dem Dashboard-Server.
- Suchfelder für Konten, Kategorien und Empfänger (Name und ID; Serverkategorien zusätzlich Oberkategorie und Art). Serverfilter bleiben bei Aktualisierung innerhalb der Einstellungen erhalten.
- Neuanlage oberhalb jeder Stammdatenliste; kein Scrollen ans Listenende.
- Bestätigungsdialog zur Neuanlage: echte Zeilenumbrüche statt sichtbarer Escape-Sequenzen; Löschabfragen in beiden Sprachen, unveränderte Referenz-/Rechteprüfungen.
- Keine Änderung am Dashboard, Datenbankschema oder Sicherungsformat. Version 0.2.10, versionCode 21000; [Release Notes](docs/releases/v0.2.10.md).

## 0.2.9 (14.12.2026) – Server-Stammdaten bearbeiten und löschen
- Konten, Kategorien und Empfänger unter Mehr → Einstellungen umbenennen und nach Bestätigung löschen; Konten nur für Admins, Kategorien/Empfänger für Admins und Editoren.
- Wie im Dashboard wird nur der Name geändert; Währungen, Salden und Hierarchien bleiben erhalten. Server muss verwendete Stammdaten vor Löschung schützen; keine kaskadierende Löschung von Finanzbuchungen.
- Separate Capability master_data_edit_delete und Datensatzrevision, If-Match, verschlüsselt gespeicherte UUID-Aufträge. Ältere Server behalten bisherige Funktionen.
- Verwaltungsbereiche bleiben beim Aktualisieren geöffnet; deutsche und englische Dialoge.
- Keine Änderung am Dashboard, lokalen Finanzdaten oder Sicherungsformat. Version 0.2.9, versionCode 20900; [Release Notes](docs/releases/v0.2.9.md).

## 0.2.8 (13.12.2026) – Deutsch-/Englisch-Oberfläche und stabiler Sprachwechsel
- Sprachauswahl unter **Mehr → Einstellungen → Sprache**: Systemeinstellung, Deutsch oder English. Geräteweit gespeichert, lokal und im Servermodus auch offline nutzbar.
- Bestehenden Übersetzungskatalog des Finanzdashboards lesend übernommen und um Android-spezifische Menüs, Buchungsformulare, Auswertungen, Einstellungen, Sicherheits- und Sicherungsdialoge ergänzt.
- Statische Übersetzung im Build; Konten-, Kategorien- und Empfängernamen, Notizen, API-Felder und Bestätigungswörter bleiben unverändert. App-eigene Fingerabdrucktexte berücksichtigen die Sprache; System-, Server- und einzelne technische Meldungen können weiterhin in ihrer ursprünglichen Sprache erscheinen.
- Sprachwechsel ohne WebView-Neustart, erneute Datenbankinitialisierung oder Entsperrung. Sperrzeit-Beschriftungen werden unmittelbar aktualisiert.
- Native SQLite-Verbindungskonsistenz prüfen, vorhandene Verbindung wiederverwenden und parallele Initialisierung verhindern.
- Ersetzt die fehlerhafte Zwischenversion 0.2.7 (doppelte SQLite-Verbindung beim Sprachwechsel). Keine Änderung an Finanzdaten, Datenbankschema, Sicherungen oder Dashboard.
- Reguläre Version 0.2.8, versionCode 20800; [Release Notes](docs/releases/v0.2.8.md).

## 0.2.6 (13.12.2026) – App-Sperrzeit und Buchungsentwürfe
- Einstellbare Sperrzeit außerhalb der App: sofort, 30 Sekunden, 1, 2, 5, 10 oder 15 Minuten; Standard 2 Minuten, native private Einstellung für beide Datenquellen.
- Finanzansicht im Hintergrund verdeckt; Rückkehr vor Ablauf ohne erneuten Fingerabdruck. Nach Ablauf oder „Jetzt sperren“ ist Android-Authentifizierung nötig.
- Offene Formulare bleiben im Arbeitsspeicher erhalten, auch nach Entsperrung. Keine automatische Speicherung oder Übertragung von Entwürfen; bei Prozessende können Eingaben verloren gehen.
- Kein konkurrierendes automatisches Aktualisieren während eines offenen Dialogs. Keine Änderungen an Dashboard, API, SQLite-Schema oder Sicherungsformat.
- Reguläre Version 0.2.6, versionCode 20600; [Release Notes](docs/releases/v0.2.6.md).

## 0.2.5 (13.12.2026) – Konten, Kategorien und Empfänger auf dem Server anlegen
- Unter **Mehr → Einstellungen** lassen sich im Dashboard-Servermodus Konten, Kategorien inklusive Unterkategorien und Empfänger unabhängig von einer Buchung neu anlegen.
- Kontoanlage für Administratoren, Kategorien-/Empfängeranlage für schreibberechtigte Admins und Editoren. Die neue Capability `master_data_write` verhindert Schreibversuche auf ältere Server.
- Neue Konten beginnen mit 0 Saldo; Bestandskonten und Finanzbuchungen bleiben unverändert. Ein vorhandener Server-Währungscode ist erforderlich.
- Eigene Dialoge mit Bestätigung und Eingabeprüfung; die Server-Stammdatenlisten werden nach bestätigter Speicherung aktualisiert.
- Verschlüsselte Auftragsablage und unveränderte UUID bei unklaren Antworten; sicher erkannte HTTP-Ablehnungen geben die korrigierbare Eingabe wieder frei.
- **Serverabhängigkeit:** Dashboard-Mobile-API ab `1.9.62-dev.5` oder später mit `master_data_write` muss tatsächlich auf dem Server installiert sein. Keine Änderung der lokalen SQLite-Finanzdaten, Backups oder Exporte.
- Regulär signiertes Android-Update **0.2.5**, `versionCode` **20500**; [Release Notes auf Deutsch und Englisch](docs/releases/v0.2.5.md), SHA256-Prüfsumme.

## 0.2.4 (12.12.2026) – Notizen direkt in den Buchungslisten
- Buchungen mit Notiz zeigen im eingeklappten Zustand jetzt bereits **„Notiz: …“** unter Datum und Kategorie – wie auf der mobilen Webseite des Finanzdashboards.
- Die Anzeige gilt unter **Übersicht → Buchungen** und im Reiter **Buchungen** gleichermaßen, im **lokalen Modus** und im **Dashboard-Servermodus** über die gemeinsame Buchungskarte.
- Notizen mit längerem Inhalt werden in der kompakten Karte auf zwei Zeilen begrenzt; über Aufklappen bleibt der vollständige Text sichtbar. Ohne Notiz erscheint keine leere Zeile.
- Verbesserter Zeilenumbruch und Kontrast für schmale Displays und Dunkelmodus. Die Notiz wird als sicher maskierter Text ausgegeben.
- Bestehendes API-Feld `note`; keine neuen Serveranfragen, Finanzdatenänderungen, Datenbankschema- oder Backupformat-Änderungen.
- Regulär signierte Version **0.2.4**, Android-`versionCode` **20400**, unveränderte Paketkennung und Signatur; [Release Notes](docs/releases/v0.2.4.md) auf Deutsch und Englisch und SHA256-Prüfsumme.

## 0.2.3 (07.12.2026) – Gesicherter Datenquellenwechsel und Screenshot-Einstellung
- Der Schnellwechsel „Zu Lokal wechseln“ wurde aus der oberen Übersichtsleiste entfernt. Unter **Mehr → Einstellungen → Datenquelle wechseln** bleibt die Funktion verfügbar.
- Vor dem Wechsel vom Dashboard-Server zum lokalen Modus muss ausdrücklich bestätigt werden, dass getrennte Datenquellen verwendet werden. Bei einem offenen, ungeklärten Server-Schreibauftrag ist der Wechsel gesperrt; Fehler werden angezeigt.
- Unter **Mehr → Einstellungen → Bildschirmaufnahmen** können Android-Screenshots und Bildschirmaufnahmen geräteweit **blockiert** oder nach Sicherheitsabfrage **zugelassen** werden. Die native Android-`FLAG_SECURE`-Fenstersperre wirkt sofort und wird vor der Anzeige von Finanzdaten wiederhergestellt.
- Die bisherige App-Sperre bleibt erhalten; bereits installierte Apps behalten bis zu einer ausdrücklichen Änderung ihre alte effektive Screenshot-Regel. Android 13+ unterdrückt zusätzlich die App-Vorschau in „Zuletzt verwendet“.
- Keine Änderung an lokalen oder Server-Finanzdaten, Backupformaten, Mobile-API und bestehenden Sicherheitsmechanismen.
- Regulär signiertes Update **0.2.3**, Android-`versionCode` **20300**, mit gleichen Signaturdaten; deutsch-englische [Release Notes](docs/releases/v0.2.3.md) und SHA256-Prüfsumme.

## 0.2.2 (07.12.2026) – Farbschema auch in den Server-Einstellungen
- Unter **Mehr → Darstellung → Farbschema** sind jetzt auch im Dashboard-Servermodus **Systemeinstellung (automatisch)**, **Hell** und **Dunkel** auswählbar.
- Beide Datenquellen verwenden denselben Einstellungsbereich und die bereits vorhandene Geräteeinstellung `AppSettings.theme`. Der Moduswechsel verändert die Auswahl nicht; keine zusätzliche Servereinstellung oder API-Anfrage.
- Die bisherige Speicherung wird unverändert weiterverwendet. Die Anzeige folgt beim automatischen Modus den Android-/Browser-Einstellungen.
- Kein Eingriff in Buchungen, Kontostände, Regeln, Historie, lokale SQLite-Daten oder Backupformate. Vorhandene Fehlerkorrekturen für offene Server-Schreibaufträge bleiben erhalten.
- Regulär signiertes Update auf **0.2.2**, Android-`versionCode` **20200** (zuvor **20100**), gleiche App-ID und Signieridentität. Zweisprachige [Release Notes](docs/releases/v0.2.2.md) und SHA256 im Release.

## 0.2.1 (26.11.2026) – Fehlerkorrektur: Löschung von Serverbuchungen
- Android-Fehler behoben: Bei `DELETE /api/mobile/v1/bookings/{id}` wird auch dann ein gültiges leeres JSON-Objekt übertragen, wenn der verschlüsselt gespeicherte Auftrag bisher `data: null` enthält. Der Server erwartet ein JSON-Objekt; UUID, Revision und Ziel bleiben unverändert.
- Archivieren von Serverregeln sendet weiterhin den notwendigen `confirm_title` und wird durch die Änderung nicht beeinflusst.
- Fehlerantworten des Servers nennen jetzt zusätzlich dessen konkrete Begründung (falls vorhanden) und offene Schreibaufträge zeigen die Ziel-API-Adresse.
- Vor der ausdrücklichen Wiederholung eines Löschauftrags fordert die App eine Kontrolle des Serverzustands und eine Bestätigung. Kein automatischer Wiederholungsversuch; unklare Ergebnisse bleiben gesperrt.
- Reguläre Wartungsversion 0.2.1 auf Basis von 0.2.0 mit unveränderter Paketkennung und demselben Release-Signaturzertifikat. Android-versionCode 20100 (zuvor 20000), keine Migration der Finanzdaten.

## 0.2.0 (26.11.2026) – Erstes reguläres Android-Release
- Entwicklungsfunktionen aus Alpha 32–37 als reguläre Version 0.2.0 zusammengefasst: einheitliche Oberfläche, Monatsvergleich, Historie mit SVG-Diagrammen, wiederkehrende Serverregeln und direkter Kontostandsabgleich.
- GitHub Actions veröffentlicht die signierte APK nun **ohne Pre-release-Markierung** und mit vollständigen zweisprachigen [Änderungsnotizen](docs/releases/v0.2.0.md), SHA256-Prüfsumme und Tag-Quelltext.
- Native Android-Versionsnummer monoton von 36 auf 20000 erhöht; Paketkennung, Keystore, Finanzdaten, Backupformat und Schnittstellen bleiben unverändert.
- Historische Alpha-Releases erhalten nachträglich eigene ausführliche Release-Notizen; deren historische Tags und Prerelease-Kennzeichnung bleiben erhalten.
- Bestehende automatische Tests und der signierte Build werden vor der Veröffentlichung ausgeführt; ein realer Gerätetest ist weiterhin erforderlich.

## 0.1.0-alpha.37 (26.11.2026) – Kontostandsabgleich direkt in Android (main)
- **Dokumentationsbereinigung:** Nicht mehr benötigte Alpha-Testpläne, alte Mobile-API-Übergaben und überholte Planungsdokumente aus `docs/` entfernt. READMEs, Entwicklungs-, Installations-, Sicherheits- und Release-Hinweise auf aktuellen Stand gebracht, ohne neue Version oder App-Datenänderung.
- Die vorhandene Kontostandsabgleich-Maske steht nun ohne Web-Weiterleitung auch im Dashboard-Servermodus zur Verfügung. Lokale Finanzdaten und deren Abgleichroutine bleiben unverändert.
- Voraussetzung: `features.account_reconciliation === true`, authentifizierte Schreibberechtigung und `finance_mode=web`. Nur aktive Konten mit gültigem Ist-Saldo auswählbar.
- Eingabe und Vorschau für signierte Ist-Kontostände mit 0–3 Nachkommastellen. Der Server berechnet und bucht die Differenz über den eigenen geschützten Endpunkt.
- Vor jedem POST wird der exakte Auftrag mit UUID verschlüsselt gespeichert; unklare Antworten erlauben ausschließlich einen ausdrücklich ausgelösten identischen Wiederholungsversuch.
- Bei HTTP 409 wird der Serverkontostand neu gelesen und bei Änderungen eine erneute ausdrückliche Bestätigung verlangt. Positive, negative und Null-Differenzen sowie unveränderte Beträge werden entsprechend der Serverantwort gemeldet.
- Nach Bestätigung werden Serverkonten, Buchungsseiten und vollständige Monatsauswertungen aktualisiert. Kein lokaler Datentransfer, keine Änderung von Backupformat oder Dashboard-API.
- Alpha 32–37 aus `developer` auf `main` übernommen; Signatur-Prerelease wird über den vorhandenen GitHub-Workflow erstellt. Historische Meilenstein-Testpläne aus `docs/` entfernt; sie sind in der Git-Historie weiterhin verfügbar. Geräteprüfung ausstehend.

## 0.1.0-alpha.36 (26.11.2026) – Diagramme in der Android-Historie repariert (developer)
- Das leere Diagrammfeld über der Kategorienliste wurde behoben: Kreissegmente werden in Android WebView als SVG statt als durch die App-Sicherheitsrichtlinie gesperrter Inline-CSS-Farbverlauf gezeichnet.
- Auch die Einnahmen-/Ausgabenbalken der Monatsübersicht verwenden jetzt SVG und korrekte proportionale Balkenbreiten ohne Inline-Style-Attribute.
- Kategorienfarben in der Legende und die Abstände auf schmalen Displays wurden angepasst, ohne Kategorien auszublenden.
- Die bestehende Content-Security-Policy bleibt streng; keine Freigabe von `unsafe-inline`, keine externen Diagrammbibliotheken.
- Gemeinsame Anzeige lokal und Server; Datenmodelle, Backups, Buchungs-APIs und Dashboard bleiben unverändert. Geräteprüfung ausstehend.

## 0.1.0-alpha.35 (26.11.2026) – Historische Auswertung statt Monatsansicht (developer)
- Der Reiter **„Monat“** wird zu **„Historie“**. Die Ansicht übernimmt die Struktur der mobilen Dashboard-Historie mit Kennzahlen, Monatsbalken sowie getrennten Kategorien-Kreisdiagrammen für Einnahmen und Ausgaben.
- Gemeinsame Android-Oberfläche für lokale SQLite-Daten und autoritative Monatsdaten der Dashboard-Mobile-API. Filter für bis zu 36 Monate, Währung, Konto und Kategorie.
- Die neue API `/api/mobile/v1/reports/monthly` wird nur mit exakt aktivierter Capability `monthly_reports: true` verwendet. Bei Fehlern oder fehlender Funktion keine Berechnung vermeintlich vollständiger Monatswerte aus paginierten Einzelbuchungen.
- Höchste Einzelbuchungen erscheinen im Servermodus erst nach optionaler `highlights`-Ergänzung der API; bis dahin wird deren Verfügbarkeit klar angezeigt. Lokal werden sie aus vollständigen Gerätedaten ermittelt.
- Auch der Monatsvergleich der Server-Startseite verwendet jetzt ausschließlich vollständige API-Monatswerte. Keine Änderungen an lokalen Datenbanken, Sicherungen oder Server-Schreiboperationen.
- Nur `developer`; Debug-Testbuild; kein Merge nach `main`. Geräteprüfung noch ausstehend.

## 0.1.0-alpha.34 (26.11.2026) – Monatsvergleich, Kontenübersicht und verlässliche Verlaufskennzeichnung (developer)
- Startseiten beider Datenquellen: frei wählbare Monate 1 und 2, Währung, Konto und Kategorie sowie eine gemeinsame grafische Gegenüberstellung von Einnahmen und Ausgaben.
- Serverkonten nach aktiven Konten mit Saldo, inaktiven Konten und Nullkonten gegliedert. Ein Verweis öffnet den Kontostandsabgleich im Dashboard; kein ungesicherter Saldo-Schreibvorgang über die vorhandene Buchungs-API.
- Server-Reiter „Monat“: Monate ohne vollständig geladene Historie werden nicht länger als verlässliche 0 € oder durch volle Balken dargestellt. Teilzahlen sind als vorläufig erkennbar; weitere Serverseiten lassen sich kontrolliert nachladen.
- Währungsbezogene Filter verhindern die Addition verschiedener Währungen in Monatsauswertungen; bestehende Lese-/Schreibrechte und die Trennung lokaler und Serverdaten bleiben unverändert.
- Kein Dashboard-Update, keine Migration von Finanzdaten, keine Änderung der Sicherungsformate. Eine echte vollständige Monatsauswertung benötigt langfristig einen dedizierten Mobile-API-Endpunkt.

## 0.1.0-alpha.33 (26.11.2026) – Tastaturfreundliche Empfänger- und Kategorieauswahl (developer)
- Einheitliche, kompakte Suchvorschläge beim Anlegen und Bearbeiten von **lokalen Buchungen und Regeln** sowie **Serverbuchungen und Serverregeln**.
- Vorschlagslisten werden wie in der mobilen Dashboard-Webansicht anhand des sichtbaren Bildschirmbereichs inklusive Android-Bildschirmtastatur oberhalb oder unterhalb des Eingabefelds positioniert. Maximal etwa vier Treffer gleichzeitig sichtbar, weitere per Scrollen.
- Beim Öffnen werden häufig verwendete Empfänger und Kategorien bevorzugt; die Suche berücksichtigt Wortanfänge, Groß-/Kleinschreibung und Akzentzeichen. Ausgewählte Werte lassen sich durch einfaches Weitertippen ersetzen.
- Neue Empfängernamen bleiben als Freitext möglich. Kategorien müssen weiterhin explizit ausgewählt werden; lokale neue Kategorien können wie bisher angelegt werden. Die bestehende Trennung lokaler und serverbasierter Finanzdaten bleibt erhalten.
- Kein Dashboard-Update und keine Änderung von Datenbanken, Backups oder Schreib-APIs. Ausschließlich Debug-Testbuild auf `developer`; Android-Geräteprüfung steht aus.

## 0.1.0-alpha.32 (26.11.2026) – Einheitliche Oberfläche und Vorbereitung wiederkehrender Serverregeln (developer)
- **Einheitliche Oberfläche:** Lokale und serverbasierte Buchungen verwenden gemeinsame Buchungskarten mit gleichen Farben, Statussymbolen, Abständen, einklappbaren Details und Schaltflächengrößen.
- **Serverübersicht:** Gleiche Struktur wie lokal mit Kontoständen, Monatsbereich, Buchungssuche sowie Filter- und Sortiermöglichkeiten. Auswertungen auf Grundlage nur geladener API-Seiten werden als möglicherweise unvollständig gekennzeichnet.
- **Wiederkehrende Serverregeln:** Android-Oberfläche für Anzeigen, Anlegen, Bearbeiten, Pausieren, manuelle/automatische Modi, bestätigte fällige Buchungen und Archivierung vorbereitet. Lokale Regeln bleiben strikt getrennt.
- **API-Abhängigkeit:** Die Funktionen bleiben deaktiviert, bis das Dashboard die vollständige Mobile-API unter `features.recurring_rules: true` freigibt. Der API-Vertrag einschließlich Rechten, Administratorfreigabe, `If-Match` und Idempotenz ist dokumentiert; die Server-Endpunkte werden dadurch noch nicht bereitgestellt.
- **Sicherheit und Datenbestand:** Bestehende Berechtigungsprüfungen, ausstehende Schreibaufträge und getrennte Datenquellen bleiben erhalten. Keine Migration lokaler Finanzdaten und keine Änderung des Finanzbackups oder Dashboards.
- **Veröffentlichung:** Ausschließlich Entwicklungsstand auf `developer` mit Debug-Test-APK, kein signierter Release auf `main`. Die Android-Geräteprüfung steht aus.

## 0.1.0-alpha.31 (23.11.2026) – Copyright und Quellcode-Hinweise
- Eigener Quellcode, native Android-Klassen, Skripte und Tests mit `SPDX-License-Identifier: GPL-2.0-only` sowie `Copyright (C) 2026 René Fieler (RenFie)` gekennzeichnet, passend zur jeweiligen Dateisyntax. Drittanbieter- und generierter Code bleibt unverändert.
- Unter Mehr → GPLv2 · Rechte & Pflichten steht der volle Name sichtbar; ebenso im offline verfügbaren Lizenzdialog. Keine Änderung des GNU-GPLv2-Lizenzvolltexts.
- README und NOTICE auf Deutsch und Englisch aktualisiert. App-ID, Datenbankschema, Sicherung und Financisto-Export unverändert.
- Signierter Android-GitHub-Release wird durch die neue Versionsnummer automatisch angefordert.
- Veraltete Anweisung im historischen Alpha-21-Testplan durch neutrale Testdokumentation ersetzt.

## 0.1.0-alpha.30 (23.11.2026) – Systemleisten, GPLv2 und automatische signierte Releases
- Android 15/16: `MainActivity` behandelt Statusleiste, Kameraaussparung, Systemnavigation und Bildschirmtastatur mit genau einem nativen WindowInsets-Mechanismus am Content-Root. Die konkurrierende Capacitor-SystemBars-Inset-Behandlung wird deaktiviert; CSS-Safe-Area bleibt auf Web/PWA beschränkt.
- In den Einstellungen („Mehr“) stehen GPLv2-Rechte und -Pflichten bei Weitergabe bereits sichtbar. Der vollständige GPL-Text und Copyright-/Fremdsoftwarehinweise bleiben offline im Volltext-Dialog.
- Neue Android-Versionsnummern auf GitHub `main` lösen nach bestandenen Tests und Signaturprüfung automatisch den signierten Prerelease inkl. SHA256 aus; andere Commits erzeugen nur Debug-Test-APKs.
- Bestehende Paketkennung `de.fielanzen.offline`, Android-Datenbank und funktionierender vollständiger Financisto-Export bleiben unverändert. Kein Dashboard-Update.
- Gerätetest auf Samsung Galaxy S26 und Signaturwechsel von einer bestehenden Debug-App müssen weiterhin separat geprüft werden.

## 0.1.0-alpha.28 – Übersicht, Suche, Nachladen und Android-Statusleiste
- Sowohl lokale als auch serverseitige Übersicht übernehmen die Buchungsmenge (30/50/100) und die Sortiereinstellung.
- Suche in der Übersicht und unter Buchungen, jeweils ohne Eingabefeld bei jedem Tastendruck neu aufzubauen.
- Auf beiden Seiten lassen sich Buchungen schrittweise nachladen. Server: Suche ausschließlich in geladenen API-Seiten; ältere Seiten werden auf Wunsch nachgeladen.
- Android-Statusleiste: nativer Systemleisten-Abstand anhand der WindowInsets (kein fixer Wert); Browser-/PWA-Fallback über CSS-safe-area. Dialoge und Navigation berücksichtigt.
- Finanz-/Financisto-Export aus Alpha 27 unverändert, kein Dashboard-Update.

## 0.1.0-alpha.27
- Kompakte Serverbuchungsliste mit Detailaufklappen und Buchungsart-Badges.
- Gemeinsame Sortierung/30-50-100-Anzeige in den Einstellungen.
- Gleichgroße Empfänger- und Kategorie-Suchfelder.
- Native optionale Android-Biometrie-/Geräte-PIN-App-Sperre.
- Financisto-Export der Alpha 26 unverändert.

## 0.1.0-alpha.26 – Jeder Financisto-Export vollständig
- Terminexport kann durch keine alte Einstellung mehr deaktiviert werden; manuelle/automatische/Teilen-Sicherung verwenden einheitlich vollständigen Export.
- Checkbox, Auswahlspeicherung, Bestätigungsdialog und zugehöriger Beschreibungskontext entfernt.
- Konvertierungsfehler bei nicht abbildbaren Regeln bleiben sichtbar; keine stillen Teil-Backups.

## 0.1.0-alpha.25 – Financisto-Terminausgabe angeglichen
- Terminvorschläge mit Financisto-Status PN, 12:00-Anker und aktuellem last_recurrence statt Status UR.
- Enddatum nach RFC-2445 als yyyyMMddT000000, monatliche Felder am funktionierenden Dashboard-Export ausgerichtet.
- Beim Rückexport mit Originaldatei bleiben native Terminvorlagen erhalten.
- Importprüfung zählt Terminvorlagen nach Erzeugung erneut und bricht bei Abweichung ab.
- Test mit 14.959 Buchungen und sieben Terminvorlagen; tatsächlicher Import in Original-Financisto bleibt auf dem Gerät zu bestätigen.

## 0.1.0-alpha.24 – Server-Konto und Buchungsdialog, Export-Hinweis

- Pro Dashboard-Server getrenntes geräteseitiges Standardkonto; neue Serverbuchungen starten mit diesem Konto.
- Serverbuchungen: Kategorie und Empfänger als Suchfelder mit begrenzten Vorschlägen statt langen nativen Listen.
- Vorschlagslisten öffnen auf schmalen Bildschirmen oberhalb des Eingabefeldes, damit die Bildschirmtastatur sie weniger verdeckt.
- Bei manueller Financisto-Sicherung wird bei vorhandenen, aber ausgeschlossenen wiederkehrenden Regeln ausdrücklich nachgefragt. Zustimmung aktiviert den Vorlagenexport dauerhaft; Abbruch verhindert eine unvollständige Sicherung.
- Finanzregel: Im Original-Financisto können auch deaktivierte Regeln aktiviert werden. Zuerst in separater TESTinstallation importieren.
- Paket-ID und SQLite-Format unverändert; VersionCode 24.

## 0.1.0-alpha.23 – Keystore-Fehler und klarer Datenquellenwechsel

- AndroidKeystore AES/GCM mit `setRandomizedEncryptionRequired(true)`: keinen externen IV mehr beim Verschlüsseln übergeben. Der IV wird vom Android Keystore erzeugt und im bisherigen `v1:`-Format mitgespeichert. Dadurch kein `InvalidAlgorithmParameterException` beim Speichern des Geräte-API-Schlüssels.
- Nach erfolgreicher API-Verbindung eine **separate, sichtbare Servervorschau**; Aktivierung nur durch „Servermodus aktivieren“. Ohne Bestätigung bleibt der Modus LOKAL.
- Auf allen Reitern klarer Datenquellenstatus; im Servermodus „Zu Lokal wechseln“ sofort sichtbar.
- Kein automatisches Vermischen oder Übertragen lokaler Buchungen. Die bereits lokal erfasste Testbuchung wird nicht automatisch auf den Server kopiert.
- Kein SQLite-Migrationsbedarf; Paket-ID unverändert; Android `versionCode 23`.
- Hinweis auf explizit aktivierbaren Financisto-Terminexport; unveränderter Standard ohne Terminvorlagen.
- Build-/Teststatus: Quellcode-/Regressionsprüfung lokal. Android-Geräteprüfung der Keystore-Reparatur steht aus.

## 0.1.0-alpha.22 – Einfacher Dashboard-Verbindungsablauf

- Lokalmodus: Verbindungseinstellungen zeigen eine einzige primäre Aktion „Verbinden“.
- Der Klick prüft API, Schlüssel und Servervorschau; der Wechsel in den Servermodus erfordert weiterhin eine ausdrückliche Bestätigung.
- Bereits gespeicherte Schlüssel können für dieselbe Serveradresse wiederverwendet werden; keine erneute Eingabe erforderlich.
- Bei einer ausdrücklich erkannten Client-Zertifikatsanforderung (z.B. nginx: „No required SSL certificate was sent“) öffnet die App Androids KeyChain-Auswahl und wiederholt den lesenden Verbindungsaufbau genau einmal.
- Normale HTTPS-Server benötigen kein Zertifikat; HTTP 400 ohne eindeutigen Zertifikatshinweis, 401, Netzfehler etc. lösen keine automatische Auswahl aus.
- Manuelle Zertifikatsauswahl und Freigabeaufhebung sind unter „Erweiterte Verbindungseinstellungen“ verborgen; weitere Verbindungsaktionen im Servermodus ebenfalls.
- Unveränderte lokale SQLite-Daten, Buchungen, Finanzregeln, API-Schreibprotokolle, Idempotenz und Exportregeln.
- Echter Android-Gerätetest und nativer mTLS-Build stehen aus; automatische Auswahl bei nichtssagendem TLS-Handshake-Fehler kann nicht erzwungen werden, manuelle Fallback-Auswahl bleibt möglich.

## 0.1.0-alpha.21 – Signierte Serverbeträge und optionaler Financisto-Terminexport
- Dashboard-Buchungen: signierte `amount_minor` beim LESEN sicher normalisieren, keine unkontrollierte Umrechnung; API-SCHREIBEN weiterhin positive Minor Units.
- Getrennte Statusmeldung nach gültigem /session, falls Abruf/Validierung der Buchungsliste fehlschlägt.
- Eigene, standardmäßig ausgeschaltete Exportoption für geplante/wiederkehrende Regeln in Financisto (is_template=2, Recurrence-Format des Originalprojekts).
- Warnung vor Aktivierung deaktivierter Termine beim Import; nicht verlustfrei abbildbare Wiederholungen brechen die geplante Exportoption ab.
- Alpha-20-JSON-Sicherungen kompatibel; lokale SQLite-Daten und Dashboard-Server unverändert.
- Neue Tests für negative Beträge, Terminvorlagen, Original-SQLite-Schema und große Exportdatenbestände.

## 0.1.0-alpha.20 – Original-Financisto-Währungsformat und optionales Android-mTLS
- Korrektur: Financisto-Centbeträge zeigen wieder sichtbare Dezimal-/Tausendertrennzeichen (Währungsformat mit quotierten Separatoren).
- Auto-Backup-Cache wird aufgrund neuer Exportkennung verworfen und vor weiterer Ausgabe neu vorbereitet.
- Android-KeyChain-Client-Zertifikat kann für den Dashboard-Host explizit ausgewählt werden; private Schlüssel verbleiben in Android.
- Native mTLS-Anfragen validieren TLS-Zertifikat/Hostnamen und leiten Bearer-Schlüssel nicht per Redirect um.
- Offline-Datenbank und vorhandene Daten bleiben unverändert.
- API-Erkennung meldet HTTP 400 mit Hinweis auf möglichen mTLS-Proxy; eine gültige API-Authentifizierung bleibt erforderlich.

# FieLanzen Offline 0.1.0-alpha.19 – Offizieller Android-Entwicklungschat

**Basis: Alpha 18 aus dem Android-Chat; keine Alpha-19-Quellen aus dem Dashboard-Chat.**

## Export
- Standalone-Financisto-Header auf nachweislich funktionierendes Dashboard-Format 117 / 1.8.2 / 217 angeglichen.
- Vor Export zusätzliche strenge Pflichfeldprüfung, insbesondere `currency.title` und Konten.
- Exporter-Kennung 19; die Native-Bridge validiert entpackten Dateiinhalt auch vor Hintergrundexport und verwirft alte Alpha-18-Stagingdateien.
- Android-Wiederherstellung: kein MIME-Filter, Dateiinhaltsprüfung bleibt erhalten.
- Echtes Wiederherstellen in ursprünglichem Financisto/Financisto Holo **noch auf Gerät zu bestätigen**.

## Optionaler Dashboard-Servermodus
- `GET /capabilities`, `/session`, `/accounts`, `/categories`, `/payees`, `/bookings` mit Paginierung.
- Schreiboperationen `POST/PUT/DELETE /bookings`; Idempotency-Key als UUID, PUT/DELETE mit If-Match.
- AES-GCM + AndroidKeystore für API-Schlüssel und offene Schreibaufträge.
- Schaltbare vollständig getrennte Datenquelle; kein automatisches Vermischen, Hochladen, Synchronisieren oder Zurückfallen auf Offline-Daten.
- Schutz vor doppelten Buchungen bei unsicherem Netzwerkausgang; keine stillen Retries.
- Keine zusätzlichen Berechtigungen durch den API-Schlüssel: Server prüft Benutzer und Modus.
- Lokale SQLite-Struktur, bestehender App-Package-Name und Debugsignaturweg unverändert.

## Tests und Grenzen
- Unabhängige Original-Financisto-SQLite-Simulation, bestehende Regressionstests, neue API-Sicherheits- und Exportprüfungen.
- Echte API-Antworten des Dashboard 1.9.58-dev.16, Geräte-Speicher, realer Financisto-Rückimport und Android-APK-Build müssen auf der Ziel-VM/dem Galaxy S26 bestätigt werden.

## 0.1.0-alpha.29 (23.11.2026)
- Unter Mehr → Lizenz & Open Source vollständige GPLv2 offline verfügbar, mit Rechte-/Pflichtenübersicht und Hinweisen in Deutsch und Englisch; in beiden Datenquellen.
- GitHub Actions baut automatisch eine Debug-APK; signierte GitHub-Vorabveröffentlichungen ausschließlich mit eigenen, als Secrets hinterlegten Signaturschlüsseln.
- Android versionCode wird aus der Alpha-Versionsnummer abgeleitet; keine Änderungen am Finanzbackupformat.
