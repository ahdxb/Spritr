# Spritr release notes

## Spritr v2.1.0

Spritr v2.1.0 adds TypeScript declarations to the browser ZIP. The new `Screen` type names the object returned by `await Spritr.create(...)`. Editor hints describe public methods, options and defaults. See [Getting started](START.md) and the [API reference](API.md).

Download [spritr-2.1.0.zip](https://github.com/ahdxb/Spritr/releases/download/v2.1.0/spritr-2.1.0.zip) for the browser module. GitHub’s automatic source archives omit the bundle.

### Upgrading from v2.0.0

- **Browser JavaScript** — Copy `browser/spritr.js` and `browser/LICENSES.txt` together from `spritr-2.1.0.zip`.
- **Browser TypeScript** — Copy those two files plus `browser/spritr.d.ts` and the complete `browser/types/` folder. Keep them together. The declaration files are checked with TypeScript’s bundler module resolution.
- **Source projects** — Replace the entire Spritr source folder. You can now import `type Screen` from the same entry point as `Spritr`.

Existing games need no rendering or timing changes. Runtime exports and defaults stay the same. Internal changes separate particle timing from storage and simplify retained object cleanup, tile drawing and demo artwork generation. The [test record](TESTING.md) covers browser verification and its limits.

## Spritr v2.0.0

[Watch Lantern Pass](https://ahdxb.github.io/Spritr/world.html), then open the [scene lab](https://ahdxb.github.io/Spritr/world.html?lab) to move the camera, collect a star or compare shadows. The [Developer Guide](https://github.com/ahdxb/Spritr/blob/v2.0.0/docs/guide/index.md) builds the short in twelve chapters with [runnable exercises](https://ahdxb.github.io/Spritr/docs/guide/play.html).

- Try five optional display effects in [Moonwake](https://ahdxb.github.io/Spritr/). Pause to tune a style and compare it with Pixel Perfect on the same frame.
- Build scrolling worlds with finite tilemaps and independent layer speeds. Fractional movement still snaps once to the shared virtual grid.
- Use seeded emitters for smoke and bursts. Add ambient light, moving point lights and hard shadows cast by solid tiles.

### Upgrading from v1

Replace the whole TypeScript source directory or copy both `browser/spritr.js` and `browser/LICENSES.txt` from the attached **spritr-2.0.0.zip**. GitHub’s automatic source archives omit the browser bundle. Keep your existing palette, assets and drawing code. Direct drawing and retained scenes still default to Pixel Perfect, full world scrolling and lighting off. TypeScript mocks implementing Scene or Layer need the added members. See the [API](https://github.com/ahdxb/Spritr/blob/v2.0.0/docs/API.md) and [first frame](https://github.com/ahdxb/Spritr/blob/v2.0.0/docs/START.md).

With lighting enabled, screen layers draw last. Use palette lighting and strict blending with Pixel Perfect to keep final pixels in the palette. Display effects can introduce other colours.

### Limits

Use WebGPU on localhost or trusted HTTPS. A large shadow workload can exceed 16.7 ms per CPU frame. Profile your scene before targeting 60 Hz. Physical iPhone and iPad checks remain deferred. See the [Mac checks and measurements](https://github.com/ahdxb/Spritr/blob/v2.0.0/docs/TESTING.md#v2-release-candidate).
