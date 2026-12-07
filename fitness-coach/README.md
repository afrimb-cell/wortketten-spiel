# Personal AI Fitness Coach

Fitness- und Ernährungs-App auf Deutsch mit individuellem Trainingsplan, Live-Training, Ernährungsplan mit Schweizer Lebensmitteln, Kalorientracker, Fortschrittskontrolle und KI-Coach. Sie läuft als Web-App bzw. installierbare PWA auf iPhone, Android und Desktop.

## Schnellstart

Voraussetzung ist **Node.js 22.13 oder neuer**. Es wird keine externe Datenbank benötigt, weil die App das integrierte SQLite von Node verwendet.

```bash
cd fitness-coach
npm install
npm start          # http://localhost:3000
npm test           # Engine- und API-Tests
```

Auf dem Smartphone öffnest du die Adresse und wählst „Zum Home-Bildschirm hinzufügen“. Danach läuft die App im Vollbild wie eine native App. Für die Kamera (Barcode-Scanner) braucht der Browser **HTTPS**, für den Einsatz im Netz also hinter einem Reverse-Proxy mit Zertifikat betreiben (z. B. Caddy oder nginx).

### Konfiguration (Umgebungsvariablen)

| Variable | Standard | Bedeutung |
|---|---|---|
| `PORT` | `3000` | HTTP-Port |
| `DB_FILE` | `data/fitness.db` | Pfad zur SQLite-Datenbank |
| `ANTHROPIC_API_KEY` | – | Schaltet den KI-Modus des Coaches frei (alternativ `ant auth login` auf dem Server) |
| `COACH_MODEL` | `claude-opus-5-5` | Modell für den KI-Coach |
| `COACH_AI` | – | `off` schaltet die KI ab, dann läuft nur der regelbasierte Coach |
| `OFF_DISABLED` | – | `1` schaltet die Online-Abfrage bei Open Food Facts ab |
| `OFF_BASE_URL` | `https://world.openfoodfacts.org` | Alternative Open-Food-Facts-Instanz |
| `SMTP_URL` | – | SMTP-Server für den Wochenbericht, z. B. `smtps://benutzer:passwort@smtp.example.ch:465`. `log` schreibt Mails nur ins Log |
| `MAIL_FROM` | `Fitness Coach <no-reply@localhost>` | Absender der E-Mails |
| `APP_URL` | – | Öffentliche Adresse der App (für Links in E-Mails). Ohne sie werden keine Berichte automatisch verschickt |
| `REPORT_HOUR` | `7` | Ab dieser Stunde (Serverzeit, Montag) wird der Wochenbericht verschickt |
| `CORS_ORIGINS` | `capacitor://localhost,https://localhost,http://localhost` | Ursprünge, von denen die native App die API aufrufen darf |
| `VIDEOS_FILE` | `config/videos.json` | Zuordnung Übungs-ID → Video-URL für alle Nutzer |

Ohne KI-Zugang funktioniert die App vollständig. Der Coach antwortet dann regelbasiert mit deinen Daten (Technik, Pausen, Eiweiss, Regeneration, Plateaus …). Die automatischen Analysen und Plananpassungen laufen immer lokal und deterministisch.

## Demo ohne Server

`demo/` baut eine Version, die komplett im Browser läuft: Die echte Server-Logik (`server/api.js`) wird mit kleinen Ersatzmodulen für Express, SQLite (sql.js) und Krypto gebündelt, und Beispieldaten von vier Wochen werden angelegt. Die Daten bleiben im Browser. Kamera, E-Mail, Online-Lebensmittelsuche und der KI-Modus sind dort nicht verfügbar.

```bash
cd demo && npm install && npm run build   # Ergebnis in demo/dist/
```

## Online stellen

**Render (am einfachsten):** Auf render.com mit GitHub anmelden, dann *New → Blueprint* und dieses Repository samt Branch wählen. Die Datei `render.yaml` im Hauptordner richtet alles ein. Nach wenigen Minuten ist die App unter `https://fitness-coach-….onrender.com` erreichbar, mit HTTPS (Barcode-Scanner, Installation auf dem Handy).

- Im Gratis-Plan schläft die App nach 15 Minuten ohne Nutzung ein (der erste Aufruf dauert dann rund 30 s), und **die Daten gehen bei jedem Neustart verloren**. Zum Ausprobieren reicht das.
- Für dauerhafte Daten den Plan „Starter“ mit Disk wählen (Anleitung als Kommentar in `render.yaml`).
- `ANTHROPIC_API_KEY` ist optional und wird beim Einrichten abgefragt. Für den Wochenbericht zusätzlich `SMTP_URL` und `MAIL_FROM` setzen. Die öffentliche Adresse erkennt die App bei Render automatisch.

