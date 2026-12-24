# FieLanzen Offline – Bankbenachrichtigungen (Test / diagnosis)

**Historisch:** Diese Anleitung beschreibt ausschließlich die frühere Testversion. Für 0.2.14 siehe README und Release Notes.

Version: 0.2.14-dev.5 · branch: test/bank-notifications
Android: de.fielanzen.offline · versionCode: 21305

## Deutsch

Diese experimentelle Version wird ausschließlich als signiertes GitHub-Actions-Artefakt gebaut. Sie ist kein reguläres Release. Hauptbranch und Finanzdashboard bleiben unverändert.

### Neu in dev.5: Android-Speicherfehler behoben
- Die native Normalisierung des Empfängers verwendete einen Java-spezifischen Regex-Schalter, den Androids ICU-Engine ablehnt. Diese Stelle arbeitet jetzt ohne reguläre Ausdrücke und behandelt Leerzeichen wie die Web-App.
- Bei unerwarteten Speicherproblemen wird ein eindeutiger technischer Fehlercode ohne Finanzdaten ausgegeben. Vorhandene Diagnosen/Zuordnungen bleiben erhalten; keine echten Buchungen.
- Wiederhole die Zuordnung für Testanbieter → Miete einmal und prüfe die Folge-Lastschrift mit anderem Betrag.

### Neu in dev.4: zuverlässiges Speichern

- Zuordnung und Simulationsstatus werden gemeinsam verschlüsselt gespeichert. Erst nach erneutem Lesen und Prüfung beider Daten erscheint die Bestätigung. Fehler bleiben direkt oberhalb der Schaltfläche sichtbar.
- Empfänger dürfen auch als freier Zuordnungstext gespeichert werden (z. B. „Miete“). Das erzeugt keinen neuen Stammdatensatz. Ein freier Text ist weiterhin nur ein überprüfbarer Vorschlagswert.
- Bereits simulierte, eindeutig erkannte Testmeldungen lassen sich unter Buchungen → Buchungsvorschläge → Bereits simulierte Tests erneut öffnen und zuordnen. Kein Löschen der Diagnose nötig.
- Test: Lastschrift (Testanbieter, 29,99 EUR) prüfen, Kategorie und Empfänger Miete wählen, Haken setzen, **Zuordnung speichern & simulieren**. Bestätigung prüfen. Im Profil Fiktive Testmeldungen steht die Regel Testanbieter → Miete. App neu öffnen und Android-Testmeldung **Lastschrift – anderer Betrag** (31,25 EUR) senden. Die Regel muss erneut vorausfüllen; ein eventuell gespeichertes Standardkonto ebenfalls. Keine Finanzbuchung.

### Neu in dev.3: Bankprofile und Zuordnungen

- Unter **Mehr → Automatischer Buchungsimport → Konten & Zuordnungsregeln** zuerst das Profil wählen: **Fiktive Testmeldungen** für die eingebauten Tests oder comdirect für echte Bankmeldungen. Die beiden Profile sind strikt getrennt.
- Ein optionales Standard-EUR-Konto pro Profil und Datenquelle speichern. Bei mehreren Konten derselben Bank-App ohne eindeutiges Kontomerkmal kein pauschales Standardkonto wählen.
- Manuell eine Regel für den **exakten erkannten Namen und die Buchungsart** anlegen. Kategorie einschließlich Unterkategorien und optional einen vorhandenen Empfänger auswählen. Leer bedeutet: Meldungsname beibehalten. Die Zuordnung ist unabhängig vom Betrag; Groß-/Kleinschreibung und Leerraum werden normalisiert, keine Teilwortsuche.
- Alternativ bei der Prüfung einer eindeutig erkannten Meldung **Empfänger- und Kategoriezuordnung merken** aktivieren und simulieren. Nur ausdrückliche Bestätigung speichert die Regel; keine automatische Lernfunktion ohne Bestätigung. Bei möglichem Duplikat oder mehrdeutiger Erkennung wird nicht gelernt.
- Weitere Meldung desselben Typs erzeugen, Buchungen öffnen und prüfen, ob Konto, Kategorie und Empfänger vorausgefüllt sind. Ggf. eine Doppelmeldung erzeugen: Sie darf nicht als vollständig automatisch zuordenbar gelten.
- Regeln werden separat verschlüsselt auf dem Gerät gespeichert, nicht in der SQLite-Finanzdatenbank oder im Dashboard. Lokale Regeln, Serverregeln (je Geräteschlüssel/Server) und Bankprofile sind getrennt. Bei Wechsel des Geräteschlüssels neue Zuordnungen einrichten. Umbenannte, gelöschte oder deaktivierte Stammdaten müssen neu gewählt werden. Die Diagnose löschen löscht die Regeln nicht; über **Alle Zuordnungen dieses Geräts löschen** können alle Regel-Speicher getrennt gelöscht werden.
- Vollständig zugeordnete Vorschläge bleiben manuell zu bestätigende **Simulationen**. Es existiert weiterhin kein echter automatischer Buchungsvorgang.
- Die Übersicht hebt Kontostände in beiden Datenmodi durch größere Überschrift, Kontrast und Aufklapppfeil hervor.

