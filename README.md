# Raumanzeige – Avdija IT & Digitalservice

Digitale Raumanzeige für ein iPad vor dem Raum. Läuft nur mit **GitHub Pages** und **Firebase** (Realtime Database + Authentication), ohne eigenen Server.

| Seite | Zweck |
|---|---|
| `interface.html` | Webinterface: Status, Bemerkung, Gespräche, Raumdaten, Logo, Aufruf (Anmeldung mit Vor-/Nachname + 6-stelliger PIN) |
| `anzeige.html` | Vollbild-Anzeige für das iPad (kein Login, nur Anzeige) |
| `anzeige.html?demo=1` | Demo ohne Firebase (`&status=meeting`, `&note=Text`) |

## Einrichtung

1. **Firebase-Projekt** (console.firebase.google.com): Realtime Database anlegen, Standort `europe-west1`.
2. **Authentication → Anmeldemethode → E-Mail/Passwort** aktivieren.
3. **Web-App registrieren** (Projekteinstellungen → Allgemein) und die Werte in `js/firebase-config.js` eintragen.
4. **Regeln**: Inhalt von `database.rules.json` in Realtime Database → Regeln einfügen und veröffentlichen.
   Die E-Mail in der Regel ist aus dem Namen gebildet: `vorname.nachname@raumanzeige.example` (Kleinbuchstaben, Umlaute vereinfacht, ß = ss). Ändert sich der Name, muss die Regel angepasst werden.
5. **Konto anlegen**: `interface.html?setup=1` öffnen, Vor-/Nachname + 6-stellige PIN eingeben, „Konto anlegen“. Danach normal anmelden.
6. **GitHub Pages**: Repo → Settings → Pages → Branch `main`, Ordner `/ (root)`.
7. **iPad**: `…/anzeige.html` öffnen → Teilen → „Zum Home-Bildschirm“ (Vollbild). Einmal „Ton aktivieren“ tippen, sonst blockiert iOS den Ton. Automatische Sperre in den iPad-Einstellungen auf „Nie“ stellen.

## Bedienung

- **6 Haupt-Status** groß, alle weiteren unter „Weitere Status“ (mit Suche). Die Rahmenfarbe der Anzeige folgt dem Status.
- **Bitte reinkommen** → danach erscheint „Aufrufen“: Signalton + Sprachansage auf der Anzeige (Text und Lautstärke einstellbar).
- **Gespräche**: Datum, Von, Bis, Titel. Die Anzeige zeigt das aktuelle bzw. nächste Gespräch.
- **Raum & Kontakt**: Raumnummer, Name, E-Mail, Telefon, Barcode-Nummer (Code 128) und Buchungslink (wird als QR-Code angezeigt).
- **Logo**: eigenes Bild hochladen oder Standard wiederherstellen.

## Sicherheit (ehrlich eingeordnet)

- Lesen von `/room` ist öffentlich (die Anzeige braucht keinen Login). Alles, was du einträgst (Name, E-Mail, Telefon), kann jeder mit der Datenbank-URL lesen.
- Schreiben darf nur das Konto aus der Regel. Die Firebase-Werte im Repo sind bei Web-Apps normalerweise öffentlich, der Schutz liegt in den Regeln.
- Eine 6-stellige PIN ist schwach (1 Mio. Kombinationen). Firebase bremst wiederholte Fehlversuche, ein starkes Passwort wäre trotzdem sicherer.

## Technik

Reines HTML/CSS/JS (ES-Module), keine Build-Schritte, keine externen Bibliotheken außer dem Firebase-SDK von gstatic. QR-Code (`js/qr.js`) und Barcode (`js/code128.js`) sind selbst geschrieben.
