# barnespill – Bilvenner 🏁

(Earlier called *Rally Pals*. The folder, web address and saved data still use `rallypals`, so installed copies keep working.)

A racing game for kids (all text in Norwegian) that runs on **iPad, iPhone and Android** (and desktop browsers), and works **fully offline**.

- Pick one of **8 racers** (Frida the fox, Bjørn the bear, Mia the cat, Fred the frog, Pingo the penguin, Rosa the bunny, Luna the unicorn, Robo the robot)
- Pick one of **4 vehicles**, each handles differently: Go-Kart, Race Car, Monster Truck, Scooter
- **3D view with the camera behind the car** (like a kart game). Settings → Camera also offers *From above* and *Classic (flat)*.
- **9 tracks** that get harder step by step. All tracks are open, so you can pick any of them.
- **Hidden shortcuts** on almost every track (18 in total): dirt roads hidden behind hedges you can drive straight through. Lots of **lobsters** live in the hedges and scurry away when a car comes (and more walk on the beach).

| # | Track | Difficulty | What's new |
|---|-------|-----------|------------|
| 1 | Solengen | Easy | Wide oval, slow opponents, **tutorial hints** that teach the controls |
| 2 | Elvesvingen | Easy | Gentle S-curves, 3 laps |
| 3 | Granskogen | Medium | Sharper corners, narrower road, first **oil puddles** |
| 4 | Snarveidalen | Medium | The **longest track**, with two secret **dirt-road shortcuts** (one has an oil puddle) |
| 5 | Haveventyret | Medium | A **loop-the-loop** by the start, then a beach track with a **glass tunnel under the sea** (fish!), a **ramp jump over water** and flowering bushes at the finish. Drive into the water and you get a *Splash!* and are put back on the road |
| 6 | Stuntparken | Medium | Two **loop-the-loops** (upside down!) and two **wall-ride** turns (sideways!) |
| 7 | Ørkenjuvet | Medium | Hairpin turns, more oil |
| 8 | Snøfjellet | Hard | **Icy, slippery road**, twisty |
| 9 | Vulkanløpet | Expert | Narrowest and twistiest, fastest opponents |

## Controls

- **Left half of the screen:** steer left / right
- **Right half of the screen:** green **GO** to drive, red **STOP** to brake or reverse
- Yellow arrow pads give a speed boost
- **Auto-gas** (in Settings) makes the car drive by itself, so the youngest players only need to steer
- Keyboard: arrow keys / WASD, P to pause

## Tale

Spillet snakker, så barn som ikke kan lese ennå, kan spille: det sier hva de skal velge (sjåfør, kjøretøy, bane), navnet på sjåføren og kjøretøyet de trykker på, «Solengen, gjør deg klar!» og «Kjør!» ved start, tipsene på den første banen, «Runde to!», «Siste runde!», «Feil vei! Snu!», «Plask!», «Mål!» og plassen og meldingen på resultatskjermen. Alt det spillet sier, står i `RG.SAY` og `RG.RESULT_MSG` i `js/data.js`. Bryteren «Lyd» i Innstillinger slår også av talen.

Spillet bruker taleklipp i `voice/` når de finnes, ellers enhetens egen norske stemme (bare `nb`/`no`/`nn`). Klippene lages med Piper og den norske stemmen «talesyntese», i rolig tempo for barn på 4–6 år:

```sh
pip install piper-tts                 # og ffmpeg
node tools/phrases.js                 # lager lista over alt spillet sier (tools/phrases.json)
node tools/make-voice-piper.js        # lager klippene som mangler
node tools/phrases.js                 # legger klippene inn i voice.js og sw.js
```

Ord som Piper uttaler feil, rettes med lydskrift i ordlista i `tools/uttale.json`. Lytt gjennom nye klipp før de tas i bruk (se `CLAUDE.md`), og kjør `node tools/cache-versions.js` fra rota. `node tools/test.js` sjekker at alt spillet sier står i `tools/phrases.json`, og at klippene finnes og er med i `sw.js`.

## Playing offline

The game is a Progressive Web App with no external dependencies: all graphics and sounds are generated in code, and a service worker (`sw.js`) caches every file the first time the game is opened.

1. Host the folder on any HTTPS web server (e.g. GitHub Pages: *Settings → Pages → Deploy from branch*).
2. Open the URL once on the device while online.
3. Install it:
   - **iPad / iPhone (Safari):** Share button → *Add to Home Screen*
   - **Android (Chrome):** tap *Install* on the title screen, or menu → *Install app*
4. From then on, launch it from the home screen icon, no internet needed.

Progress (stars and best times) is saved on the device.

## Development

No build step. Serve the folder and open `index.html`:

```sh
python3 -m http.server 8000     # then open http://localhost:8000
```

Automated checks (track geometry, full simulated races on every track with every vehicle, offline reload, screenshots):

```sh
node tools/test.js [screenshot-dir]   # run inside rallypals/
node tools/site-test.js              # whole site: front page + both games offline
```

`node tools/make-icons.js` regenerates the app icons.

**When you change any game file, run `node tools/cache-versions.js` from the repo root** so installed copies pick up the update.

### Files

- `js/data.js` – characters, vehicles, themes and track definitions (edit here to add tracks)
- `js/race.js` – physics, AI, laps, tutorial, lobsters, flat (2D) drawing and the on-screen buttons
- `js/render3d.js` – the 3D view (three.js): roads, loops, wall-rides, tunnel, cars, lobsters, camera
- `js/vendor/three.min.js` – three.js r149 (MIT licence), stored locally so the game works offline
- `js/art.js` – all drawings (characters, vehicles, trees…)
- `js/track.js` – turns control points into a smooth track
- `js/input.js` – multi-touch and keyboard controls
- `js/audio.js` – synthesised sound effects, and the voice (clips or the device's Norwegian voice)
- `voice.js` – list of voice clips in `voice/` (made by `tools/phrases.js`)
- `js/main.js` – menus, game flow, offline/service-worker setup

### App stores (optional)

To publish in the App Store / Google Play, the same folder can be wrapped with [Capacitor](https://capacitorjs.com/) (`npx cap init`, set `webDir` to this folder, then `npx cap add ios` / `npx cap add android`). Building the iOS app needs a Mac with Xcode.
