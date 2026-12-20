# Spritr API

Use [direct drawing](#drawing-and-lifetime) to issue commands each frame or [retained scenes](#retained-scenes) to keep objects between frames. Both paths share a virtual pixel grid, palette, assets and settings. Your game owns time and input.

Import from [src/index.ts](../src/index.ts) or the browser module `spritr.js`. Other source modules are internal.

| Area | Runtime exports | Types |
| --- | --- | --- |
| [Create a display](#create-a-display) | `Spritr` | `Screen`, `Settings`, `Mode`, `Depth` |
| [Palette](#one-palette-per-display) and [display effects](#display-effects) | `defaultPalette`, `displayDefaults` | `Display` |
| [Drawing and lifetime](#drawing-and-lifetime) | `primitives`, `measureText`, `wrapText` | `Asset`, `Grid`, `Draw`, `Paint`, `Flip`, `SpritePaint`, `PaletteRemap`, `Primitives` |
| [Retained scenes](#retained-scenes) | `addPrimitives` | `Scene`, `Layer`, `Sprite`, `PrimitiveGroup` |
| [Tilemaps and parallax](#tilemaps-and-parallax) | `setTile` | `Tilemap`, `TilemapData` |
| [Particles](#particles) | | `Emitter`, `ParticleOptions` |
| [Lighting and shadows](#lighting-and-shadows) | | `Lighting`, `PointLight` |

**New in v2.3.0.** Drawing primitives, per-sprite palette remapping, the palette script, extended errors, sprite anchors and turns, glyph metrics, `measureText`, `wrapText` and `setTile` are available in this version.

**Version note.** Spritr v2.1.0 adds the `Screen` type and browser declarations. When copying the browser module for TypeScript with bundler resolution, keep `spritr.d.ts`, the `types/` directory and `LICENSES.txt` beside `spritr.js`. The published v2.0.0 ZIP predates both.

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

**`Spritr.create(canvas: HTMLCanvasElement, options): Promise<Screen>`**

| Creation field | Values | Default |
| --- | --- | --- |
| `virtualWidth`, `virtualHeight` | Positive safe integers in virtual pixels | Required |
| `colorDepth` | `1`, `2`, `4`, `8` or `16` bits | Required |
| `palette` | `'default'` or a [palette array](#one-palette-per-display) | Required |
| `alphaBits` | `1`, `2`, `4` or `8` bits | `8` |
| `pixelRounding` | `'nearest'` or `'floor'` | `'nearest'` |
| `quantizeBlending` | Boolean | `false` |

`Mode` groups the colour depth and palette. `Settings` groups the last three fields.

| Screen member | Purpose |
| --- | --- |
| `viewport` | Read the physical size, integer scale and image position. |
| `settings` | Read the alpha depth or change [rounding and blending](#shared-settings). |
| `loadImage()`, `loadSpriteSheet()`, `loadBitmapFont()` | Load [assets](#drawing-and-lifetime) for this screen. |
| `drawFrame(callback)` | Draw a complete frame with [direct commands](#draw-a-frame). |
| `createScene(): Scene` | Create a [retained scene](#retained-scenes). |
| `setDisplay(options: Display)` | Apply a [display effect](#display-effects) immediately. |
| `dispose()` | Release this screen and free the canvas for reuse. |

### Virtual pixels and resizing

Virtual resolution is fixed for the lifetime of a screen. To change it on the same canvas, stop the game loop, dispose of the screen, create a new one and reload its assets. Ordinary canvas resizing uses the existing screen.

The virtual resolution fixes the grid for every game layer. Camera and object coordinates can be fractional. Spritr snaps their final projected positions to whole virtual pixels, composes one frame, then presents it at integer scale. Changing canvas size or display density cannot introduce intermediate positions. In Pixel Perfect, every virtual pixel at 4× covers one uniform 4×4 block. Display presets affect only the appearance of the finished frame.

Creation rejects on startup failure. See the [demo](../demo/moon.ts) for visible error handling.

- Give the canvas an explicit CSS size independent of its backing buffer. Use `canvas { image-rendering: pixelated }` to prevent browser smoothing at fractional CSS positions or sizes, as in [Moonwake](../demo/moon.css). Use positive integers for both virtual dimensions.
- Each canvas can have one Spritr instance. A second `create` call rejects even while the first is starting. A failed startup or `dispose()` frees the canvas for reuse.
- Startup checks cover configuration, secure context, GPU availability, adapter, context, device and texture limits. A virtual resolution above the device's maximum 2D texture size fails at startup. Spritr does not recover automatically from device loss.

| `screen.viewport` field | Meaning |
| --- | --- |
| `width`, `height` | Physical canvas dimensions in pixels. |
| `scale` | Largest whole-number scale that fits both dimensions, or zero when the image cannot be shown. A canvas too small for 1× clears to black. |
| `x`, `y` | Image's top-left corner at positive scales. Extra odd pixels go on the right and bottom. |
| `tooLarge` | True when either physical dimension exceeds the GPU limit. Spritr suspends presentation and sets the scale to zero. |

Spritr observes canvas size and display density. It restores the latest frame without filtering when the canvas fits again. Stop the game loop before calling `screen.dispose()`.

For client coordinates, see [virtualPoint](../demo/virtual-point.ts). On a borderless canvas with no padding, pass the current viewport and the game’s virtual dimensions. The helper accounts for positive axis-aligned CSS scaling and fractional device density. It returns null for bars, hidden boxes or suspended displays.

```ts
import { virtualPoint } from './virtual-point'
canvas.addEventListener('pointerdown', event => {
  const point = virtualPoint(canvas, screen.viewport, 320, 180, event.clientX, event.clientY)
  if (point) console.log(point.x, point.y)
})
```

## Display effects

**`screen.setDisplay(options: Display): void`**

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

**`defaultPalette(depth: Depth): number[]`**

Pass `colorDepth` and `palette` to `Spritr.create`. Use `'default'` or an array of exactly 2ⁿ integers (n = colour depth) from 0x000000 through 0xffffff in index order. For example, `{ colorDepth: 1, palette: [0x211d40, 0xffefb0] }` gives dark purple and cream. Spritr copies the array. The first matching entry wins for duplicates. Import `defaultPalette(depth)` to get an editable copy before creation.

| Bits | Entries in order |
| --- | --- |
| 1 | Black, white |
| 2 | 000000, 555555, aaaaaa, ffffff |
| 4 | 211d40, 383260, 433969, 57427c, 80518a, 875282, a84261, b65e87, b78592, e4757d, fc795e, ff976f, ffb15d, ffbb75, ffbf77, ffefb0 |
| 8 | RGB332 with red in the high bits and blue in the low bits |
| 16 | RGB565 in the same order, with all 65,536 entries replaceable |

For each grid channel, round its level × 255 / maximum level to the nearest integer. Depth sets the index range. All artwork uses indices plus independent alpha.

### Prepare a palette offline

If the artwork exceeds the colour budget, use an external artwork tool to reduce colours or apply dithering, then validate the exported PNGs.

Run the [palette tool](../scripts/palette.mjs) from the source checkout with Node 26 and dependencies installed. This example uses two of the bundled PNGs.

```sh
node scripts/palette.mjs --depth 4 --reserve 0=211d40 public/bay.png public/boats.png > public/bay-palette.json
node scripts/palette.mjs --depth 4 --check public/bay-palette.json public/bay.png public/boats.png
```

In the first example above, replace `palette: 'default'` with `palette: await (await fetch('/bay-palette.json')).json()` and omit the font load and text command for this two-image example. The builder sorts paths, scans visible samples in row order and fills free slots in ascending order. Repeat `--reserve INDEX=RRGGBB` to fix additional entries. Index zero clears the frame. Padding repeats entry zero, or black for an entirely empty palette. Duplicate colours resolve to their first index. Check mode accepts a JSON array of packed RGB integers. Successful checks are silent. Failed batches report files and unmatched samples on stderr and exit nonzero. Collection emits JSON only on success. Source PNGs retain their original colours and alpha.

## Drawing and lifetime

### Load assets

| Screen method | Resolves to | Input |
| --- | --- | --- |
| `loadImage(url)` | `Asset<'image'>` | One PNG, such as a background. |
| `loadSpriteSheet(url, grid)` | `Asset<'sheet'>` | A PNG and a `Grid` with positive integer `frameWidth` and `frameHeight` dividing the image exactly. Frames start at zero, left to right then top to bottom. |
| `loadBitmapFont(url)` | `Asset<'font'>` | [JSON](../public/font.json) with an `image` path relative to the JSON, the same grid fields and a `characters` string of unique code points in frame order. |

Use URL strings for same-origin or CORS-enabled resources. Supply lossless PNGs with straight sRGB samples. Spritr reads RGB and alpha without applying embedded colour profiles. Every nonzero-alpha pixel must match a palette colour exactly, even at low opacity. Alpha zero skips the pixel regardless of RGB.

A colour mismatch reports the PNG URL, linear index, zero-based image coordinates, RGBA and palette depth. Font mismatches include the descriptor URL. The original pixel error is available as `cause`.

### Direct commands

**`screen.drawFrame(callback: (draw: Draw) => void): void`**

Load assets before drawing. Each frame clears to palette index zero. Issue commands synchronously inside the callback. An async callback causes a synchronous error and the frame is discarded. Later opaque pixels cover earlier ones.

| Draw method | Behaviour |
| --- | --- |
| `draw.image(image, x, y, flip?)` | Draw the entire image. |
| `draw.sprite(sheet, frame, x, y, paint?)` | Draw one frame. Invalid frame indices throw. |
| `draw.text(font, value, x, y, paint?)` | Draw a string. Each code point advances one cell by default. Include spaces explicitly in the font. A newline starts the next row. Missing glyphs throw. |

Use finite top-left coordinates in virtual pixels. Spritr clips to the display. The optional `Paint` object accepts [`opacity`](#shared-settings). `Flip` adds `flipX` and `flipY`, both false by default. Flipping preserves the bounds of the image or frame.

### Drawing primitives

Use `primitives(draw)` inside the synchronous frame callback, or `addPrimitives(layer, { x, y })` to append a retained group. Both expose the same commands. Colours are integer indices in the active palette. Each command accepts a final optional `{ opacity }` from 0 to 1.

| Command | Coverage |
| --- | --- |
| `pixel(x, y, color)` | One virtual pixel. |
| `line(x, y, endX, endY, color)` | One pixel wide, including both endpoints. Reversing the line preserves its pixels. |
| `rect(x, y, width, height, color)` | One-pixel outline inside the bounds. Corners blend once. |
| `fillRect(x, y, width, height, color)` | Solid rectangle starting at the top left. |

Use finite virtual coordinates. Rectangle dimensions must be nonnegative safe integers. Zero width or height draws nothing. Spritr snaps the projected origin or line endpoints using the frame’s rounding setting. Lines sample the nearest pixel along the shorter axis, resolving ties toward positive infinity. Clipping keeps the original edges. All commands share the normal opacity, blending and display settings.

```ts
import { primitives, addPrimitives } from '../src'

screen.drawFrame(draw => {
  draw.image(bay, 0, 0)
  const pen = primitives(draw)
  pen.line(8, 12, 48, 22, 10)
  pen.pixel(48, 22, 15)
})
```

Retained commands use coordinates local to the group. Commands persist in submission order through repeated draws. Group position, visibility, opacity, `bringToFront()` and `remove()` follow the same rules as other objects. Group opacity multiplies each command’s opacity. World groups follow the layer’s camera and lighting. Screen groups ignore both. Shapes receive light on lit layers and only solid tilemap cells cast shadows.

```ts
// With a boat and world layer from the retained scene example.
const bar = addPrimitives(world, { x: boat.x, y: boat.y - 5 })
const hud = addPrimitives(scene.addLayer({ space: 'screen' }), { x: 0, y: 0 })
hud.fillRect(0, 0, 320, 9, 1)
hud.rect(5, 1, 30, 7, 15)

function drawHealth(health: number) {
  bar.x = boat.x
  bar.y = boat.y - 5
  bar.clear()
  bar.rect(0, 0, 24, 4, 15)
  bar.fillRect(1, 1, Math.round(22 * Math.min(1, Math.max(0, health))), 2, 10)
  scene.draw()
}
```

`clear()` removes the group’s commands and keeps its place in the layer. A removed group rejects further commands.

### Sprite palette remapping

Pass `remap` to `draw.sprite` or `layer.addSprite`. A `PaletteRemap` is a plain object mapping source indices to destination indices in the same palette. Both must be integers in range. The first matching palette entry determines the source index for duplicate RGB colours. Spritr substitutes each visible pixel once before lighting and blending. Unlisted indices and source alpha are preserved. Index zero is a valid destination. Remapping leaves the sheet and other sprites intact.

```ts
// Create both sprites before disposing the sheet handle.
const blue = world.addSprite(boats, { x: 40, y: 80 })
const red = world.addSprite(boats, { x: 80, y: 80, remap: { 1: 6, 2: 9, 3: 10 } })
red.remap = { 1: 2, 2: 1 } // swap two indices in one pass
red.remap = undefined // restore the original colours
```

Retained sprites copy and freeze the mapping on assignment. Replace the whole mapping to change it. Invalid replacements throw and leave the current mapping active. A direct command reads the supplied mapping at draw time.

### Sprite placement and turns

`SpritePaint` extends `Flip` for direct sprites and retained sprites. Set `quarterTurns` to 0, 1, 2 or 3 clockwise 90° turns. Odd turns exchange width and height. Flips then reflect in the displayed axes. `anchorX` and `anchorY` measure from the resulting top-left corner in virtual pixels. These three controls default to zero and can be changed on retained sprites. Spritr subtracts the anchor before snapping the projected position. Keep a rectangular frame centred by swapping its half-width and half-height anchors on odd turns.

```ts
// Bottom centre of a 24 × 24 cell at (80, 120).
const pose = { anchorX: 12, anchorY: 24, quarterTurns: 1 } as const
screen.drawFrame(draw => draw.sprite(boats, 0, 80, 120, pose))
```

### Bitmap text measurement

In the font JSON, optional `advances` supplies one nonnegative integer per Unicode code point in character order. Optional `lineHeight` is a positive integer. Both use virtual pixels. Omitted metrics use frame width and frame height. For example, add `"advances": [9,9,9,9,9,4,8,7,8], "lineHeight": 14` to a copy of [font.json](../public/font.json) beside its atlas.

`measureText(font, value)` requires a live font handle. Width is the widest line’s total advance, including spaces. Ink may extend beyond that width. Height counts every line, including an empty string or a trailing empty line. Direct and retained labels share this layout. Missing glyphs throw. The game chooses line breaks.

```ts
import { measureText } from '../src'

const boxWidth = 80
const line = 'SUNSET BAY'
const { width } = measureText(font, line)
if (width <= boxWidth) {
  screen.drawFrame(draw => draw.text(font, line, (boxWidth - width) / 2, 4))
}
```

### Word wrapping

`wrapText(font, value, maxWidth)` returns a string for `draw.text`, `layer.addText` or `measureText`. Supply a live font and a positive finite width in virtual pixels. The helper uses the same glyph advances as drawing. Missing glyphs throw, including a missing space when the input contains spaces.

A word that fits exactly stays on its line. If adding it would exceed the width, the intervening run of ordinary spaces becomes a single `\n`. Existing newlines, indentation, trailing spaces and other spacing are preserved. Long words stay intact and can exceed the width. Text without ordinary spaces requires explicit line breaks. The game controls alignment and pagination.

```ts
import { wrapText } from '../src'

// With the bundled 10-pixel font, the first word fills the line.
const dialogue = wrapText(font, 'SUNSET BAY', 60) // 'SUNSET\nBAY'
screen.drawFrame(draw => draw.text(font, dialogue, 10, 20))
```

### Disposal

Each handle exposes a read-only `kind` and a `dispose()` method.

Handles belong to their creating display. Call `dispose()` on each when finished to release its ownership. The last uploaded frame survives asset disposal and resizing. Stopping the loop and calling `screen.dispose()` releases remaining assets, observers, textures, the canvas configuration and the GPU device. Disposal is repeatable. Drawing with released handles or completing a load after shutdown throws.

The [demo](../demo/bay.ts) draws one static frame. Regenerate its PNGs and font metadata with `node demo/assets.mjs` on Node 26.

## Shared settings

| `screen.settings` member | After creation | Behaviour |
| --- | --- | --- |
| `alphaBits` | Read-only | Sets the number of opacity levels to 2 raised to this power. |
| `pixelRounding` | Writable | `'nearest'` rounds half ties toward positive infinity. `'floor'` rounds down. Only final projected positions snap. |
| `quantizeBlending` | Writable | When true, match each blend to the nearest palette entry. |

Change the two writable settings independently before drawing. See [examples](#feature-examples).

Pass a trailing `{ opacity: 0.5 }` to image, sprite or text, alongside any flips for images or sprites. Opacity defaults to 1 and must be finite in [0,1]. Multiply PNG alpha by opacity and round to the nearest of 2ⁿ evenly spaced levels. Zero skips and one replaces. For intermediate values, mix over the current opaque pixel in encoded RGB and round channels to bytes. With quantisation enabled, immediately choose the closest palette entry by squared RGB distance, first on ties.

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

### Scene

| Member | Behaviour |
| --- | --- |
| `camera.x`, `camera.y` | World offset in virtual pixels. Both start at zero. |
| `addLayer(options?): Layer` | Append a layer using the options below. |
| `update(seconds)` | Advance animations and particles, including hidden objects. Supply finite nonnegative seconds. |
| `draw()` | Replace the whole frame without advancing time. |
| `setLighting(options?: Lighting)` | Set [lighting and shadows](#lighting-and-shadows) or omit the argument to disable lighting. |
| `dispose()` | Remove all layers and release their objects. Disposing the screen invalidates all scenes. |

### Layer options

| Option | Default | Values and effect |
| --- | --- | --- |
| `space` | `'world'` | `'world'` subtracts the camera offset. `'screen'` ignores it. |
| `scrollX`, `scrollY` | `1` | Finite [camera multipliers](#tilemaps-and-parallax) for each world axis. |
| `lit` | `true` | Set to false to exclude a world layer from lighting and shadow casting. The read-only `layer.lit` is always false for screen layers. |

### Layer methods

| Method | Result |
| --- | --- |
| `addImage(image, options)` | Image with optional flips. |
| `addSprite(sheet, options)` | [Sprite](#sprite-animation) with optional flips and initial `frame` (default 0). |
| `addText(font, text, options)` | Label with a writable `text` string. |
| `addTilemap(sheet, map, options)` | [Tilemap](#tilemaps-and-parallax) using `TilemapData`. |
| `addEmitter(sheet, options)` | [Emitter](#particles) with `ParticleOptions` in the same options object. |

All five methods validate finite `x` and `y` in `options` before retaining an asset. Each object retains its own asset handle. Release the original separately.

| Member | Applies to | Behaviour |
| --- | --- | --- |
| `x`, `y` | Objects | Writable virtual coordinates at the sprite anchor or top-left by default. |
| `opacity` | Objects | Writable number from 0 to 1, initially 1 unless supplied. |
| `flipX`, `flipY` | Images and sprites | Writable booleans, initially false unless supplied. |
| `visible` | Layers and objects | Defaults to true. Set to false to hide. Objects also accept this at creation. |
| `bringToFront()` | Layers and objects | Move to the end of the parent's drawing order. |
| `remove()` | Layers and objects | Permanently remove and release retained handles, including children. |

Layers and objects draw in insertion order, subject to [lighting order](#lighting-and-shadows).

### Sprite animation

| Sprite member | Behaviour |
| --- | --- |
| `frame` | Setting a valid sheet index ends playback. |
| `playing` | Read-only boolean indicating active playback. |
| `addAnimation(name, { frames, fps, loop })` | Supply a unique name and a nonempty array of valid sheet indices. Optional `fps` must be finite and positive (default 1). Optional `loop` defaults to false. |
| `play(name, restart?)` | Start a registered animation. Repeating the current name preserves progress, pause or completion. Pass true to restart. Unknown names throw. |
| `pause()`, `resume()` | Suspend and continue an unfinished animation. |
| `stop()` | Rewind to the animation's first frame and end playback. |

One-shot playback holds the last frame. Playback accumulates fractional frames across updates and loops. At 10 fps, six updates of 1/60 second reach the next frame, just like one update of 0.1 second.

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

**`layer.addTilemap(sheet, map: TilemapData, options): Tilemap`**

Load tiles as a sprite sheet. The grid sets the tile size. Spritr copies the IDs when you add the map. Cells outside the map are empty.

| TilemapData field | Required | Values |
| --- | --- | --- |
| `columns`, `rows` | Yes | Positive safe integers with a safe integer product. |
| `tiles` | Yes | Array-like sequence of exactly `columns * rows` integers in row order. Use −1 for empty or a valid frame index starting at 0, up to 2³¹−1. |
| `solidTiles` | No | Array of valid frame indices that [cast shadows](#lighting-and-shadows). |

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

### Edit a retained map

`setTile(map, column, row, frame)` changes one cell in the private copy. Coordinates are zero-based integers inside the map. Use a valid sheet frame or `-1` for empty. Invalid edits throw before mutation. Removed maps reject edits. The next draw updates the visible tile and any shadow it casts. Multiple blocker changes before that draw share one shadow grid rebuild.

```ts
import { setTile } from '../src'

// Frame 0 shows a closed door. Opening it also lets light through.
const door = terrain.addTilemap(tiles, {
  columns: 1, rows: 1, tiles: [0], solidTiles: [0],
}, { x: 48, y: 16 })
scene.setLighting({ lights: [{ x: 24, y: 24, radius: 96 }] })
scene.draw()
function openDoor() {
  setTile(door, 0, 0, -1)
  scene.draw()
}
```

Create the door before releasing the original sheet. For narrow gaps within a cell, the game can supply edge frames with transparent pixels or use single-pixel strips. Shadow blockers still span whole solid cells.

## Particles

**`layer.addEmitter(sheet, options): Emitter`**

Each live particle draws one sheet frame. Combine the [object options](#layer-methods) with the following `ParticleOptions` fields.

| Field | Default | Values |
| --- | --- | --- |
| `lifetime` | Required | More than 0 and at most 60 seconds. A particle expires when its age reaches this value. |
| `capacity` | 128 | Integer from 1 to 4,096. New particles replace the oldest when full. |
| `rate` | 0 | Integer from 0 to 4,096 particles per second. |
| `frame` | 0 | Valid sheet frame index. |
| `velocityX`, `velocityY` | 0 | Finite velocities in virtual pixels per second. |
| `spreadX`, `spreadY` | 0 | Finite nonnegative maximum velocity variation per axis, in the same units. |
| `seed` | 0 | Integer from 0 to 2³²−1. The same seed and emission sequence reproduce the same samples. |

| Emitter member | Behaviour |
| --- | --- |
| `count`, `emitting` | Read-only live count and continuous emission state. Initially zero and false. |
| `burst(amount)` | Spawn immediately. Supply a nonnegative safe integer. |
| `start()` | Begin continuous emission after the first full interval. Repeatable. Has no effect at rate zero. |
| `stop()` | Stop new emissions and reset the interval. Live particles keep moving and fading on update. |
| `clear()` | Remove all live particles without changing the emission state. |
| `remove()` | Release the group and its retained sheet reference. |

With a loaded effects sheet named `effectsSheet` and the terrain layer above, try the following sequence.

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

Particles spawn at the emitter's position at the call to `burst()` or `scene.update()`. Moving the emitter changes future births. Existing particles keep their own positions and follow the layer's scroll factor. Opacity fades linearly from the emitter's opacity and uses the existing PNG alpha, alpha depth and blending rules.

Call `scene.update(seconds)` to advance the simulation. Repeated draws leave it unchanged. Skip scene updates to pause both emission and aging. A hidden emitter still updates. See the [star and smoke example](../demo/world.ts).

## Lighting and shadows

**`scene.setLighting(options?: Lighting): void`**

Lighting starts disabled. Call without arguments to disable it again. Pass an object to enable lighting. Spritr copies the settings and lights on each call. To move a lantern, supply its current coordinates before each draw.

| Lighting field | Default | Values |
| --- | --- | --- |
| `ambient` | 0.25 | Base strength from 0 to 1. |
| `mode` | `'palette'` | `'palette'` or `'continuous'`. |
| `lights` | `[]` | Up to 16 point lights. |

| PointLight field | Default | Values |
| --- | --- | --- |
| `x`, `y` | Required | Finite world coordinates. |
| `radius` | Required | More than 0 and at most 1,024 virtual pixels. |
| `strength` | 1 | Number from 0 to 1. |
| `shadows` | `true` | Set to false to ignore blockers. |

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

### Lighting order

With lighting enabled, world layers draw first, then screen layers. Each group preserves insertion order. With lighting disabled, the scene uses the original insertion order across all layers. The display preset applies to the finished frame.

Use `scene.addLayer({ lit: false })` to preserve a world layer’s original colours and exclude its tiles from shadow casting. The layer still scrolls, blends and draws in world order.

Spritr shades each lit source pixel before alpha blending. Unlit source colours and the clear colour at palette index zero are unaffected by shading. For example, smoke can darken in shadow while the unlit scenery seen through it keeps its colour. An empty layer has no effect on the frame.

Spritr projects each light with the camera and current rounding, then samples from pixel centre to pixel centre. Light strength falls linearly to zero at the radius. Contributions add to ambient and cap at 1.

### Shadow casting

List solid frame IDs in `solidTiles` on tilemaps. Visible maps on lit layers cast shadows from those cells independently of their texture or opacity, and require full scroll on both axes when `solidTiles` is supplied with IDs. Screen layers and unlit world layers accept valid solid IDs and ignore them when rendering. Sprites and particles follow their layer’s lighting setting. A ray crossing an intervening cell or touching its corner is blocked. The source and destination cells are exempt so a light can illuminate the wall surface and emit from its own cell. Set `shadows: false` on a light to ignore blockers. Map edges are open.

### Colour matching

`continuous` rounds shaded encoded RGB channels to bytes. `palette` (the default) maps those bytes to the nearest palette colour at the shading step using the same match as strict blending. All blending follows `screen.settings.quantizeBlending`. For palette membership across the final game pixels, use palette lighting, strict blending and Pixel Perfect together. [The Lantern Pass scene lab](../demo/world.ts) exposes all three controls.