**Andere Hoster / eigener Server:** Das `Dockerfile` baut einen Container (Daten im Volume `/data`):

```bash
docker build -t fitness-coach .
docker run -p 3000:3000 -v fitness-daten:/data -e APP_URL=https://deine-adresse fitness-coach
```

## Funktionen

- **Onboarding-Fragebogen**: Alter, Geschlecht, Grösse, Gewicht, Wunschgewicht, Körperfett, Ziel, Level, Beruf/Alltagsbewegung, Trainingstage und Dauer, Studio/Zuhause mit Geräten, Verletzungen, Ernährungsform, Allergien und Abneigungen.
- **Trainingsplan**: Wahl des Splits nach Tagen, Level und Ziel (Ganzkörper, OK/UK, Push/Pull/Beine …). Gefiltert wird nach Geräten, Verletzungen und Level, an die Einheitsdauer angepasst, mit Aufwärmen, Cool-down, Startgewichten und Pausenzeiten.
- **Automatische Anpassung**: Double-Progression (erst mehr Wiederholungen, dann mehr Gewicht), Deload nach wiederholtem Scheitern, Alternativvorschlag bei zu schweren Übungen, neuer Plan bei Stagnation. Verpasste Einheiten werden auf einen freien Tag verschoben oder in die nächste Einheit integriert.
- **Übungsbibliothek**: rund 95 Übungen in 10 Kategorien mit animierter Demonstration, Körperposition, Schritt-für-Schritt-Anleitung, häufigen Fehlern, Alternativen und persönlichem Verlauf. Videos (YouTube, Vimeo, MP4/WebM über https) werden datenschutzfreundlich eingebettet: zentral für alle Nutzer über `config/videos.json` oder pro Nutzer über „Eigenes Video verlinken“ (das eigene Video hat Vorrang).
- **Live-Training**: Aufwärmen mit Timer, Sätze mit Gewicht und Wiederholungen, automatischer Pausentimer mit Ton und Vibration, Zeit-Übungen, „Zu schwer → Alternative“, Vorschau auf die nächste Übung, Bildschirm bleibt an, Fortsetzen nach Unterbruch, Bewertung und Speichern.
- **Ernährung**: Grund- und Gesamtumsatz (Mifflin-St Jeor bzw. Katch-McArdle), Zielkalorien und Makros. Wochenplan mit Rezepten (Birchermüesli, Älplermagronen, Zürcher Geschnetzeltes …), Mengen auf dein Ziel skaliert, Lebensmittel und Rezepte tauschbar, vegetarisch, vegan, pescetarisch und Allergien berücksichtigt, Einkaufsliste.
- **Tracker**: Suche in der lokalen Datenbank und bei Open Food Facts, Barcode-Scan (BarcodeDetector bzw. ZXing auf iOS), eigene Lebensmittel, Mahlzeit aus dem Plan übernehmen, Wasser, Makros und Restkalorien.
- **Fortschritt**: Gewicht, Körperfett, Umfänge, Magermasse, Kalorien und Eiweiss pro Tag, Trainings pro Woche, Kraftentwicklung (geschätztes 1RM), erreichte Ziele, wöchentlicher Check-in.
- **Wochenrückblick**: Score von 0 bis 100, Bestleistungen, Trainings- und Ernährungsbilanz, Gewichtsverlauf und drei konkrete Vorhaben für die nächste Woche. Zu Wochenbeginn erscheint ein Hinweis auf dem Dashboard, und der Coach beantwortet „Wie lief meine Woche?“.
- **Wochenbericht per E-Mail**: Wer ihn im Profil aktiviert, bekommt jeden Montag den Rückblick der Vorwoche ins Postfach (HTML und Text, dunkles Design). Mit Vorschau in der App, Testmail und Abmelde-Link (One-Click nach RFC 8058). Der Versand erfolgt pro Woche genau einmal und wird nachgeholt, falls der Server am Montag offline war.
- **Offline-Modus fürs Studio**: Die App startet auch ohne Netz. Plan, Trainingstage, Übungen und Ernährungsplan werden im Hintergrund vorgeladen. Ohne Verbindung erfasste Trainings, Tagebuch-Einträge (Schnelleintrag „Zuletzt gegessen“, Mahlzeiten aus dem Plan), Wasser und Check-ins landen in einer lokalen Warteschlange. Sie erscheinen sofort in der App und werden automatisch hochgeladen, sobald wieder Netz da ist. Dank `client_id` entsteht dabei kein Duplikat. Bei schlechtem Empfang antwortet der Service Worker nach 3,5 s aus dem Cache.
- **Erinnerungen über den Kalender**: Der Trainingsplan steht als Kalender-Abo (iCal) mit Weckern vor jedem Training und einem wöchentlichen Check-in-Termin bereit. Auf iPhone und Android kommen echte System-Erinnerungen, auch wenn die App geschlossen ist, und Planänderungen werden automatisch übernommen. Der Link ist geheim und lässt sich widerrufen.
- **Tracker-Schnelleintrag**: „Zuletzt gegessen“ trägt ein Lebensmittel mit einem Tipp und der zuletzt verwendeten Menge ein.
- **KI-Analysen**: Kalorien werden bei Gewichtsänderung neu berechnet, bei Plateau bzw. zu schnellem Abnehmen angepasst, dazu Hinweise bei zu wenig Eiweiss, Erholung und Stagnation sowie Meilensteine.
- **Apple Health, Apple Watch & Health Connect** (in der iPhone- und Android-App): Gewicht, Körperfett, Schritte, aktive Kalorien, Schlaf, Ruhepuls und Workouts der Uhr werden automatisch übernommen. Gewicht und Wasser werden zurückgeschrieben. Mit Dashboard-Karte „Aktivität“, Verlauf im Profil und Auswertung im Wochenrückblick.
- **Konto**: Registrierung und Login (scrypt-Hashes, Token-Sessions), Passwort ändern, Datenexport (JSON), Konto löschen. Die Daten liegen auf dem Server, deshalb sind sie auf allen Geräten synchron.

