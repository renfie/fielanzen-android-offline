# FieLanzen Offline – Bankbenachrichtigungen (Test / diagnosis)

Version: 0.2.14-dev.2 · branch: test/bank-notifications
Android: de.fielanzen.offline · versionCode: 21302

## Deutsch

Diese experimentelle Version wird ausschließlich als signiertes GitHub-Actions-Artefakt gebaut. Sie ist kein reguläres Release. Hauptbranch und Finanzdashboard bleiben unverändert.

### Neu in dev.2: Buchungsvorschläge

- Auf **Buchungen** erscheint oberhalb des Verlaufs eine aufklappbare Vorschlagsliste (Bankmeldungen und fiktive Testmeldungen getrennt).
- Bereits erfasste dev.1-Diagnosen bleiben erhalten und erscheinen als offene Vorschläge, sofern sie nicht abgelaufen sind.
- **Prüfen** öffnet eine separate, an die normale Buchungsmaske angelehnte Testmaske: Betrag, Art, Empfänger und Meldungsdatum sind soweit erkannt vorausgefüllt. Konto und Kategorie bewusst auswählen. Alle Kategorien einschließlich Unterkategorien und Empfänger durchsuchen oder über den Pfeil durchblättern. Nur aktive EUR-Konten der jeweiligen Datenquelle stehen zur Auswahl.
- **Buchung simulieren** validiert Eingaben und markiert ausschließlich die verschlüsselte Diagnose als bearbeitet. **Verwerfen** schließt einen Vorschlag ohne Simulation. Mögliche Duplikate erfordern ausdrückliche Bestätigung oder Verwerfen. Eingaben der Prüfmaske werden nicht gespeichert; es wird kein Empfänger neu angelegt, kein Finanzdatensatz geschrieben und keine API-Buchung gesendet.
- Die Liste aktualisiert sich beim Öffnen, bei App-Rückkehr und über Aktualisieren. Der Diagnosebereich unter Mehr bleibt erhalten.
- Auch echte Bankmeldungen sind in dieser Phase nur Testvorschläge; automatisches Buchen, Kontozuordnung, Lernen und tatsächliche Formatvalidierung folgen in einer späteren Testphase.

### Testumfang
- Bankprofile mit eigener verifizierter Android-Paketkennung und austauschbarer Erkennungslogik, einzeln aktivierbar. Derzeit ist nur comdirect (de.comdirect.app) als vorläufiges Profil implementiert. Andere Banken folgen erst nach Prüfung ihrer tatsächlichen Benachrichtigungsformate.
- Fiktive Kartenzahlung, Lastschrift, Geldeingang und doppelte Meldung: direkter In-App-Test oder echte Android-Testbenachrichtigung.
- Nur Diagnose: Erkennung des Betrags und der möglichen Buchungsrichtung, optional Empfänger sowie Markierung ähnlicher Meldungen. Konto/Kategorie können im Vorschlagsdialog testweise gewählt werden, keine automatische Zuordnung, keine echten Buchungen, kein Mobile-API-Schreibzugriff.
- Bankprofile sind standardmäßig deaktiviert. Android-Benachrichtigungszugriff erst nach bewusster Freigabe. Nicht unterstützte Apps und erkennbare Sicherheitsmeldungen werden nicht erfasst.
- Diagnoseeinträge separat verschlüsselt, maximal 30, beim Zugriff Bereinigung nach sieben Tagen. Persönliche Informationen können trotz Maskierung vorhanden sein; vor Weitergabe prüfen. Löschen im Testbereich möglich.

### Installation und Prüfung
1. Backup der produktiven App erstellen. Das ZIP-Artefakt unter Actions herunterladen, entpacken und die signierte BANK-TEST-APK über 0.2.13 oder dev.1 installieren. Nicht deinstallieren. Android verhindert in der Regel ein anschließendes Downgrade auf 0.2.13. Ein späteres stabiles 0.2.14 kann über diese Testversion installiert werden.
2. App öffnen, **Mehr → Automatischer Buchungsimport** aufklappen.
3. Kartenzahlung auswählen und **Test in der App** drücken. Erwartet: 42,85 EUR, Ausgabe, REWE. Lastschrift: 29,99 EUR. Geldeingang: 1.250,00 EUR. Doppeltest: zweifache Zustellung markieren. Keine Buchung darf entstehen.
4. Über **Benachrichtigungszugriff öffnen** die Android-Freigabe für FieLanzen erteilen. Zurückkehren und den Status aktualisieren, bis der Dienst verbunden ist.
5. **Android-Testmeldung senden** wählen; Android-Benachrichtigungsberechtigung auf Anfrage zulassen. Die Meldung sollte erscheinen und nach kurzer Zeit in der Diagnoseliste stehen. Bei Doppeltest zwei getrennte Zustellungen mit Hinweis auf Ähnlichkeit prüfen.
6. Zu **Buchungen** wechseln. Mindestens eine Testmeldung prüfen, ein Konto und eine Kategorie auswählen und **Buchung simulieren**. Prüfen, dass der offene Vorschlag verschwindet, die Diagnose als bearbeitet erscheint und Salden, Buchungsliste sowie Empfänger unverändert sind. Bei der doppelten Meldung entweder verwerfen oder explizit bestätigen; Abbrechen ändert nichts. Zum erneuten Test weitere Android-Testmeldungen senden.
7. comdirect-Profil freiwillig einschalten. Bei der nächsten ohnehin stattfindenden Kontobewegung prüfen, ob eine echte Meldung erkannt wird. Kein Kauf nötig. Das tatsächliche Format ist noch nicht verifiziert; ignorierte Meldungen zeigen nur einen Zähler (keinen Text).
8. Bankprofil deaktivieren, gespeicherte Diagnose löschen und Android-Zugriff widerrufen, wenn der Test beendet ist. Eine reguläre Veröffentlichung erfolgt erst nach gesonderter Freigabe.

## English

Experimental diagnosis only, distributed as a signed Actions artifact, not a public release. The main branch and dashboard remain unchanged. Back up your data before installing over 0.2.13; downgrading normally is not possible. A future stable 0.2.14 can update this build.

Open **More → Automatic booking import**. Run the in-app fixtures first (card payment EUR 42.85, direct debit EUR 29.99, incoming EUR 1,250.00, duplicate). Then grant Android notification access and send actual Android test notifications, granting permission to post them if prompted. Verify the local diagnostic list. No booking or server write should occur.

Bank profiles are opt-in, package-based and extensible. Only a provisional comdirect profile is included; its real notification format still needs validation. Enable it only if desired and wait for an ordinary transaction. Other banks need verified formats. Unrelated apps and recognizable security notifications are ignored. Diagnostics are stored separately and encrypted, bounded to 30 entries and pruned after seven days on access. Review for personal information before sharing. Clear them and revoke access when finished.

### New in dev.2
The Bookings page contains a separate proposal inbox with distinct real-bank and fictitious test groups. Existing dev.1 diagnostic rows are reused. Review opens a read-only-master-data preview in the style of the regular booking form. Select an active EUR account and matching category, edit the recognized fields and simulate; the action only marks the encrypted diagnostic as reviewed, retains no edited fields and sends no financial writes. Dismiss removes a proposal from the open list. Duplicate review requires confirmation. Real notifications are also preview-only. Refresh by opening Bookings, returning to the app or using Refresh.
