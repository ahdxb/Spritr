# Spritr v1 API

Frozen in v0.9 with the v0.4 signatures and defaults. Import from [src/index.ts](../src/index.ts). The runtime exports are `Spritr` and `defaultPalette`. Public types are `Depth`, `Mode`, `Settings`, `Asset`, `Grid`, `Paint`, `Flip`, `Draw`, `Scene`, `Layer` and `Sprite`. Use `Awaited<ReturnType<typeof Spritr.create>>` for the display. Other source modules are internal.

A and B take the same asset kinds (`image`, `sheet`, `font`). A takes x and y as arguments. B takes an object with required x and y and optional opacity and visible (default true). Image and sprite options include both flips (default false). A requires the sprite frame on every draw. B accepts an initial frame and can advance it through playback.

Use direct drawing (A) or retained scenes (B). Your game owns time and input.

## Draw a frame

This example uses the demo assets and an import path relative to `demo/`. Give the page a canvas with an explicit CSS size, for example `<canvas style="width: 640px; height: 360px; image-rendering: pixelated"></canvas>`.

```ts
import { Spritr } from '../src'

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
```

Release an asset with `boats.dispose()` once you no longer need to draw it. Call `screen.dispose()` when leaving the game. See [drawing and lifetime](#drawing-and-lifetime) for details.

## Create a display

`await Spritr.create(canvas, options)` takes an HTML canvas and four required settings. Set `virtualWidth` and `virtualHeight` in game pixels. Choose `colorDepth` and `palette` as described below. Creation rejects on startup failure. See the [demo](../demo/moon.ts) for visible error handling.

- Give the canvas an explicit CSS size independent of its backing buffer. Use `canvas { image-rendering: pixelated }` to prevent browser smoothing at fractional CSS positions or sizes, as in [Moonwake](../demo/moon.css). Use positive integers for both virtual dimensions.
- Each canvas can have one Spritr instance. A second `create` call rejects even while the first is starting. A failed startup or `dispose()` frees the canvas for reuse.
- `viewport.width` and `height` are the physical canvas size. Within GPU limits, the scale is the floor of the smaller of width / virtualWidth and height / virtualHeight. At positive scales, `x` and `y` are the image's top-left corner. Extra odd pixels go on the right and bottom. A canvas too small for 1× clears to black.
- If either physical dimension exceeds the GPU limit, `viewport.tooLarge` becomes true and `viewport.scale` becomes zero. Spritr suspends display and keeps the latest frame. Reduce the canvas size to resume automatically. A virtual resolution that exceeds the limit still fails at startup.
- Spritr observes canvas size and display density. It keeps the last image in a virtual-size GPU texture and reads whole texels without filtering. Resizing restores the image automatically. Call `dispose()` after stopping the game loop to release the observer and device.
- Startup checks cover configuration, secure context, GPU availability, adapter, context, device and texture limits. Stay within the device's maximum 2D texture size. Automatic recovery from device loss is outside this demo.

## One palette per display

Pass `colorDepth` and `palette` to `Spritr.create`. Use `'default'` or an array of exactly 2ⁿ integers (n = colour depth) from 0x000000 through 0xffffff in index order. For example, `{ colorDepth: 1, palette: [0x211d40, 0xffefb0] }` gives dark purple and cream. Spritr copies the array. The first matching entry wins for duplicates. Import `defaultPalette(depth)` to get an editable copy before creation.

| Bits | Entries in order |
| --- | --- |
| 1 | Black, white |
| 2 | 000000, 555555, aaaaaa, ffffff |
| 4 | 211d40, 383260, 433969, 57427c, 80518a, 875282, a84261, b65e87, b78592, e4757d, fc795e, ff976f, ffb15d, ffbb75, ffbf77, ffefb0 |
| 8 | RGB332 with red in the high bits and blue in the low bits |
| 16 | RGB565 in the same order, with all 65,536 entries replaceable |

For each grid channel, round its level × 255 / maximum level to the nearest integer. Depth sets the index range. All artwork uses indices plus independent alpha.

## Drawing and lifetime

- Load lossless sRGB PNGs from the same origin or a server allowing CORS. Spritr uses `fast-png` to read straight RGB and alpha before blending. Supply sRGB samples directly. Embedded colour profiles are not applied. Every nonzero-alpha pixel must match a palette colour exactly, even at low opacity. Alpha zero skips the pixel regardless of RGB.
- `loadImage(url)` loads a background or single sprite. `loadSpriteSheet(url, grid)` requires positive integer cell dimensions dividing the image exactly. Frames start at zero, left to right then top to bottom.
- `loadBitmapFont(url)` reads [JSON](../public/font.json) with an image path relative to the JSON, the same grid fields and a string of unique characters in frame order. Each Unicode code point advances one cell. Include spaces explicitly. A newline starts the next row. Missing glyphs throw.
- `drawFrame(callback)` clears to index zero. Load assets before drawing. An async callback causes a synchronous error and the frame is discarded. Later opaque pixels cover earlier ones. Coordinates are top left, clipped to the display. Both image and sprite accept optional `{ flipX, flipY }` within their own bounds. Invalid frame numbers throw.
- Handles belong to their creating display. Call `dispose()` on each when finished to release its ownership. The last uploaded frame survives asset disposal and resizing. Stopping the loop and calling `screen.dispose()` releases remaining assets, observers, both shared textures, the canvas configuration and the GPU device. Disposal is repeatable. Drawing with released handles or completing a load after shutdown throws.
- The [demo](../demo/bay.ts) draws one static frame. Regenerate its PNGs and font metadata with `node demo/assets.mjs` on Node 26.

## Shared settings

Optional creation fields are `alphaBits` (1, 2, 4 or default 8), `pixelRounding` (default `'nearest'` with half ties toward positive infinity, or `'floor'`) and `quantizeBlending` (default false). Alpha depth is fixed. Change the other two independently through `screen.settings` before drawing. Pass only the callback to `drawFrame`. Only final screen positions snap.

Pass a trailing `{ opacity: 0.5 }` to image, sprite or text, alongside any flips for images or sprites. Opacity defaults to 1 and must be finite in [0,1]. Multiply PNG alpha by opacity and round to the nearest of 2ⁿ evenly spaced levels. Zero skips and one replaces. For intermediate values, mix over the current opaque pixel in encoded RGB and round channels to bytes. With quantisation enabled, immediately choose the closest palette entry by squared RGB distance, first on ties. The RGB565 grid uses exact per-channel tables. Other 16-bit palettes build a search tree on the first strict lookup that misses the palette. Smaller modes keep a linear scan. The latter two paths cache up to 65,536 matches per display. See [first-use timings](TESTING.md#phase-5). WebGPU scales a 32-bit frame containing indices or flagged RGB values and looks up indices in the shared palette texture.

## Retained scenes

Continue the first example before disposing the assets.

```ts
const scene = screen.createScene()
const world = scene.addLayer()
world.addImage(bay, { x: 0, y: 0 })
const boat = world.addSprite(boats, { x: 44, y: 123, opacity: 0.6 })
boat.addAnimation('sail', { frames: [0, 1], fps: 2, loop: true })
boat.play('sail')
scene.addLayer({ space: 'screen' }).addText(font, 'BAY', { x: 10, y: 10 })
boats.dispose() // the boat keeps its own reference
scene.camera.x = 2.6
scene.update(0.5)
scene.draw()
```

- Call update with finite nonnegative seconds. Only update advances time, even for hidden objects. Playback accumulates fractional frames across calls and loops. At 10 fps, six updates of 1/60 second reach the next frame, just like one update of 0.1 second. Draw replaces the full frame. World layers subtract camera x and y. Screen layers ignore it.
- Layers and objects draw in insertion order. Both support `visible`, `bringToFront()` within their parent and permanent `remove()`. Change x, y, opacity, image/sprite flipX and flipY, or text.text directly. Each object retains its own handle. Removing a layer or calling scene.dispose() releases its children. Release original handles separately. Display disposal invalidates all scenes.
- Sprite frame defaults to zero. Setting frame ends playback. Animation names must be unique with valid nonempty frames. Defaults are one fps and no looping. Repeated play of the current name preserves progress, pause or completion. Use pause(), resume(), stop() (rewind), playing and play(name, true) to restart. One-shot playback holds the last frame.

## Feature examples

Use the retained example above. Try each change without advancing time, as in [Moonwake](../demo/moon.ts).

```ts
// Compare a half-pixel position at the two rounding settings.
scene.camera.x = 0
boat.x = 44.5
screen.settings.pixelRounding = 'floor'
scene.draw() // x = 44
screen.settings.pixelRounding = 'nearest'
scene.draw() // x = 45
```

```ts
// Compare a translucent hull with and without palette matching.
boat.opacity = 0.45
screen.settings.quantizeBlending = true
scene.draw()
screen.settings.quantizeBlending = false
scene.draw()
```

```ts
// Move only the world while keeping the boat animation still.
boat.pause()
scene.camera.x += 4
scene.update(0.5)
scene.draw()
boat.resume()
```

For a complete direct example see [Sunset Bay](../demo/bay.ts). The [comparison](../tests/equivalence.ts) draws the same scene with both APIs.
