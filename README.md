# Spritr

Spritr is a TypeScript library for drawing pixel art in a browser with WebGPU. Choose a virtual resolution and one of five indexed colour depths. Draw backgrounds, sprites and bitmap text from a shared palette. Spritr scales the scene in whole steps to keep pixels sharp.

**v0.2 · Sunset Bay** uses a 320×180 display and 16 colours. The two boats share a sprite sheet. One faces the opposite direction.

![Sunset Bay with two sailboats and a lighthouse at 2× scale](docs/screenshots/sunset-bay.png)

## Run locally

Use Node.js and npm (tested with 26.14.0 and 11.21.3) and a WebGPU-capable browser. Start with Safari 26+ or current Chrome on an Apple Silicon Mac.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [Sunset Bay](http://127.0.0.1:5173/). Resize the window, then try **Small canvas** and **Restore canvas**. The last frame returns automatically when it fits.

Run `npm run build` to build the demo and browser checks in `dist/`. Serve that directory at the site root. WebGPU requires localhost or trusted HTTPS.

## Documentation

- [API reference and first frame](docs/API.md) covers the working v0.2 library.
- [Tests and device results](docs/TESTING.md) includes the outstanding iPhone and iPad checks.
- [Project plan](PROJECT.md) covers the v1 goals, upcoming API and roadmap.
