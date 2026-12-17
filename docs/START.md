# Your first Spritr frame

Use a WebGPU-capable browser on localhost or trusted HTTPS. Start with current Chrome or Safari 26+ on an Apple Silicon Mac.

## From the release ZIP

Download [spritr-2.1.0.zip](https://github.com/ahdxb/Spritr/releases/download/v2.1.0/spritr-2.1.0.zip) and extract it. The attached ZIP includes a ready-to-run browser module. GitHub's automatic source archives require a build.

From the extracted folder, serve the example with Python 3 or any local static server.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory browser
```

Open [localhost](http://127.0.0.1:8000/). Look for a sailboat beside a lighthouse. In `browser/index.html`, change the boat's x coordinate from 44 to 84 and reload. The boat moves 40 game pixels to the right.

For your own game copy `browser/spritr.js` and `browser/LICENSES.txt` together. If you reuse the images, include the [artwork credit](../public/ARTWORK.txt). The browser module bundles its dependencies.

## From TypeScript

[Run the project locally](../README.md#run-locally) and open Sunset Bay. The entry point is [demo/main.ts](../demo/main.ts). [demo/bay.ts](../demo/bay.ts) loads the images and draws the scene. Try changing a boat position there.

In a Vite project, copy the entire Spritr `src` directory to `src/spritr`, install `fast-png@8` and include `@webgpu/types` in your TypeScript types. Import from `./spritr` in `src/main.ts`. Copy the sample PNGs and font.json into the site's public directory to run the [first frame example](API.md#draw-a-frame).

### Using declarations from the browser ZIP

For TypeScript projects using bundler resolution, copy `spritr.js`, `spritr.d.ts`, the entire `types/` directory and `LICENSES.txt` from `browser/` into the same folder. Keep the directory structure intact.

```ts
import { Spritr, type Screen } from './spritr.js'

const screen: Screen = await Spritr.create(document.querySelector('canvas')!, {
  virtualWidth: 320, virtualHeight: 180, colorDepth: 4, palette: 'default',
})
```

You can omit the annotation and let TypeScript infer the screen type. The name is especially useful for functions that receive a screen. See [the Bay loader](../demo/bay.ts).

## If the canvas stays blank

- Check the browser's WebGPU support and use localhost or HTTPS. Opening an HTML file directly can block module and asset loading.
- Give the canvas a CSS size large enough for the virtual display. At scale zero Spritr clears to black.
- Check that image URLs resolve and every visible PNG colour belongs to the selected palette.

Next, [animate the boat](API.md#retained-scenes) or study [Moonwake's game loop](../demo/moon.ts).

## v2 Developer Guide

Build the one-minute Lantern Pass short across twelve illustrated chapters. Follow the cumulative workshop or open any chapter’s browser exercise and TypeScript source. Follow the [Developer Guide setup and contents](guide/index.md).

## v2 showcase

With the Spritr development server running, open [Lantern Pass](http://127.0.0.1:5173/world.html). The one-minute story plays automatically unless reduced motion is requested or the page opens in the background. Pause or drag the time slider to inspect a moment. Choose Resume to continue or Replay at the end. The short is silent and its captions are part of the virtual frame.

Choose [Scene lab](http://127.0.0.1:5173/world.html?lab) for the original rendering controls. Watch the terrain move at 30 virtual pixels per second. The near ridge moves at 15 and the far ridge at 10. The sky, stars and score stay fixed. Pause and drag the camera slider to compare the two ridges against a wall. Set rounding to Floor and move the slider in tenths of a pixel.

Collect a star to increment the score and spawn sparks. Stop the smoke and let the existing plume fade. Start it again, then clear the live particles. Pause to hold the current scene while comparing lighting, blending and display modes. Switch Lighting between Continuous and Off while paused near a wall. The terrain and smoke change while the mountains and sky retain their colours. Changing alpha depth reloads the example with that depth.

The [scene source](../demo/world.ts) wires the controls, and the [API](API.md#tilemaps-and-parallax) shows how to use the features in your own scene.
