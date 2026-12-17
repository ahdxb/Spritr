# 3. Preparing artwork and palettes

[Previous](02-first-scene.md) · [Contents](index.md) · [Next: Sprites and animation](04-animation.md)

[Setup](index.md#run-the-exercises) · [Run the exercise](http://127.0.0.1:5190/docs/guide/play.html?chapter=3) · [Complete TypeScript](../../demo/guide/03-artwork.ts)

Give the keeper a warm lantern that reads against a cool night. Lantern Pass uses a four-bit colour depth and a single 16-entry palette. The first eight entries give the sky, mountains and sea their cool ramp. The last eight extend from plum shadows through red cloth to warm gold and near-white.

![The 16 colours in Lantern Pass, starting with deep blue and ending with cream.](illustrations/03-swatches.png)

![Close-ups of the keeper holding the six-pixel lantern with gold glass and then with blue-green glass.](illustrations/03-artwork.png)

*The gold glass repeats the warmer light in the cottage windows. The blue-green glass shares a colour with the landscape.*

## Paint the lantern in palette indices

In the exercise, each hexadecimal character is a palette index and spaces leave transparent pixels. The [PNG helper](../../demo/guide/png.ts) writes the corresponding RGB bytes and encodes RGBA with `fast-png`. It makes a temporary blob URL, awaits `screen.loadImage` and revokes the URL. Spritr also uses `fast-png` internally when it decodes PNGs. The drawing patterns, seeded landscape generation and PNG encoding are project code.

This excerpt belongs inside `run(screen, ui)` in [the reference exercise](../../demo/guide/03-artwork.ts). That file imports `loadPng` from `./png` and `colours` from `../story-art`. The workshop edit below uses the equivalent paths from its own folder.

```ts
const pattern = [
  '  ee  ',
  '  88  ',
  ' 8bb8 ',
  ' 8df8 ',
  ' 8dd8 ',
  ' 8888 ',
]
const lantern = await loadPng(screen, colours, 6, 6, pattern.flatMap((row, y) =>
  [...row].flatMap((c, x) => c === ' ' ? [] : [[x, y, parseInt(c, 16)]])
))
screen.drawFrame(frame => {
  frame.image(lantern, 98, 100)
})
```

Here `d` is 13 and `f` is 15. The real film generates a five-frame effects sheet, including a different lantern drawing, in [story-art.ts](../../demo/story-art.ts). You can also export a lossless sRGB PNG from a pixel editor and load its URL with the same public API. Visible PNG samples must match the palette exactly. Alpha is independent of the colour index, so index zero is a valid opaque ink when it has nonzero alpha.

**Try it.** Select **Sea green (6)**. Then try using palette index 12 for the glass in `makeLantern`. Keep the bright pinprick at index 15 and inspect whether the lantern still reads at the smallest presentation scale.

## Paint the workshop lantern

In `demo/lantern-workshop/shot.ts`, insert these two imports above `buildShot`. Keep the loader and display type imports.

<!-- workshop: before demo/lantern-workshop/shot.ts | export async function buildShot -->
```ts
import { colours } from '../story-art'
import { loadPng } from '../guide/png'

```

In the same file, add this under `// Load props`. Each non-space character creates an opaque pixel. The letters are palette indices in hexadecimal.

<!-- workshop: after demo/lantern-workshop/shot.ts | // Load props -->
```ts
  const pattern = ['  ee  ', '  88  ', ' 8bb8 ', ' 8df8 ', ' 8dd8 ', ' 8888 ']
  const lantern = await loadPng(screen, colours, 6, 6, pattern.flatMap((row, y) =>
    [...row].flatMap((c, x) => c === ' ' ? [] : [[x, y, parseInt(c, 16)]])
  ))

```

Then insert this under `// Draw props` in the frame callback.

<!-- workshop: after demo/lantern-workshop/shot.ts | // Draw props -->
```ts
        frame.image(lantern, x + 20, 100)
```

**Workshop checkpoint.** At second 2 the gold lantern moves with the keeper. Change each `d` to `6` in the pattern to compare cool and warm glass. Restore the gold version after comparing. The next chapter uses the film’s ready-made lantern frame to keep the finished artwork consistent with the effects sheet.

## Common mistakes

- **A PNG is rejected for an unexpected RGB value.** Sample partially transparent edges as well as opaque pixels. Export exact sRGB values and keep straight alpha. Resampling and colour conversion can create new samples.
- **A flat dark rectangle surrounds the lantern.** Leave unused pixels at alpha zero. Filling them with palette index zero at full alpha paints over the scene.
- **The display rejects the palette.** Four bits requires exactly sixteen entries. Keep every loaded image, sprite sheet and font on that same palette.
