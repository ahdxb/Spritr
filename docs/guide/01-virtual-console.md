# 1. Understanding the virtual console

[Contents](index.md) · [Next: Creating your first scene](02-first-scene.md)

[Setup](index.md#run-the-exercises) · [Run the exercise](http://127.0.0.1:5190/docs/guide/play.html?chapter=1) · [Complete TypeScript](../../demo/guide/01-console.ts)

Give Lantern Pass a screen 256 pixels wide and 144 high. Coordinates start at the upper-left. The last visible pixel is at (255, 143). Start with a blank night and make the falling star the first thing the viewer can see.

![Three close-ups of the same area on the night screen. The first is blank, the second shows a tiny cross one cell farther right than the third.](illustrations/01-console.png)

*Left to right, the clear colour, nearest rounding at x = 126.5, and floor rounding at the same position. The crop is enlarged for inspection.*

## Open and clear the console

Give the canvas a CSS size, then choose the virtual dimensions separately. This complete minimal entry point assumes a canvas on the page and a TypeScript file in `demo/`. The clear uses index zero of the sixteen-entry story palette.

```ts
import { Spritr } from '../src'
import { colours } from './story-art'

const screen = await Spritr.create(document.querySelector('canvas')!, {
  virtualWidth: 256, virtualHeight: 144, colorDepth: 4, palette: colours,
})
screen.drawFrame(() => {})
```

For a fixed starting size use `canvas { width: 512px; height: 288px; image-rendering: pixelated; }`. The exercise instead sizes the canvas to the available space. It generates a star using two palette colours with [a small PNG helper](../../demo/guide/png.ts), loads it and draws it with `frame.image(star, x, 70)`.

## Keep the fraction until projection

In the exercise, `x` starts at 126.5. Spritr places the star’s top-left at 127 with Nearest and 126 with Floor. For a world object in a camera scene, compute the projected coordinate from the object and the camera first. Spritr then snaps that final position once. The virtual frame is composed on this shared grid and presented at the largest whole scale that fits the measured canvas. At 4× a one-pixel game step covers four physical pixels along each axis. Extra space forms bars around the picture.

**Try it.** Select **Clear screen** to start from the blank canvas. Restore the star and move **Star x** in quarter-pixel steps. Resize the window and repeat. The change in size alters the size of each step on the display. The threshold for stepping to the next virtual cell stays the same.

## Build the workshop page

Create `lantern-workshop.html` at the repository root. Save the two TypeScript files below in a new directory named `demo/lantern-workshop/`. All paths in the guide are relative to the repository root. Keep the server running and reload [your workshop page](http://127.0.0.1:5190/lantern-workshop.html) after each chapter’s edits.

<!-- workshop: create lantern-workshop.html -->
```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lantern Pass workshop</title>
<main>
  <canvas aria-label="Lantern Pass workshop frame"></canvas>
  <p id="status" role="status">Starting WebGPU…</p>
  <fieldset id="workshop" disabled>
    <legend>Workshop preview</legend>
    <label for="time">Story time in seconds</label>
    <div class="row">
      <input id="time" type="range" min="0" max="60" step="0.01" value="0">
      <output for="time">0.00</output>
    </div>
  </fieldset>
</main>
<script type="module" src="./demo/lantern-workshop/main.ts"></script>
</html>
```

The preview slider supplies a time to a single function, `shot.draw`. It is already enough to inspect fractional movement. Chapter 12 will also drive the same function from the browser clock.

<!-- workshop: create demo/lantern-workshop/main.ts -->
```ts
import { Spritr } from '../../src'
import { colours } from '../story-art'
import { buildShot } from './shot'
import '../world.css'

async function start() {
  const canvas = document.querySelector('canvas')!
  const status = document.querySelector<HTMLElement>('#status')!
  const controls = document.querySelector<HTMLFieldSetElement>('#workshop')!
  const time = document.querySelector<HTMLInputElement>('#time')!
  const clock = document.querySelector('output')!
  const screen = await Spritr.create(canvas, {
    virtualWidth: 256, virtualHeight: 144, colorDepth: 4, palette: colours,
  })
  let disconnect = () => {}
  function dispose() {
    disconnect()
    screen.dispose()
  }
  addEventListener('pagehide', event => { if (!event.persisted) dispose() })
  try {
    const shot = await buildShot(screen)
    // Preview
    function show(seconds: number) {
      shot.draw(seconds)
      clock.value = seconds.toFixed(2)
    }
    time.oninput = () => show(time.valueAsNumber)
    show(0)
    // Ready
    controls.disabled = false
    status.hidden = true
  } catch (error) {
    dispose()
    throw error
  }
}

start().catch(error => { document.querySelector('#status')!.textContent = String(error) })
```

In `demo/lantern-workshop/shot.ts`, add the star using the supplied [PNG helper](../../demo/guide/png.ts). At zero draw the clear colour only. At second 1 the star’s x is 126.5. At second 2 it is 126.75. Both round to 127 with the default setting.

<!-- workshop: create demo/lantern-workshop/shot.ts -->
```ts
import type { Spritr } from '../../src'
import { colours } from '../story-art'
import { loadPng } from '../guide/png'

export async function buildShot(screen: Awaited<ReturnType<typeof Spritr.create>>) {
  const star = await loadPng(screen, colours, 3, 3, [
    [1, 0, 13], [0, 1, 13], [1, 1, 15], [2, 1, 13], [1, 2, 13],
  ])
  return {
    draw(seconds: number) {
      screen.drawFrame(frame => {
        if (seconds > 0) frame.image(star, 126.25 + seconds * .25, 70)
      })
    },
  }
}
```

**Workshop checkpoint.** Start at 0, then move the slider to 1 and 5. The night clears at 0 and the star takes a one-pixel step between 1 and 5. Change the display creation options to include `pixelRounding: 'floor'` to compare. Restore the default before moving on.

## Common mistakes

- **A blank black canvas.** Confirm WebGPU startup, check the status message and give the canvas room for at least 1× in physical pixels. A smaller canvas suspends presentation. The exercise’s blank night is the palette colour `#090E24`.
- **A drifting sprite loses small movements.** Keep its position as a fractional number and accumulate movement there. Rounding the stored position on each update can erase every increment.
- **The camera step looks different on a large monitor.** Check the composed frame in Pixel Perfect. Adjust timing or the art at virtual resolution if the movement looks too abrupt.
