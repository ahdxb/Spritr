# Spritr Developer Guide

Build **Lantern Pass**, a silent, one-minute pixel-art short. A young keeper carries a fallen star to a dark beacon and answers a fishing boat’s signal. Start with the blank 256×144 screen, stage the walk across the pass, then assemble the story clock and replay controls in chapter 12.

## Run the exercises

Use the v2 source checkout or extracted release ZIP, Node.js and npm (verified setup uses Node 26), and a WebGPU browser on an Apple Silicon Mac. Start with current Chrome or Safari 26+. The [test record](../TEST-HISTORY.md#developer-guide) lists the configurations checked for this guide. Serve the checkout on localhost so modules and assets can load.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5190 --strictPort
```

Try the [online exercises](https://ahdxb.github.io/Spritr/docs/guide/play.html) or open the local [exercise player](http://127.0.0.1:5190/docs/guide/play.html). Every chapter has a direct exercise link and a complete TypeScript entry point. Use the page’s **Chapter** selector and **Open** button to switch exercises. The examples start independently and generate their PNGs and font data from source. Edit the linked TypeScript and let Vite reload the exercise. If you choose a different port, substitute it in the exercise URLs.

For a built copy, run `npm run build` and serve `dist/` at the site root on localhost. The exercise player is at `/docs/guide/play.html`. Read the chapters in this checkout.

## Build the workshop

Start at chapter 1. You’ll use one page, `lantern-workshop.html`, and one source folder, `demo/lantern-workshop/`. Keep them as you work through the **Workshop checkpoint** in each chapter. The same slider starts by projecting a single star and ends as the short’s seek bar. Chapters 6 and 8 rehearse a tiled route and stateful emissions with Lantern Pass art. Chapter 9 uses the tiled route to rehearse shadows. In the final chapter, keep the original trail composition and write the time-driven smoke, gust and firefly motion used for arbitrary seeking.

### Join at any chapter

Every chapter opens independently in the exercise player. To join the cumulative workshop midway, assemble the checkpoint immediately before that chapter, then apply its edits. For chapter 12, run this from the repository root.

```sh
node scripts/assemble-guide.mjs 11
```

The command takes the exact marked code blocks from the guide and writes the workshop page and source folder. It stops if any target file is already present. Open `http://127.0.0.1:5190/lantern-workshop.html` with Vite running. To reproduce the completed workshop in a checkout without workshop files, pass `12`. For a from-scratch walkthrough, create the page and source yourself using chapter 1.

### Which version do I need?

All twelve chapters are available in the [v2.1.0 ZIP](https://github.com/ahdxb/Spritr/releases/download/v2.1.0/spritr-2.1.0.zip). Follow the guide included with your copy of Spritr. This edition uses the new `Screen` type from v2.1.0. For v2.0.0 use the [matching guide](https://github.com/ahdxb/Spritr/blob/v2.0.0/docs/guide/index.md). The exercises import its TypeScript source directly. If you only want to draw a first frame with the bundled browser module, see [Getting started](../START.md).

## Contents

| Chapter | What you’ll build |
| --- | --- |
| [1. Understanding the virtual console](01-virtual-console.md) | Clear a virtual frame and place the first star |
| [2. Creating your first scene](02-first-scene.md) | Draw the cottage, keeper and opening caption |
| [3. Preparing artwork and palettes](03-artwork.md) | Draw a lantern against a shared sixteen-colour palette |
| [4. Sprites and animation](04-animation.md) | Time the keeper’s walk cycle and travel |
| [5. Layers, cameras and parallax](05-parallax.md) | Hold the sky and caption while the trail and ridges move |
| [6. Building worlds with tilemaps](06-tilemaps.md) | Lay out a reusable route for a bridge rehearsal |
| [7. Transparency and colour blending](07-blending.md) | Tune the lantern halo over the trail |
| [8. Particles, smoke and atmospheric effects](08-particles.md) | Rehearse the star catch and chimney plume |
| [9. Lighting and shadows](09-lighting.md) | Carry a point light past a masonry wall |
| [10. Retro display effects](10-display.md) | Compare the relit beacon on different displays |
| [11. Performance and resource management](11-performance.md) | Release a cast, then a scene, while preserving presentation |
| [12. Building Lantern Pass from scratch](12-lantern-pass.md) | Stage, seek and replay all sixty seconds |

Use the [API reference](../API.md) for signatures, limits and defaults. See the [Spritr design principles](../../PROJECT.md#design-principles) for the division of responsibilities between the renderer and the designer.

The illustrations are captures of the included exercises. Lantern Pass artwork is credited to ahdxb under [CC BY 4.0 and the repository artwork notice](../../public/ARTWORK.txt). The guide and example code use the [MIT licence](../../LICENSE).
