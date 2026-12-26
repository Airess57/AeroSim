# AeroSim

**[Fly AeroSim in your browser](https://aerosim-az.vercel.app)** · Azerbaijani and English · Desktop and mobile

![Gulfstream G550 in AeroSim](gulf.jpg)

A 3D landing game built with JavaScript, Three.js and WebGL. Pick a Cessna 172, Airbus A320 or Gulfstream G550, line up with the runway and bring the aircraft to a stop. Watch the approach again from any angle.

## Try a challenge

Choose the Gulfstream G550 and the Regional map. Start in calm daylight, then try the same approach with a crosswind at night. Daily rankings group scores by aircraft across maps.

## Controls

| Action | Keyboard |
| --- | --- |
| Raise or lower the nose | W / S |
| Bank left or right | A / D |
| Increase or reduce thrust | ↑ / ↓ |
| Brake after landing | Hold ↓ at idle |
| Switch camera | C |

On touchscreens, drag the stick and throttle. Drag to orbit in replay and pinch to zoom.

## Run locally

Use Node.js 24 and a browser with WebGL 2.

~~~sh
npm ci
npm run build
npm test
~~~

Open **dist/index.html** to play locally. The build bundles models, fonts, textures and audio into one page. The shared leaderboard requires a running API.

For a local API preview with a temporary SQLite test database, run the following commands and open http://127.0.0.1:8482/ afterwards.https://aerosim-az.vercel.app/

~~~sh
node publish.cjs
node preview.mjs
~~~

The worker build replaces the static output. Run npm run build again to restore the standalone page.

## Engineering notes

- **Flight dynamics** — flight.mjs runs the simulation separately from rendering. test.mjs and test-pitch.mjs exercise landing outcomes and control response.
- **3D rendering** — plane.js, airbus.js, world.js and atmosphere.js build aircraft, terrain and weather. collision.mjs and fracture.js handle impacts and damage.
- **Daily leaderboard** — worker.js handles HTTP requests. board.mjs validates submissions and stores results through a DB binding. The SQL schema lives in drizzle/. Run node test-board.mjs to exercise the backend.
- **Deployment** — the public demo uses Vercel with a separate leaderboard service. A standalone deployment needs its own database binding and /api/board route. Account-specific hosting settings and player records are excluded.

This is a game with simplified flight dynamics for entertainment.
