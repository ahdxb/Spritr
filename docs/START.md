# Your first Spritr frame

Use a WebGPU-capable browser on localhost or trusted HTTPS. Start with current Chrome or Safari 26+ on an Apple Silicon Mac.

## From the release ZIP

Download [spritr-1.0.0.zip](https://github.com/ahdxb/Spritr/releases/download/v1.0.0/spritr-1.0.0.zip) and extract it. The attached ZIP includes a ready-to-run browser module. GitHub's automatic source archives require a build.

From the extracted spritr-1.0.0 folder, serve the example with Python 3 or any local static server.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory browser
```

Open [localhost](http://127.0.0.1:8000/). Look for a sailboat beside a lighthouse. In `browser/index.html`, change the boat's x coordinate from 44 to 84 and reload. The boat moves 40 game pixels to the right.

For your own game copy `browser/spritr.js` and `browser/LICENSES.txt` together. If you reuse the images, include the [artwork credit](../public/ARTWORK.txt). The browser module bundles its dependencies.

## From TypeScript

[Run the project locally](../README.md#run-locally) and open Sunset Bay. The entry point is [demo/main.ts](../demo/main.ts). [demo/bay.ts](../demo/bay.ts) loads the images and draws the scene. Try changing a boat position there.

In a Vite project, copy the entire Spritr `src` directory to `src/spritr`, install `fast-png@8` and include `@webgpu/types` in your TypeScript types. Import from `./spritr` in `src/main.ts`. Copy the sample PNGs and font.json into the site's public directory to run the [first frame example](API.md#draw-a-frame).

## If the canvas stays blank

- Check the browser's WebGPU support and use localhost or HTTPS. Opening an HTML file directly can block module and asset loading.
- Give the canvas a CSS size large enough for the virtual display. At scale zero Spritr clears to black.
- Check that image URLs resolve and every visible PNG colour belongs to the selected palette.

Next, [animate the boat](API.md#retained-scenes) or study [Moonwake's game loop](../demo/moon.ts).
