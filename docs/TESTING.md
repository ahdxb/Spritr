# Testing Spritr

Follow the [local setup](../README.md#run-locally) first. Run these commands from the project root with Google Chrome installed.

```sh
npm run typecheck
npm run build
npm test
npm run test:chrome
```

## Browser checks

The build writes both pages to `dist/`. Playwright uses installed Google Chrome and starts Vite if needed. The screenshot tests compare every RGB pixel with the original image or black bars. Open [the Safari checks](http://127.0.0.1:5173/tests/safari.html) in Safari with the development server running. The page first checks physical canvas measurements and integer scales at four sizes. It then presents at each size and compares canvas readback with the source. Look for four size passes followed by PASS all 10 palettes. Layout lines alone confirm sizing.

## Phase 2 checks on 17 December 2026

After the Phase 1 and 2 review, type checking, the build, 35 unit tests and 10 Chrome tests passed. New checks cover canvas ownership and reuse, GPU size limits and recovery, and async callback errors. The Safari results below predate these fixes.

### Before the review

Vitest passed 34 tests, including every index in each default and custom palette, snapping, flips, clipping, transparency, fonts, invalid inputs and disposal.

- Installed Chrome on Mac passed 7 Playwright tests. Full scene screenshots matched at the Phase 1 sizes and both simulated orientations below. Startup failures, size recovery, failed loading, disposal during loading and explicit destruction of both textures and the device passed.
- Installed Mac Safari 27.2 at DPR 2 matched the composed scene at 640×360, 1002×602, 128×80 and 1320×780. Both browsers passed first and last index and transparent pixel checks for all ten palettes. The test takes one canvas snapshot per frame because repeated partial copies returned black in Safari.
- Physical iPhone and iPad checks remain deferred. The simulator results below are historical.

## Phase 1 record

17 December 2026 · [First pixels screenshot](screenshots/first-pixels.png)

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

## Deferred device checks

Repeat on **both** an iPhone running iOS 26+ and an iPad running iPadOS 26+. Serve the contents of `dist/` at the root of a trusted HTTPS site. Plain HTTP over a LAN can prevent WebGPU startup.

1. In Safari at default zoom, open `/tests/safari.html` in portrait. Record model, OS, Safari version, DPR and all four sizes and the palette result. Repeat in landscape.
2. Open `/` in portrait. Record physical width, height and scale. Verify the [viewport calculation](API.md#create-a-display), sharp stars, an unbroken thin frame and centred bars differing by at most one physical pixel.
3. Tap **Small canvas**. Check for 0× and the enlarge message. Tap **Restore canvas** and confirm the scene returns without a reload.
4. Rotate to landscape with the demo still open. Repeat steps 2 and 3, then rotate back. Check for stale dimensions, clipping or blur. Save screenshots of both orientations and record any failures for the device test record.
