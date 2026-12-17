# Spritr v2.0.0

[Watch Lantern Pass](https://ahdxb.github.io/Spritr/world.html), then open the [scene lab](https://ahdxb.github.io/Spritr/world.html?lab) to move the camera, collect a star or compare shadows. The [Developer Guide](https://github.com/ahdxb/Spritr/blob/v2.0.0/docs/guide/index.md) builds the short in twelve chapters with [runnable exercises](https://ahdxb.github.io/Spritr/docs/guide/play.html).

- Try five optional display effects in [Moonwake](https://ahdxb.github.io/Spritr/). Pause to tune a style and compare it with Pixel Perfect on the same frame.
- Build scrolling worlds with finite tilemaps and independent layer speeds. Fractional movement still snaps once to the shared virtual grid.
- Use seeded emitters for smoke and bursts. Add ambient light, moving point lights and hard shadows cast by solid tiles.

## Upgrading from v1

Replace the whole TypeScript source directory or copy both `browser/spritr.js` and `browser/LICENSES.txt` from the attached **spritr-2.0.0.zip**. GitHub’s automatic source archives omit the browser bundle. Keep your existing palette, assets and drawing code. Direct drawing and retained scenes still default to Pixel Perfect, full world scrolling and lighting off. TypeScript mocks implementing Scene or Layer need the added members. See the [API](https://github.com/ahdxb/Spritr/blob/v2.0.0/docs/API.md) and [first frame](https://github.com/ahdxb/Spritr/blob/v2.0.0/docs/START.md).

With lighting enabled, screen layers draw last. Use palette lighting and strict blending with Pixel Perfect to keep final pixels in the palette. Display effects can introduce other colours.

## Limits

Use WebGPU on localhost or trusted HTTPS. A large shadow workload can exceed 16.7 ms per CPU frame. Profile your scene before targeting 60 Hz. Physical iPhone and iPad checks remain deferred. See the [Mac checks and measurements](https://github.com/ahdxb/Spritr/blob/v2.0.0/docs/TESTING.md#v2-release-candidate).
