# Fitness Coach – App für iPhone und Android

Native Hülle (Capacitor 9) um die Web-App. Die Oberfläche liegt im App-Paket und startet damit auch ohne Netz. Daten und Konto kommen weiterhin vom eigenen Server.

Zusätzlich zur Web-App:

- **Apple Health (iOS) bzw. Health Connect (Android)** über `@capgo/capacitor-health`
  - liest Gewicht und Körperfett (z. B. von einer smarten Waage), Schritte, aktive Kalorien, Schlaf, Ruhepuls und Workouts, auch die der **Apple Watch**
  - schreibt Gewicht und Körperfett aus dem Check-in sowie getrunkenes Wasser zurück
  - synchronisiert beim Öffnen und beim Zurückkehren in die App (höchstens alle 30 Minuten) oder manuell
- echte App-Icons, Splash-Screen und dunkles Erscheinungsbild
- Kamera-Berechtigung für den Barcode-Scanner

Die Daten erscheinen auf dem Dashboard (Karte „Aktivität“), im Profil unter „Apple Health“ bzw. „Health Connect“ und im Wochenrückblick. Importierte Werte gehen auch in die automatische Kalorienanpassung ein.

## Voraussetzungen

- Ein laufender Server mit **HTTPS**, z. B. `https://fit.example.ch`
- Node.js **24** oder neuer (wegen der Capacitor-CLI). Der Server selbst läuft weiterhin mit Node 22.
- iOS: macOS mit aktuellem Xcode und ein Apple-Developer-Account (HealthKit funktioniert nur auf echten Geräten mit Signatur)
- Android: Android Studio, Android 8.0 oder neuer, Health Connect (ab Android 14 vorinstalliert)

## Bauen

```bash
cd fitness-coach && npm install                    # einmalig: Server-Abhängigkeiten (u. a. ZXing für den Scanner)
cd native && npm install
APP_URL=https://fit.example.ch npm run ios         # baut www/, synchronisiert und öffnet Xcode
APP_URL=https://fit.example.ch npm run android     # dasselbe für Android Studio
```

`APP_URL` ist die Adresse deines Servers. Sie wird in `www/js/config.js` eingetragen, und die Content-Security-Policy der App erlaubt nur Verbindungen dorthin.

### iOS (Xcode)

1. Unter *Signing & Capabilities* das eigene Team wählen und bei Bedarf die Bundle-ID (`ch.fitnesscoach.app`) anpassen. Bei einer anderen ID auch `appId` in `capacitor.config.json` ändern.
2. Die **HealthKit**-Capability ist über `App/App.entitlements` bereits eingetragen. Xcode registriert sie bei automatischer Signierung für die App-ID.
3. Die Texte für die Health- und Kamera-Abfrage stehen in `Info.plist` (`NSHealthShareUsageDescription`, `NSHealthUpdateUsageDescription`, `NSCameraUsageDescription`).
4. Auf einem iPhone starten, dann Profil → „Apple Health“ → „Verbinden“.

### Android (Android Studio)

1. Projekt öffnen und auf einem Gerät mit Health Connect starten.
2. Lese- und Schreibrechte bringt das Plugin mit. Für Daten älter als 30 Tage ist zusätzlich `READ_HEALTH_DATA_HISTORY` eingetragen.
3. Die Datenschutzerklärung, die Health Connect verlangt, liegt als `privacypolicy.html` im App-Paket. Sie stammt aus `public/` und ist auch auf dem Server unter `/privacypolicy.html` erreichbar. Bitte die Kontaktangaben des Betreibers ergänzen.

## Server-Einstellungen

Die App lädt ihre Oberfläche von `capacitor://localhost` (iOS) bzw. `https://localhost` (Android). Der Server erlaubt diese Ursprünge per CORS standardmässig. Mit `CORS_ORIGINS` (kommagetrennt) lässt sich die Liste anpassen.

## Apple Watch

Daten der Apple Watch (Workouts, Schritte, Ruhepuls, Schlaf) kommen über Apple Health in die App. Eine eigene watchOS-App, z. B. zum Abhaken von Sätzen am Handgelenk, ist ein eigenes Xcode-Ziel und der nächste mögliche Ausbauschritt.

## Store-Veröffentlichung

- Apple verlangt für HealthKit-Apps eine Datenschutzerklärung (`/privacypolicy.html`) und eine Begründung im App-Review. Gesundheitsdaten dürfen nicht für Werbung genutzt werden, was die App auch nicht tut.
- Für Google Play muss im Play-Console-Formular „Health Connect“ angegeben werden, welche Datentypen die App liest und schreibt und wozu.
