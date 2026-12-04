# Barnespill-appen (iOS og Android)

Spillene pakket som en ekte app med [Capacitor](https://capacitorjs.com), slik at to enheter kan
spille sammen over **Bluetooth, uten internett og uten Wi-Fi** (for eksempel på et fly).
Virker mellom iPad/iPhone og Android.

Alle spillene som står på forsiden (`../index.html`) kopieres inn i appen når den bygges, og
startsiden lages av den samme forsiden. Nye spill kommer derfor automatisk med i appen.

## Mapper

| Mappe | Innhold |
|---|---|
| `web/` | Appens egne sider: `link-test/` (Bluetooth-test), `shared/link.js` og `home-extra.html` (ekstra kort på startsiden) |
| `plugins/nearby-link/` | Bluetooth-tillegget: Swift for iOS (`ios/`) og Kotlin for Android (`android/`) |
| `ios/`, `android/` | Xcode- og Android-prosjektene (laget av Capacitor) |
| `tools/build-web.js` | Bygger `www/` = `web/` + spillene + startsiden |
| `www/` | Generert, ikke i git |

## Bygge for iPhone/iPad (TestFlight)

Krever Mac med Xcode 16 eller nyere og Node.js 20 eller nyere.

```bash
cd app
npm install
npm run sync
open ios/App/App.xcodeproj
```

I Xcode:
1. Velg prosjektet **App** → target **App** → *Signing & Capabilities*, og velg ditt **Team**.
   Endre *Bundle Identifier* hvis `io.github.bvst.barnespill` ikke passer (husk da også `appId` i `capacitor.config.json`).
2. Koble til iPaden med kabel og trykk ▶︎ for å teste direkte, eller
3. For TestFlight: velg *Any iOS Device*, så *Product → Archive → Distribute App → TestFlight*.

## Bygge for Android

```bash
cd app
npm install
npm run android:apk
```

APK-filen havner i `android/app/build/outputs/apk/debug/app-debug.apk`. Overfør den til telefonen
og åpne den. Android spør om å tillate installasjon fra den appen du åpnet filen med.

## Teste Bluetooth

1. Slå på Bluetooth på begge enhetene. I flymodus kan du slå på Bluetooth igjen etterpå.
2. Åpne appen → **Test: spill sammen** på begge.
3. Den ene trykker **Vær vert**, den andre **Bli med** og velger verten i lista.
4. Dra fingeren: den andre enheten skal se prikken din. Øverst står ping (tur-retur-tid) og
   antall meldinger per sekund. Bra er en ping under ca. 80 ms og ca. 30 mottatte meldinger per sekund.
5. **Send stor melding** tester at lange meldinger deles opp og settes sammen riktig.

Prøv begge veier (iPad som vert og Pixel som vert) og test i flymodus.

## Barnelås i appen
- Skjermen står alltid liggende (iOS: `Info.plist` og `BarnespillViewController` i `SceneDelegate.swift`; Android: `screenOrientation` i `AndroidManifest.xml`).
- iOS: sveip opp fra bunnen eller ned fra toppen må gjøres to ganger før man kommer ut.
- Android: status- og navigasjonslinja er skjult (et sveip viser dem bare en kort stund), og tilbake gjør ingenting (`MainActivity.java`).
- For full lås: bruk *Guidet tilgang* (iOS) eller *Fest app* (Android), se `../README.md`.

## Slik virker koblingen

- Verten er en BLE-«periferienhet» med én tjeneste (`6E1D0001-…`). Den andre enheten leter etter
  denne tjenesten og kobler seg til.
- Vert → gjest går som *notifications* (TX), gjest → vert som *write without response* (RX).
- Meldinger er JSON-tekst som deles i biter som passer i én Bluetooth-pakke. Første byte i hver
  bit er `1` for siste bit, ellers `0`. iOS- og Android-koden gjør dette likt.
- `shared/link.js` gir spillene et enkelt API (`Link.host()`, `Link.scan()`, `Link.connect(id)`,
  `Link.send(obj)`, `Link.on('message', …)`) og måler ping hvert sekund.
