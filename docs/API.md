# Spritr API

**The v2 public API was frozen on 18 December 2026.** The release is pending. v2 retains the v1 drawing paths and adds [display effects](#display-effects), [tilemaps](#tilemaps-and-parallax), [particles](#particles) and [lighting](#lighting-and-shadows).

Import from [src/index.ts](../src/index.ts). Other source modules are internal.

- Runtime exports are `Spritr`, `defaultPalette` and `displayDefaults`.
- Public types are `Depth`, `Mode`, `Settings`, `Asset`, `Grid`, `Paint`, `Flip`, `Draw`, `Scene`, `Layer`, `Sprite`, `Display`, `Tilemap`, `TilemapData`, `Emitter`, `ParticleOptions`, `Lighting` and `PointLight`.
- Use `Awaited<ReturnType<typeof Spritr.create>>` for the display.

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

The virtual resolution fixes the grid for every game layer. Camera and object coordinates can be fractional. Spritr snaps their final projected positions to whole virtual pixels, composes one frame, then presents it at integer scale. Changing canvas size or display density cannot introduce intermediate positions. In Pixel Perfect, every virtual pixel at 4× covers one uniform 4×4 block. Display presets affect only the appearance of the finished frame.

`await Spritr.create(canvas, options)` takes an HTML canvas and four required settings. Set `virtualWidth` and `virtualHeight` in game pixels. Choose `colorDepth` and `palette` as described below. Creation rejects on startup failure. See the [demo](../demo/moon.ts) for visible error handling.

- Give the canvas an explicit CSS size independent of its backing buffer. Use `canvas { image-rendering: pixelated }` to prevent browser smoothing at fractional CSS positions or sizes, as in [Moonwake](../demo/moon.css). Use positive integers for both virtual dimensions.
- Each canvas can have one Spritr instance. A second `create` call rejects even while the first is starting. A failed startup or `dispose()` frees the canvas for reuse.
- `viewport.width` and `height` are the physical canvas size. Within GPU limits, the scale is the floor of the smaller of width / virtualWidth and height / virtualHeight. At positive scales, `x` and `y` are the image's top-left corner. Extra odd pixels go on the right and bottom. A canvas too small for 1× clears to black.
- If either physical dimension exceeds the GPU limit, `viewport.tooLarge` becomes true and `viewport.scale` becomes zero. Spritr suspends display and keeps the latest frame. Reduce the canvas size to resume automatically. A virtual resolution that exceeds the limit still fails at startup.
- Spritr observes canvas size and display density. It keeps the last image in a virtual-size GPU texture and reads whole texels without filtering. Resizing restores the image automatically. Call `dispose()` after stopping the game loop to release the observer and device.
- Startup checks cover configuration, secure context, GPU availability, adapter, context, device and texture limits. Stay within the device's maximum 2D texture size. Automatic recovery from device loss is outside this demo.

## Display effects

Both drawing paths start in Pixel Perfect. Call `screen.setDisplay(options)` after creation to present the stored frame immediately, including while paused. The choice applies to future frames and survives resizing and temporary suspension. The call leaves game time, artwork, palette and blending unchanged.

```ts
screen.setDisplay({ preset: 'arcadeCRT', glow: 0.4 })
screen.setDisplay({ preset: 'rgbMonitor' }) // use this style’s defaults
screen.setDisplay({ preset: 'pixelPerfect' }) // restore the original pixels
```

Import the `Display` type and the frozen `displayDefaults` object from the same module as `Spritr`. Each call replaces the previous settings. Omitted controls and known controls set to `undefined` use the preset's defaults. A supplied value must be a finite number from 0 to 1 inclusive and belong to the selected preset. An unknown preset, unknown control or invalid value throws `RangeError` before changing the display.

| Preset | Controls and defaults |
| --- | --- |
| `pixelPerfect` | None |
| `arcadeCRT` | `scanlines` 0.55, `glow` 0.60, `saturation` 0.60 |
| `rgbMonitor` | `scanlines` 0.35, `sharpness` 0.80 |
| `greenPhosphor` | `glow` 0.65, `brightness` 0.55 |
| `retroHandheld` | `grid` 0.55, `contrast` 0.60 |
| `colorHandheld` | `grid` 0.40, `contrast` 0.65 |

Use `screen.setDisplay({ preset: 'colorHandheld' })` for a reflective colour LCD look with muted colours and warm highlights. The original `retroHandheld` uses an olive monochrome ramp.

The renderer applies the style after resolving palette indices and blended colours. All game layers, including screen-space text, receive it. Visible colours can fall outside the palette even with strict blending. Black bars, CSS borders and HTML controls stay unchanged. At 1× the renderer skips scanlines and grid lines so the pattern cannot cover every pixel. Other adjustments remain active. At 0× the usual suspension rules apply.

[Moonwake’s panel](../demo/display-panel.ts) shows controls as percentages and remembers each style’s values until reload. Compare with Pixel Perfect while playing or paused. Moving a slider returns to the selected style. Reset restores that style’s defaults.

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

## Tilemaps and parallax

Load tiles as a sprite sheet. Supply a finite map with positive integer `columns` and `rows` and exactly `columns * rows` tile IDs, in row order. ID 0 selects the sheet's first frame. Use −1 for an empty cell. The sheet grid determines the tile size. Cells outside the map are empty. Spritr copies the tile IDs when adding the map.

```ts
const tiles = await screen.loadSpriteSheet('terrain.png', { frameWidth: 16, frameHeight: 16 })
const distant = scene.addLayer({ scrollX: 0.35, scrollY: 0.2, lit: false })
const terrain = scene.addLayer()
distant.addTilemap(tiles, { columns: 3, rows: 1, tiles: [0, 0, 0] }, { x: 0, y: 0 })
const path = terrain.addTilemap(tiles, { columns: 3, rows: 2, tiles: [-1, -1, -1, 0, 0, 0] }, { x: 0, y: 0 })
tiles.dispose() // both maps retain their own references
scene.camera.x = 1.4
scene.draw()
```

A world layer subtracts `camera.x * scrollX` and `camera.y * scrollY`. Factors default to 1 and can be any finite number. Zero anchors that axis. Screen layers ignore both factors. Spritr snaps the projected map origin once, then places adjacent tiles on that integer grid. Camera coordinates may remain fractional under either rounding mode.

Maps support the existing position, opacity, visibility, order and removal controls. `path.tilesDrawn` starts at zero and reports the number of nonempty cells submitted the last time Spritr drew that map. Offscreen cells are culled and a hidden map keeps its previous count. See the [tileset](../demo/world-art.ts), [full map data](../demo/world-map.ts) and [showcase scene](../demo/world.ts).

## Particles

A retained emitter draws one sheet frame per live particle. A burst starts immediately. Continuous emission starts with the first full elapsed interval after `start()`. Call `scene.update(seconds)` to age and move particles. Repeated draws at the same time leave the simulation unchanged.

```ts
const smoke = terrain.addEmitter(effectsSheet, {
  x: 112, y: 98, frame: 1, capacity: 128, rate: 36,
  lifetime: 2.6, velocityX: 10, velocityY: -18, spreadX: 8, spreadY: 6, seed: 581,
})
smoke.burst(12) // one burst, also available with rate 0
smoke.start()
scene.update(0.5)
smoke.stop() // current particles keep moving and fading on update
smoke.clear() // remove live particles immediately
```

- `capacity` is an integer from 1 to 4,096 and defaults to 128. At capacity, new particles replace the oldest. The emitter exposes `count` and `emitting`.
- `rate` is a whole number of particles per second from 0 to 4,096. It defaults to zero. `start()` is repeatable and has no effect at rate zero. `stop()` resets the emission interval. `clear()` keeps the current start or stop state. `remove()` releases the group and its sheet reference.
- Supply a lifetime greater than zero and at most 60 seconds. A particle expires when its age reaches the lifetime. Frame, velocity, spread and seed default to zero. Each velocity varies by up to the nonnegative spread on its axis. Velocities and spreads use pixels per second. A seed from 0 to 2³²−1 reproduces the same random samples for the same emission sequence.
- Particles spawn at the emitter's position at the call to `burst()` or `scene.update()`. Moving the emitter changes future births. Existing particles keep their own positions and follow the layer's scroll factor. Opacity fades linearly from the emitter's opacity and uses the existing PNG alpha, alpha depth and blending rules.
- Skip scene updates to pause both emission and aging. A hidden emitter still updates. See the [star and smoke example](../demo/world.ts).

## Lighting and shadows

```ts
const wallTiles = await screen.loadSpriteSheet('terrain.png', { frameWidth: 16, frameHeight: 16 })
terrain.addTilemap(wallTiles, {
  columns: 3, rows: 1, tiles: [-1, 0, -1], solidTiles: [0],
}, { x: 0, y: 0 })
wallTiles.dispose()
scene.setLighting({
  ambient: 0.22,
  mode: 'continuous',
  lights: [{ x: 20, y: 12, radius: 64, strength: 0.9 }],
})
scene.draw()
scene.setLighting() // disable
```

Lighting is off by default. Set lighting before drawing. Spritr copies the settings and lights on each call. Pass the current point coordinates each frame to move a lantern. World layers receive lighting by default. Use `scene.addLayer({ lit: false })` to keep a layer’s original colours and exclude its tiles from shadow casting. The layer still scrolls, blends and draws in world order. The read-only `layer.lit` flag is always false for screen layers. With lighting enabled, screen layers are drawn afterward in their own insertion order. With lighting disabled, the scene uses the original insertion order across all layers. The display preset applies to the finished frame.

Spritr shades each lit source pixel before alpha blending. Unlit source colours and the clear colour at palette index zero are unaffected by shading. For example, smoke can darken in shadow while the unlit scenery seen through it keeps its colour. An empty layer has no effect on the frame.

Each point uses world coordinates, a positive radius up to 1,024 virtual pixels, and optional strength from 0 to 1 (default 1). Ambient strength also uses 0 to 1 (default 0.25). Use up to 16 lights. Spritr projects each light with the camera and current rounding, then samples from pixel centre to pixel centre. Light strength falls linearly to zero at the radius. Contributions add to ambient and cap at 1.

List solid frame IDs in `solidTiles` on tilemaps. Visible maps on lit layers cast shadows from those cells independently of their texture or opacity, and require full scroll on both axes when `solidTiles` is supplied with IDs. Screen layers and unlit world layers accept valid solid IDs and ignore them when rendering. Sprites and particles follow their layer’s lighting setting. A ray crossing an intervening cell or touching its corner is blocked. The source and destination cells are exempt so a light can illuminate the wall surface and emit from its own cell. Set `shadows: false` on a light to ignore blockers. Map edges are open.

`continuous` rounds shaded encoded RGB channels to bytes. `palette` (the default) maps those bytes to the nearest palette colour at the shading step using the same match as strict blending. All blending follows `screen.settings.quantizeBlending`. For palette membership across the final game pixels, use palette lighting, strict blending and Pixel Perfect together. [The Lantern Pass scene lab](../demo/world.ts) exposes all three controls.
