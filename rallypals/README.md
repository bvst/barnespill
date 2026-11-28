# barnespill – Rally Pals 🏁

A racing game for kids that runs on **iPad, iPhone and Android** (and desktop browsers), and works **fully offline**.

- Pick one of **8 racers** (Frida the fox, Bjørn the bear, Mia the cat, Fred the frog, Pingo the penguin, Rosa the bunny, Luna the unicorn, Robo the robot)
- Pick one of **4 vehicles**, each handles differently: Go-Kart, Race Car, Monster Truck, Scooter
- **8 tracks** that get harder step by step. All tracks are open, so you can pick any of them:

| # | Track | Difficulty | What's new |
|---|-------|-----------|------------|
| 1 | Sunny Meadow | Easy | Wide oval, slow opponents, **tutorial hints** that teach the controls |
| 2 | Lazy River | Easy | Gentle S-curves, 3 laps |
| 3 | Pine Forest | Medium | Sharper corners, narrower road, first **oil puddles** |
| 4 | Shortcut Valley | Medium | The **longest track**, with two secret **dirt-road shortcuts** (one has an oil puddle) |
| 5 | Ocean Adventure | Medium | Beach track with a **glass tunnel under the sea** (fish!), a **ramp jump over water** and flowering bushes at the finish. Drive into the water and you get a *Splash!* and are put back on the road |
| 6 | Desert Canyon | Medium | Hairpin turns, more oil |
| 7 | Snowy Peaks | Hard | **Icy, slippery road**, twisty |
| 8 | Volcano Rush | Expert | Narrowest and twistiest, fastest opponents |

## Controls

- **Left half of the screen:** steer left / right
- **Right half of the screen:** green **GO** to drive, red **STOP** to brake or reverse
- Yellow arrow pads give a speed boost
- **Auto-gas** (in Settings) makes the car drive by itself, so the youngest players only need to steer
- Keyboard: arrow keys / WASD, P to pause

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

**When you change any game file, bump `VERSION` in `sw.js`** so installed copies pick up the update.

### Files

- `js/data.js` – characters, vehicles, themes and track definitions (edit here to add tracks)
- `js/race.js` – physics, AI, laps, tutorial, rendering of a race
- `js/art.js` – all drawings (characters, vehicles, trees…)
- `js/track.js` – turns control points into a smooth track
- `js/input.js` – multi-touch and keyboard controls
- `js/audio.js` – synthesised sound effects
- `js/main.js` – menus, game flow, offline/service-worker setup

### App stores (optional)

To publish in the App Store / Google Play, the same folder can be wrapped with [Capacitor](https://capacitorjs.com/) (`npx cap init`, set `webDir` to this folder, then `npx cap add ios` / `npx cap add android`). Building the iOS app needs a Mac with Xcode.
