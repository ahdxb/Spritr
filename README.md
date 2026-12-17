# Spritr v0.2 · Rendering library

Spritr displays a fixed-resolution pixel image on a WebGPU canvas. Sunset Bay combines a 320×180 background, two transparent sprite frames, a horizontal flip and bitmap lettering on one 4-bit display. Resize the window or rotate the device to see the scale change. Try **Small canvas**, then **Restore canvas**.

![Sunset Bay in Chrome at 2×](docs/sunset-bay.png)

## Run locally

Use Node.js and npm (tested with 26.14.0 and 11.21.3), Safari 26+ or current Chrome.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [the demo](http://127.0.0.1:5173/) or [the Safari pixel checks](http://127.0.0.1:5173/tests/safari.html). WebGPU needs a secure context. Use localhost on the Mac or trusted HTTPS on other devices.

## Phase 2 API review

The [preview](PROJECT.md#api-preview) works for a complete frame with one small addition. Optional flips belong to each draw so two boats can share a sheet.

```ts
import { Spritr } from './src'

const screen = await Spritr.create(document.querySelector('canvas')!, {
  virtualWidth: 320, virtualHeight: 180, colorDepth: 4, palette: 'default',
})
const bay = await screen.loadImage('/bay.png')
const boats = await screen.loadSpriteSheet('/boats.png', { frameWidth: 24, frameHeight: 24 })
const font = await screen.loadBitmapFont('/font.json')
screen.drawFrame(draw => {
  draw.image(bay, 0, 0)
  draw.sprite(boats, 0, 44, 123)
  draw.sprite(boats, 1, 143, 110, { flipX: true })
  draw.text(font, 'SUNSET BAY', 10, 10)
})
boats.dispose() // when done drawing boats
screen.dispose() // when done with the canvas
```

Require the palette explicitly so a missing choice fails at startup. Match opaque pixels exactly and skip transparent ones so every index remains usable. Compose indices on the CPU and use WebGPU for palette lookup and scaling. This keeps asset ownership simple and avoids a GPU allocation per image.

### One palette per display

Pass `colorDepth` and `palette` to `Spritr.create`. Use `'default'` or an array of exactly 2ⁿ integers (n = colour depth) from 0x000000 through 0xffffff in index order. For example, `{ colorDepth: 1, palette: [0x211d40, 0xffefb0] }` gives dark purple and cream. Spritr copies the array. The first matching entry wins for duplicates. Import `defaultPalette(depth)` to get an editable copy before creation.

| Bits | Entries in order |
| --- | --- |
| 1 | Black, white |
| 2 | 000000, 555555, aaaaaa, ffffff |
| 4 | 211d40, 383260, 433969, 57427c, 80518a, 875282, a84261, b65e87, b78592, e4757d, fc795e, ff976f, ffb15d, ffbb75, ffbf77, ffefb0 |
| 8 | RGB332 with red in the high bits and blue in the low bits |
| 16 | RGB565 in the same order, with all 65,536 entries replaceable |

For each grid channel, round its level × 255 / maximum level to the nearest integer. Depth sets the index range. The frame uses a 16-bit unsigned integer per pixel in every mode. The shader reads that index and looks up the colour in a separate RGBA8 texture.

### Drawing and lifetime

- Load lossless sRGB PNGs from the same origin or a server allowing CORS. Spritr checks decoded RGB. Opaque colours outside the palette and partial alpha reject the load. Alpha zero skips the pixel regardless of RGB.
- `loadImage(url)` loads a background or single sprite. `loadSpriteSheet(url, grid)` requires positive integer cell dimensions dividing the image exactly. Frames start at zero, left to right then top to bottom.
- `loadBitmapFont(url)` reads [JSON](public/font.json) with an image path relative to the JSON, the same grid fields and a string of unique characters in frame order. Each Unicode code point advances one cell. Include spaces explicitly. A newline starts the next row. Missing glyphs throw.
- `drawFrame(callback, snap)` clears to index zero. Load assets before drawing. An async callback causes a synchronous error and the frame is discarded. Later opaque pixels cover earlier ones. Coordinates are top left, clipped to the display. Both image and sprite accept optional `{ flipX, flipY }` within their own bounds. Invalid frame numbers throw.
- Pass `'nearest'` (default, half ties toward positive infinity) or `'floor'` as the second argument. Only final screen coordinates are snapped. Keep fractional game positions in your own loop.
- Handles belong to their creating display. Call `dispose()` on each when finished to drop its indexed data. The last uploaded frame survives asset disposal and resizing. Spritr closes decoded bitmaps after reading them. Stopping the loop and calling `screen.dispose()` releases remaining assets, observers, both shared textures, the canvas configuration and the GPU device. Disposal is repeatable. Drawing with released handles or completing a load after shutdown throws.
- The [demo](demo/bay.ts) draws one static frame. Regenerate its PNGs and font metadata with `node demo/assets.mjs` on Node 26.

## Phase 1 API review

The original RGBA `present` call was replaced by `drawFrame` in v0.2. Creation still rejects on startup failure. A small canvas is temporary, so the same instance stays alive. See [the demo loop](demo/main.ts) for visible errors and the size readout.

- Give the canvas an explicit CSS width and height independent of its backing buffer. Use positive integers for both virtual dimensions.
- Each canvas can have one Spritr instance. A second `create` call rejects even while the first is starting. A failed startup or `dispose()` frees the canvas for reuse.
- `viewport.width` and `height` are the physical canvas size. Within GPU limits, the scale is the floor of the smaller of width / virtualWidth and height / virtualHeight. At positive scales, `x` and `y` are the image's top-left corner. Extra odd pixels go on the right and bottom. A canvas too small for 1× clears to black.
- If either physical dimension exceeds the GPU limit, `viewport.tooLarge` becomes true and `viewport.scale` becomes zero. Spritr suspends display and keeps the latest frame. Reduce the canvas size to resume automatically. A virtual resolution that exceeds the limit still fails at startup.
- Spritr observes canvas size and display density. It keeps the last image in a virtual-size GPU texture and reads whole texels without filtering. Resizing restores the image automatically. Call `dispose()` after stopping the game loop to release the observer and device.
- Startup checks cover configuration, secure context, GPU availability, adapter, context, device and texture limits. Stay within the device's maximum 2D texture size. Automatic recovery from device loss is outside this demo.

## Verify

```sh
npm run typecheck
npm run build
npm test
npm run test:chrome
```

The build writes both pages to `dist/`. Playwright uses installed Google Chrome and starts Vite if needed. The screenshot tests compare every RGB pixel with the original image or black bars. The Safari page first checks physical canvas measurements and integer scales at four sizes. It then presents at each size and compares canvas readback with the source. Look for four size passes followed by PASS all 10 palettes. Layout lines alone confirm sizing.

### Phase 2 results on 17 December 2026

After the Phase 1 and 2 review, type checking, the build, 35 unit tests and 10 Chrome tests passed. New checks cover canvas ownership and reuse, GPU size limits and recovery, and async callback errors. The Safari results below predate these fixes.

Type check and build passed. Vitest passed 34 tests, including every index in each default and custom palette, snapping, flips, clipping, transparency, fonts, invalid inputs and disposal.

- Installed Chrome on Mac passed 7 Playwright tests. Full scene screenshots matched at the Phase 1 sizes and both simulated orientations below. Startup failures, size recovery, failed loading, disposal during loading and explicit destruction of both textures and the device passed.
- Installed Mac Safari 27.2 at DPR 2 matched the composed scene at 640×360, 1002×602, 128×80 and 1320×780. Both browsers passed first and last index and transparent pixel checks for all ten palettes. The test takes one canvas snapshot per frame because repeated partial copies returned black in Safari.
- Physical iPhone and iPad checks remain deferred. The simulator results below are historical.

### Phase 1 record

17 December 2026

Apple Silicon M5 Mac, macOS 27.2.1. Type check and production build passed. Vitest passed 17 tests. Playwright passed 6 tests.

| Environment | Observed result |
| --- | --- |
| Installed Chrome 159.0.8154.107, headless on Mac | Exact RGB match at 320×180, 963×547 and 820×360. Black at 319×200 and 800×179. Automatic recovery at 640×360. Missing WebGPU and missing adapter messages passed. Safari check page also passed. |
| Chrome viewport simulations | 390×844 at DPR 3 and 820×1180 at DPR 2 passed in portrait and landscape, including small and restore controls. |
| Installed Safari 27.2 on Mac, DPR 2 | Exact canvas RGB readback at 640×360 (2×), 1002×602 (3×), 128×80 (0×), then 1320×780 (4×). |
| Mac Safari 27.2 simulated canvas sizes, DPR 2 | Exact RGB match for 390×844 → 844×390 CSS pixels (2× → 4×) and 820×1180 → 1180×820 (5× → 7×). Both sequences passed at 64×40 (0×) and back at portrait size. These were canvas resizes on the Mac. |
| Xcode 27.3 · iPhone 17 simulator · iOS 27.0 Safari · DPR 3 | Portrait and landscape sizing passed at 960×540 (3×), 1503×903 (4×), 192×120 (0×) and 1980×1170 (6×). No WebGPU adapter in either orientation. |
| Xcode 27.3 · iPad (A16) simulator · iPadOS 27.0 Safari · DPR 2 | Portrait and landscape sizing passed at 640×360 (2×), 1002×602 (3×), 128×80 (0×) and 1320×780 (4×). No WebGPU adapter in either orientation. Demo displayed the startup error. |
| Physical iPhone and iPad | Deferred by request. |

For simulator checks, let Safari finish starting even if the first URL request times out. Open the local Safari checks, rotate in Device Hub and reload the page. We reran the checks after rotation. Neither simulator could verify WebGPU pixels or live redraw during rotation.

Testing uncovered a Chrome emulation case where the physical box reported host pixels. Spritr falls back to rounded CSS size times display density when the measurements differ by more than one pixel. The demo uses whole CSS pixel spacing to keep screenshot edges aligned.

### Deferred device checks

Repeat on **both** an iPhone running iOS 26+ and an iPad running iPadOS 26+. Serve the contents of `dist/` at the root of a trusted HTTPS site. Plain HTTP over a LAN can prevent WebGPU startup.

1. In Safari at default zoom, open `/tests/safari.html` in portrait. Record model, OS, Safari version, DPR and all four sizes and the palette result. Repeat in landscape.
2. Open `/` in portrait. Record physical width, height and scale. Verify the formula above, sharp stars, an unbroken thin frame and centred bars differing by at most one physical pixel.
3. Tap **Small canvas**. Check for 0× and the enlarge message. Tap **Restore canvas** and confirm the scene returns without a reload.
4. Rotate to landscape with the demo still open. Repeat steps 2 and 3, then rotate back. Check for stale dimensions, clipping or blur. Save screenshots of both orientations and record any failures for the device test record.
