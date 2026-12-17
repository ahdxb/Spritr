# Spritr v0.2 API

This is the working rendering library (A). The game owns the frame loop and redraws the scene as needed. See the [v1 plan](../PROJECT.md#api-preview) for the upcoming framework (B) and game-wide settings.

## Draw a frame

This example uses the demo assets and an import path relative to `demo/`. Give the page a canvas with an explicit CSS size, for example `<canvas style="width: 640px; height: 360px"></canvas>`.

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

`await Spritr.create(canvas, options)` takes an HTML canvas and four required settings. Set `virtualWidth` and `virtualHeight` in game pixels. Choose `colorDepth` and `palette` as described below. Creation rejects on startup failure. See the [demo](../demo/main.ts) for visible error handling.

- Give the canvas an explicit CSS width and height independent of its backing buffer. Use positive integers for both virtual dimensions.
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

For each grid channel, round its level × 255 / maximum level to the nearest integer. Depth sets the index range. The frame uses a 16-bit unsigned integer per pixel in every mode. The shader reads that index and looks up the colour in a separate RGBA8 texture.

## Drawing and lifetime

- Load lossless sRGB PNGs from the same origin or a server allowing CORS. Spritr checks decoded RGB. Opaque colours outside the palette and partial alpha reject the load. Alpha zero skips the pixel regardless of RGB.
- `loadImage(url)` loads a background or single sprite. `loadSpriteSheet(url, grid)` requires positive integer cell dimensions dividing the image exactly. Frames start at zero, left to right then top to bottom.
- `loadBitmapFont(url)` reads [JSON](../public/font.json) with an image path relative to the JSON, the same grid fields and a string of unique characters in frame order. Each Unicode code point advances one cell. Include spaces explicitly. A newline starts the next row. Missing glyphs throw.
- `drawFrame(callback, snap)` clears to index zero. Load assets before drawing. An async callback causes a synchronous error and the frame is discarded. Later opaque pixels cover earlier ones. Coordinates are top left, clipped to the display. Both image and sprite accept optional `{ flipX, flipY }` within their own bounds. Invalid frame numbers throw.
- Pass `'nearest'` (default, half ties toward positive infinity) or `'floor'` as the second argument. Only final screen coordinates are snapped. Keep fractional game positions in your own loop.
- Handles belong to their creating display. Call `dispose()` on each when finished to drop its indexed data. The last uploaded frame survives asset disposal and resizing. Spritr closes decoded bitmaps after reading them. Stopping the loop and calling `screen.dispose()` releases remaining assets, observers, both shared textures, the canvas configuration and the GPU device. Disposal is repeatable. Drawing with released handles or completing a load after shutdown throws.
- The [demo](../demo/bay.ts) draws one static frame. Regenerate its PNGs and font metadata with `node demo/assets.mjs` on Node 26.

## How rendering works

Spritr converts loaded artwork to palette indices and composes frames on the CPU. WebGPU looks up the colours and scales the result. All assets share the two GPU textures for the frame and palette.
