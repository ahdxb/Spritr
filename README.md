# Spritr

Spritr is a TypeScript library for drawing pixel art in a browser with WebGPU. Choose a virtual resolution and one of five indexed colour depths. Draw backgrounds, sprites and bitmap text from a shared palette. Spritr scales the scene in whole steps to keep pixels sharp.

[Play Moonwake](https://ahdxb.github.io/Spritr/) · [Download v2.1.0](https://github.com/ahdxb/Spritr/releases/download/v2.1.0/spritr-2.1.0.zip) · [Getting started](docs/START.md) · [API reference](docs/API.md) · [Essays](https://ahdxb.github.io/Spritr/essays/)

**v2.1.0** adds browser TypeScript declarations, editor documentation and a named `Screen` type. Existing drawing code, timing and display defaults stay the same. See the [release notes and upgrade guide](docs/RELEASE.md) and [test results](docs/TESTING.md). Physical iPhone and iPad checks remain deferred.

The GitHub release ZIP includes TypeScript source and a ready-to-use browser module. Copy `browser/spritr.js` and `browser/LICENSES.txt` together. For TypeScript, also copy `browser/spritr.d.ts` and the entire `browser/types/` folder. There is no official npm package.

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

The first command creates a versioned ZIP under `release/` with source, documentation, a browser module and a first frame example. It packages working copies of tracked project files. The second replaces `dist/` with the GitHub Pages site for `/Spritr/`. The last checks both outputs in installed Chrome. These commands publish nothing.

## Documentation

- [API reference and first frame](docs/API.md) covers the interface in this checkout. See also the [v2.1.0 reference](https://github.com/ahdxb/Spritr/blob/v2.1.0/docs/API.md).
- [Tests and device results](docs/TESTING.md) includes the outstanding iPhone and iPad checks.
- [Project overview](PROJECT.md) explains the design principles, scope and current status.

## Licensing

Copyright © 2026 ahdxb. Spritr's code and documentation are available under the [MIT licence](LICENSE), including the demos and the scripts that generate their artwork.

The original artwork is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [artwork notice and example credit](public/ARTWORK.txt) for how to reuse it. Third-party dependencies retain their own licences.