## Architektur

```
server/
  index.js            Express-App, Sicherheits-Header/CSP, statische Dateien
  api.js              REST-API (/api/…)
  auth.js             Passwort-Hashing, Sessions, Rate-Limit
  db.js               SQLite-Schema (node:sqlite)
  services.js         Datenzugriff
  openfoodfacts.js    Barcode/Online-Suche mit Cache
  videos.js           Übungsvideos (Admin-Datei + eigene Links)
  mailer.js           E-Mail-Versand (SMTP über nodemailer)
  health.js           Import aus Apple Health / Health Connect
  reports.js          Wochenbericht: Zeitplan, Versand, Abmeldung
  data/               Übungen, Lebensmittel, Rezepte
  engine/
    training.js       Planerstellung, Progression, Wochenanpassung
    nutrition.js      Bedarf, Makros, Ernährungsplan, Tausch, Einkaufsliste
    insights.js       Analyse-Regeln („KI-Trainer“)
    review.js         Wochenrückblick
    reportMail.js     Wochenbericht als E-Mail (HTML + Text)
    calendar.js       iCal-Export (Training & Check-in mit Erinnerungen)
    coach.js          Chat (Claude API mit regelbasiertem Fallback)
public/               Vanilla-JS-Frontend (ES-Module, keine Build-Tools), PWA
native/               iOS-/Android-App (Capacitor) mit Health-Anbindung
test/                 node:test
```

Das Projekt ist modular aufgebaut. Übungen, Rezepte und Lebensmittel sind reine Datenmodule und lassen sich leicht erweitern. Übungsvideos werden ohne Code-Änderung in `config/videos.json` hinterlegt, z. B. `{"bankdruecken": "https://www.youtube.com/watch?v=…"}`. Die Datei wird bei Änderungen automatisch neu eingelesen, ungültige Links werden mit einer Warnung ignoriert. Schlüssel mit `_` am Anfang gelten als Kommentar. Die Übungs-IDs stehen in `server/data/exercises.js`.

## App für iPhone und Android

Im Ordner `native/` liegt die native Hülle (Capacitor) mit Apple-Health- und Health-Connect-Anbindung, App-Icons und Splash-Screen. Bauen, Signieren und Veröffentlichen sind in [`native/README.md`](native/README.md) beschrieben.

Ohne App lassen sich Werte auch über die Schnittstelle importieren, z. B. mit einer iOS-Kurzbefehle-Automation. Wiederholte Importe erzeugen keine Duplikate:

```
POST /api/integrations/health
Authorization: Bearer <Token>
{"source":"apple_health",
 "samples":[{"date":"2026-01-15","weight":78.4,"body_fat":18.2}],
 "daily":[{"date":"2026-01-15","steps":9400,"active_kcal":480,"sleep_hours":7.2,"resting_hr":58}],
 "workouts":[{"id":"…","type":"running","start":"2026-01-15T06:30:00Z","duration_min":32,"kcal":350,"distance_km":5.2}]}
```

Die Datenschutzerklärung liegt unter `/privacypolicy.html` (vor der Veröffentlichung die Betreiberangaben ergänzen).

## Hinweis

Die App ersetzt keine ärztliche oder ernährungsmedizinische Beratung. Bei Verletzungen, Erkrankungen oder Schmerzen bitte vor dem Training eine Fachperson fragen.