### Neu in dev.2: Buchungsvorschläge

- Auf **Buchungen** erscheint oberhalb des Verlaufs eine aufklappbare Vorschlagsliste (Bankmeldungen und fiktive Testmeldungen getrennt).
- Bereits erfasste dev.1-Diagnosen bleiben erhalten und erscheinen als offene Vorschläge, sofern sie nicht abgelaufen sind.
- **Prüfen** öffnet eine separate, an die normale Buchungsmaske angelehnte Testmaske: Betrag, Art, Empfänger und Meldungsdatum sind soweit erkannt vorausgefüllt. Konto und Kategorie bewusst auswählen. Alle Kategorien einschließlich Unterkategorien und Empfänger durchsuchen oder über den Pfeil durchblättern. Nur aktive EUR-Konten der jeweiligen Datenquelle stehen zur Auswahl.
- **Buchung simulieren** validiert Eingaben und markiert ausschließlich die verschlüsselte Diagnose als bearbeitet. **Verwerfen** schließt einen Vorschlag ohne Simulation. Mögliche Duplikate erfordern ausdrückliche Bestätigung oder Verwerfen. Eingaben der Prüfmaske werden nicht als Buchung gespeichert; mit ausdrücklicher Lernbestätigung können seit dev.3 Zuordnungsregeln gespeichert werden; es wird kein Empfänger neu angelegt, kein Finanzdatensatz geschrieben und keine API-Buchung gesendet.
- Die Liste aktualisiert sich beim Öffnen, bei App-Rückkehr und über Aktualisieren. Der Diagnosebereich unter Mehr bleibt erhalten.
- Auch echte Bankmeldungen sind in dieser Phase nur Testvorschläge; Kontozuordnung und Lernen sind seit dev.3 simuliert; tatsächliche Formatvalidierung und echtes Buchen folgen später.

### Testumfang
- Bankprofile mit eigener verifizierter Android-Paketkennung und austauschbarer Erkennungslogik, einzeln aktivierbar. Derzeit ist nur comdirect (de.comdirect.app) als vorläufiges Profil implementiert. Andere Banken folgen erst nach Prüfung ihrer tatsächlichen Benachrichtigungsformate.
- Fiktive Kartenzahlung, Lastschrift, Geldeingang und doppelte Meldung: direkter In-App-Test oder echte Android-Testbenachrichtigung.
- Nur Diagnose: Erkennung des Betrags und der möglichen Buchungsrichtung, optional Empfänger sowie Markierung ähnlicher Meldungen. Konto/Kategorie können im Vorschlagsdialog testweise gewählt oder anhand der dev.3-Regeln vorausgefüllt werden, keine echten Buchungen, kein Mobile-API-Schreibzugriff.
- Bankprofile sind standardmäßig deaktiviert. Android-Benachrichtigungszugriff erst nach bewusster Freigabe. Nicht unterstützte Apps und erkennbare Sicherheitsmeldungen werden nicht erfasst.
- Diagnoseeinträge separat verschlüsselt, maximal 30, beim Zugriff Bereinigung nach sieben Tagen. Persönliche Informationen können trotz Maskierung vorhanden sein; vor Weitergabe prüfen. Löschen im Testbereich möglich.

