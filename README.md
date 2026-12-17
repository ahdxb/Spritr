# Spritr

Spritr is a TypeScript library for drawing pixel art in a browser with WebGPU. Choose a virtual resolution and one of five indexed colour depths. Draw backgrounds, sprites and bitmap text from a shared palette. Spritr scales the scene in whole steps to keep pixels sharp.

[Play Moonwake](https://ahdxb.github.io/Spritr/) · [Download v2.0.0](https://github.com/ahdxb/Spritr/releases/download/v2.0.0/spritr-2.0.0.zip) · [Getting started](docs/START.md) · [API reference](docs/API.md) · [Essays](https://ahdxb.github.io/Spritr/essays/)

**v2.0.0** adds five retro display effects, tilemaps, parallax, particles and lighting with hard shadows. See the [release notes and v1 upgrade guide](docs/RELEASE.md). The [test record](docs/TESTING.md) covers Mac results and simulated screen sizes. Physical iPhone and iPad checks remain deferred.

[Watch Lantern Pass](https://ahdxb.github.io/Spritr/world.html) or try its [scene lab](https://ahdxb.github.io/Spritr/world.html?lab). Follow the [Developer Guide](docs/guide/index.md) to build the one-minute story in twelve chapters.

**Moonwake** is a 256×144 game with an original 16-colour palette. Catch 12 gold stars and avoid pink mines. Three hits end the round.

![Moonwake running in Chrome](docs/screenshots/moonwake.png)

[Sunset Bay](https://ahdxb.github.io/Spritr/bay.html) uses a 320×180 display and 16 colours. The two boats share a sprite sheet. One faces the opposite direction.

![Sunset Bay with two sailboats and a lighthouse at 2× scale](docs/screenshots/sunset-bay.png)

## Run locally

PNG loading uses `fast-png` to preserve translucent artwork. Use Node.js and npm (tested with 26.14.0 and 11.21.3) and a WebGPU-capable browser. Start with Safari 26+ or current Chrome on an Apple Silicon Mac.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [Moonwake](http://127.0.0.1:5173/). Press Start, then hold ← or →, A or D, or the on-screen arrows. Space starts, pauses or resumes. Replay starts a new round. Pause and switch **Rounding** to move the mint ticks one virtual pixel. Switch **Blending** to constrain the halo, clouds and water to the palette. See the [feature examples](docs/API.md#feature-examples). Rebuild the artwork with `node demo/moon-art.mjs`.

Open [Sunset Bay](http://127.0.0.1:5173/bay.html). Resize the window, then try **Small canvas** and **Restore canvas**. The last frame returns automatically when it fits.

## Build and package

Run `npm run build` to build the demo and browser checks in `dist/`. Serve that directory at the site root. WebGPU requires localhost or trusted HTTPS.

From a Git checkout with Node 26, npm and the zip and unzip commands installed, run these after npm ci.

```sh
npm run release
npm run build:pages
node scripts/check-release.mjs
```

The first command creates `release/spritr-2.0.0.zip` with source, documentation, a browser module and a first frame example. It packages working copies of tracked project files. The second replaces `dist/` with the GitHub Pages site for `/Spritr/`. The last checks both outputs in installed Chrome. These commands publish nothing.

## Documentation

- [API reference and first frame](docs/API.md) covers the frozen v2 interface.
- [Tests and device results](docs/TESTING.md) includes the outstanding iPhone and iPad checks.
- [Project history](PROJECT.md) explains the design principles and v2 roadmap.

## Licensing

Copyright © 2026 ahdxb. Spritr's code and documentation are available under the [MIT licence](LICENSE), including the demos and the scripts that generate their artwork.

The original artwork is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [artwork notice and example credit](public/ARTWORK.txt) for how to reuse it. Third-party dependencies retain their own licences.
