# Spritr

Spritr is a TypeScript library for drawing pixel art in a browser with WebGPU. Choose a virtual resolution and one of five indexed colour depths. Draw backgrounds, sprites and bitmap text from a shared palette. Spritr scales the scene in whole steps to keep pixels sharp.

**v0.9 release candidate** freezes the v1 API and speeds up strict blending for RGB565 and custom 16-bit palettes. See the [benchmark and browser results](docs/TESTING.md#phase-5), including first-use costs and outstanding physical device checks.

**Moonwake** is a 256×144 game with an original 16-colour palette. Catch 12 gold stars and avoid pink mines. Three hits end the round.

![Moonwake running in Chrome](docs/screenshots/moonwake.png)

**v0.3** adds [retained scenes](docs/API.md#retained-scenes), animation and shared rendering settings. Try `screen.settings.quantizeBlending = true` before drawing a translucent sprite.

**v0.2 · Sunset Bay** uses a 320×180 display and 16 colours. The two boats share a sprite sheet. One faces the opposite direction.

![Sunset Bay with two sailboats and a lighthouse at 2× scale](docs/screenshots/sunset-bay.png)

## Run locally

PNG loading uses `fast-png` to preserve translucent artwork. Use Node.js and npm (tested with 26.14.0 and 11.21.3) and a WebGPU-capable browser. Start with Safari 26+ or current Chrome on an Apple Silicon Mac.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [Moonwake](http://127.0.0.1:5173/). Press Start, then hold ← or →, A or D, or the on-screen arrows. Space starts, pauses or resumes. Replay starts a new round. Pause and switch **Rounding** to move the mint ticks one virtual pixel. Switch **Blending** to constrain the halo, clouds and water to the palette. See the [feature examples](docs/API.md#feature-examples). Rebuild the artwork with `node demo/moon-art.mjs`.

Open [Sunset Bay](http://127.0.0.1:5173/bay.html). Resize the window, then try **Small canvas** and **Restore canvas**. The last frame returns automatically when it fits.

Run `npm run build` to build the demo and browser checks in `dist/`. Serve that directory at the site root. WebGPU requires localhost or trusted HTTPS.

## Documentation

- [API reference and first frame](docs/API.md) covers the frozen v1 interface.
- [Tests and device results](docs/TESTING.md) includes the outstanding iPhone and iPad checks.
- [Project plan](PROJECT.md) covers the v1 goals, architecture and roadmap.