### Installation und Prüfung
1. Backup der produktiven App erstellen. Das ZIP-Artefakt unter Actions herunterladen, entpacken und die signierte BANK-TEST-APK über 0.2.13, dev.1 oder dev.2 installieren. Nicht deinstallieren. Android verhindert in der Regel ein anschließendes Downgrade auf 0.2.13. Ein späteres stabiles 0.2.14 kann über diese Testversion installiert werden.
2. App öffnen, **Mehr → Automatischer Buchungsimport** aufklappen.
3. Kartenzahlung auswählen und **Test in der App** drücken. Erwartet: 42,85 EUR, Ausgabe, REWE. Lastschrift: 29,99 EUR. Geldeingang: 1.250,00 EUR. Doppeltest: zweifache Zustellung markieren. Keine Buchung darf entstehen.
4. Über **Benachrichtigungszugriff öffnen** die Android-Freigabe für FieLanzen erteilen. Zurückkehren und den Status aktualisieren, bis der Dienst verbunden ist.
5. **Android-Testmeldung senden** wählen; Android-Benachrichtigungsberechtigung auf Anfrage zulassen. Die Meldung sollte erscheinen und nach kurzer Zeit in der Diagnoseliste stehen. Bei Doppeltest zwei getrennte Zustellungen mit Hinweis auf Ähnlichkeit prüfen.
6. Zu **Buchungen** wechseln. Mindestens eine Testmeldung prüfen, ein Konto und eine Kategorie auswählen und **Buchung simulieren**. Prüfen, dass der offene Vorschlag verschwindet, die Diagnose als bearbeitet erscheint und Salden, Buchungsliste sowie Empfänger unverändert sind. Bei der doppelten Meldung entweder verwerfen oder explizit bestätigen; Abbrechen ändert nichts. Zum erneuten Test weitere Android-Testmeldungen senden.
7. comdirect-Profil freiwillig einschalten. Bei der nächsten ohnehin stattfindenden Kontobewegung prüfen, ob eine echte Meldung erkannt wird. Kein Kauf nötig. Das tatsächliche Format ist noch nicht verifiziert; ignorierte Meldungen zeigen nur einen Zähler (keinen Text).
8. Bankprofil deaktivieren, gespeicherte Diagnose löschen und Android-Zugriff widerrufen, wenn der Test beendet ist. Eine reguläre Veröffentlichung erfolgt erst nach gesonderter Freigabe.

## English

### New in dev.5
Fix Android's ICU-incompatible merchant normalization. Unicode whitespace is now processed without regex and matches the web app. Mapping failures display a safe technical stage code. No finance records are changed.

### New in dev.4
Learning and the simulation state are committed together; confirmation requires separate read-back of both. Failures remain visible above the submit button. A free-text payee alias is allowed in a mapping, but creates no master record and still requires review. Previously simulated clear test notifications can be reopened. Test a direct debit mapping for Testanbieter, restart the app, and send “Direct debit – different amount” (EUR 31.25) to check reuse. The dashboard remains read-only; no booking is created.


Experimental diagnosis only, distributed as a signed Actions artifact, not a public release. The main branch and dashboard remain unchanged. Back up your data before installing over 0.2.13; downgrading normally is not possible. A future stable 0.2.14 can update this build.

Open **More → Automatic booking import**. Run the in-app fixtures first (card payment EUR 42.85, direct debit EUR 29.99, incoming EUR 1,250.00, duplicate). Then grant Android notification access and send actual Android test notifications, granting permission to post them if prompted. Verify the local diagnostic list. No booking or server write should occur.

Bank profiles are opt-in, package-based and extensible. Only a provisional comdirect profile is included; its real notification format still needs validation. Enable it only if desired and wait for an ordinary transaction. Other banks need verified formats. Unrelated apps and recognizable security notifications are ignored. Diagnostics are stored separately and encrypted, bounded to 30 entries and pruned after seven days on access. Review for personal information before sharing. Clear them and revoke access when finished.

### New in dev.2
The Bookings page contains a separate proposal inbox with distinct real-bank and fictitious test groups. Existing dev.1 diagnostic rows are reused. Review opens a read-only-master-data preview in the style of the regular booking form. Select an active EUR account and matching category, edit the recognized fields and simulate; the action only marks the encrypted diagnostic as reviewed, retains no edited fields and sends no financial writes. Dismiss removes a proposal from the open list. Duplicate review requires confirmation. Real notifications are also preview-only. Refresh by opening Bookings, returning to the app or using Refresh.


### New in dev.3

Under More → Automatic booking import → Accounts & mapping rules, pick the fictitious test profile or an explicitly supported bank. Configure an optional default EUR account and rules matching the exact recognized merchant and direction. Choose an existing category and optional replacement payee. Alternatively explicitly tick “Remember payee and category mapping” on a clear, nonduplicate proposal and simulate. Subsequent matching proposals prefill the recognized data plus valid mappings. Test and real profiles, local data and individual dashboard keys/endpoints are isolated. Renamed or missing master data must be reselected. Mappings are separately encrypted on-device, not finance records; clearing diagnostics does not clear mappings. Clear all mappings explicitly in settings. All confirmations remain simulations, no financial write. Account balances on the overview have a more prominent heading in both modes.
