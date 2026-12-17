# Testing Spritr

Follow the [local setup](../README.md#run-locally) first. Run these commands from the project root with Google Chrome installed.

```sh
npm run typecheck
npm run build
npm test
npm run test:chrome
```

## Browser checks

The build writes the pages to `dist/`. Playwright uses installed Google Chrome and starts Vite if needed. The screenshot tests compare every RGB pixel with the original image or black bars. Open [the Safari checks](http://127.0.0.1:5173/tests/safari.html) in Safari with the development server running. The page first checks physical canvas measurements and integer scales at four sizes. It then presents at each size and compares canvas readback with the source. Look for four size passes followed by PASS A/B and repeat draws, PASS translucent PNGs and PASS all 10 palettes. Layout lines alone confirm sizing.

## Release verification

[Phase 6 · v1.0.0](https://github.com/ahdxb/Spritr/releases/tag/v1.0.0) · 17 December 2026 · Apple Silicon Mac

- **Local checks.** Type checking, production builds, 70 unit tests and 16 installed Chrome tests passed with one worker. The extracted browser example loaded the bundled module and submitted its first frame. The local Pages preview passed Moonwake startup, Sunset Bay and the browser check page in Chrome.
- **Packaging.** A fresh clone excluded an untracked file and an ignored file from the ZIP and Pages build. All 11 tracked public files matched. Both [benchmark commands](#performance) ran and returned matching checksums. See the [build instructions](../README.md#build-and-package).
- **Public release.** The repository and release page opened without signing in. The downloaded ZIP matched the local release byte for byte. In signed-out Chrome, [Moonwake](https://ahdxb.github.io/Spritr/) started and paused, [Sunset Bay](https://ahdxb.github.io/Spritr/bay.html) rendered at 3× and the [live checks](https://ahdxb.github.io/Spritr/tests/safari.html) passed four sizes, A/B equivalence, repeat draws, translucent PNGs and all ten palette cases.
- **Limits.** Mac Safari results remain those recorded in [Phase 5](#phase-5), including the live resize limitation. [Physical iPhone and iPad checks](#deferred-device-checks) remain deferred.

## Phase 5

17 December 2026 · v0.9 release candidate · Apple Silicon Mac. Type check, production build, 70 unit tests and 16 installed Chrome tests passed. Run `npm run test:chrome -- --workers=1` for the recorded configuration.

- Chrome headless passed Sunset Bay screenshot comparisons, resize recovery, startup and lifecycle checks. Moonwake caught a star, paused, changed pixels independently with each switch, restored the original frame and resumed. A controlled round with centred drops ended at six stars and zero lives. Replay restored zero stars and three lives. Unit tests cover both outcomes.
- Chrome **simulations** used 390×844 DPR 3 and 820×1180 DPR 2 and their landscape counterparts. Both demos resized live. Moonwake passed strict sky sampling in both orientations and resumed in landscape. The [viewport check](http://127.0.0.1:5173/tests/safari.html?viewport) adds a full viewport canvas and runs A/B after a fresh load in each orientation. [A/B](../tests/equivalence.ts) compares all RGBA bytes at two animation times with fractional camera offsets, both rounding rules and both blend modes, drawing each retained frame twice.
- **After the bounding-box fix**, installed Mac Safari 27.2 at DPR 2 passed the unchanged [fixed canvas checks](http://127.0.0.1:5173/tests/safari.html?fixed). Sunset Bay reference pixels, A/B equivalence and repeat draws passed at every simulated size. Phone portrait and landscape measured 780×1688 (2×) and 1688×780 (4×). Tablet portrait and landscape measured 1640×2360 (5×) and 2360×1640 (7×). Each size used a fresh display on the Mac. Translucent PNGs and all ten palettes passed.
- **Live resize rerun.** The standard page stalled before the first layout report on repeated attempts. A diagnostic in Safari reported a hidden document, zero animation frames and a working ResizeObserver. A temporary copy resolved layout directly from ResizeObserver and replaced each animation-frame wait with a 250 ms timer. The same display passed layout and RGB readback at 640×360 (2×), 1002×602 (3×), 128×80 (0×) and 1320×780 (4×), including recovery. A/B and repeat draws at the final size, translucent PNGs and all ten palettes passed. The unmodified animation-frame sequence remains unconfirmed after the fix.
- **16-bit search rerun.** A temporary Safari probe imported the updated mixer and ran the 13 strict planes batches described below. The checksum was 560049920. All 442 queries sampled at every 31st offset in each batch matched an exhaustive scan. This directly exercised the custom search alongside the 4-bit A/B scene.
- **Before the fix**, Mac Safari passed the standard live resize sequence and restored Sunset Bay from 0× to 8×. Moonwake caught the first star, paused and changed both switch states. Right arrow started another round and missed the centre star. After left input the round eventually ended at five stars. Replay reset the score and all lives. Independent switch pixel effects in Moonwake were confirmed in Chrome only.
- No new iOS or iPadOS simulator runs. [Physical device verification](#deferred-device-checks) remains deferred, including touch, live rotation and device performance.

### Performance

Run from the project root with Node 26.14.0 and the baseline commit available locally. The first command reads the original modules with Git without changing the checkout.

```sh
node --expose-gc tests/benchmark.mjs 4bce50e
node --expose-gc tests/benchmark.mjs
```

[CPU benchmark](../tests/benchmark.mjs), milliseconds per stage or batch of 1,024 blends. Each palette runs in a fresh Node process with 8-bit alpha. The **split** rows record the uncommitted Phase 5 implementation measured before the review fix. The two commands reproduce v0.4 and the current **box** implementation. Each row is one run. Memory is approximate retained heap plus array buffer growth after forced GC, including palette, index map and cache, before clearing. It excludes GPU and peak temporary allocations.

- RGB565 and custom (low 24 bits of i × 0x9e3779) start with `mix((i*97)%65536,65535,128,true)` for i = 0…1023. Warm immediately repeats cold. The next 100 batches vary both indices.
- Planes uses red 0 for the first half and 255 for the second, green i mod 256 and blue round(((i >> 8) & 127) × 255 / 127). For f = 0…12 the benchmark times `mix(i*97%32768,65535,122+f,true)`. Batch zero is cold. Changing statistics cover the next 12 batches, so nearest-rank p95 equals maximum. Warm repeats batch zero after all 13. Free repeats batch zero unrestricted for each palette.

| Palette | Palette + map | Mixer setup | Cold | Warm | Changing median / p95 / max | Free | MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| RGB565 v0.4 | 3.84 | 0.020 | 38.05 | 0.075 | 33.64 / 37.85 / 38.52 | 0.094 | 3.23 |
| RGB565 split | 3.74 | 0.530 | 0.20 | 0.082 | 0.014 / 0.037 / 0.161 | 0.067 | 2.37 |
| RGB565 box | 3.91 | 0.579 | 0.19 | 0.083 | 0.015 / 0.036 / 0.169 | 0.067 | 2.37 |
| Custom v0.4 | 3.61 | 0.017 | 36.81 | 0.083 | 33.79 / 36.28 / 36.85 | 0.080 | 3.23 |
| Custom split | 3.58 | 0.049 | 8.81 | 0.104 | 0.400 / 0.554 / 1.784 | 0.064 | 3.92 |
| Custom box | 3.74 | 0.077 | 9.51 | 0.080 | 0.407 / 0.616 / 2.221 | 0.166 | 4.02 |
| Planes v0.4 | 3.79 | 0.015 | 41.83 | 0.089 | 41.03 / 41.41 / 41.41 | 0.086 | 2.79 |
| Planes split | 3.75 | 0.044 | 79.59 | 0.138 | 71.55 / 73.19 / 73.19 | 0.090 | 3.31 |
| Planes box | 3.77 | 0.035 | 7.04 | 0.077 | 0.342 / 0.611 / 0.611 | 0.069 | 3.38 |

The original split test ignored distance already required on other axes. Halfway between red planes it searched much of each plane. The fix stores two packed RGB corners per subtree, visits the nearer box first and prunes only when the minimum squared distance exceeds the best match. Equal bounds remain eligible for earlier indices. The spread-out custom workload gained about 100 KiB and showed a slightly higher changing median. RGB565 bypasses both searches.

Checksums matched across versions (RGB565 34457814528, custom 31969443210 and planes 560049920 for the 13 strict batches). [Regression tests](../tests/unit/quantization.test.ts) compare individual indices against a full scan across all depths, including ties across a partition, duplicates and a modified grid. The planes test checks the full checksum, samples each batch against brute force and counts palette reads on fresh queries to catch excessive traversal without a timing threshold. RGB565 detection checks every entry and allocates 512 bytes of channel tables. The custom tree uses at most 128 KiB of index storage plus tree nodes, with depth at most 24. Its build is included in cold time. Custom and smaller palettes clear the result cache at 65,536 entries before inserting another. Unrestricted blending skips search.

The initial independent v0.4 RGB565 probe took 37.0 ms cold and 0.070 ms warm. Timings vary with JIT and machine load. A separate pre-review v0.9 custom cold run reached 18.34 ms, enough to miss a 60 Hz frame. Sparse or adversarial distributions can force visits to many leaves, potentially all entries. The sampled palette and batch size cannot guarantee a frame budget.

[Moonwake](../tests/browser/moon.spec.ts) recorded 120 requestAnimationFrame intervals per policy during play in Chrome. Median / p95 / maximum were 16.7 / 16.7 / 16.8 ms unrestricted and 16.7 / 16.7 / 16.8 ms strict. These measure browser cadence for the 4-bit game. The Node batches isolate 16-bit mixing. Neither measures GPU execution time. Moonwake's 256×144 frame costs 144 KiB each for the CPU buffer and GPU frame texture. A full 16-bit palette texture adds 256 KiB.

## Phase 3 and 4 regression review · 17 December 2026

All three failures were reproduced before the fixes. After the final playback review, type checking, production build, 56 unit tests and 12 installed Chrome tests passed. The Mac Safari results below predate the final playback changes.

- [Moonwake screenshot check](../tests/browser/moon.spec.ts) samples the composited sky at device resolution, excluding HTML overlays and bars. The sample follows the canvas after rotation. Chrome touch simulation at 390×844 DPR 3 showed 4,418 off-palette pixels in this sample before the CSS change. With pixelated rendering the count was zero in portrait and at 844×390 landscape. Physical iPhone and iPad testing remains deferred.
- [Public PNG loader checks](../tests/alpha.ts) passed in Chrome and installed Mac Safari 27.2 at DPR 2. Real 1×1 PNGs with #211d40 at alpha 128 and 64 produced the expected RGB over #ffefb0. The loader rejected #221d40 at alpha 64. Both browsers also passed the four size checks, A/B comparisons, repeated draws and ten palette cases.
- [Animation tests](../tests/unit/drawing.test.ts) compare three seconds of incremental updates with single updates of the same duration. They cover 10, 30 and 60 fps at 60 Hz and 15, 30 and 60 fps at 144 Hz. Checks include frame boundaries, resuming after multiple loops and keeping completed one-shot animations stopped.

## Phase 4 · v0.4 · 17 December 2026

Type check, production build, 43 unit tests and 12 installed Chrome tests passed. Round tests cover victory and defeat. [Chrome gameplay checks](../tests/browser/moon.spec.ts) catch the first star, pause, compare frozen frames with each switch, restore the original pixels and resume with keyboard input. Simulated touch at 390×844 DPR 3 starts with an arrow tap, pauses, rotates to 844×390 and toggles blending. The 820-pixel simulation covers Sunset Bay only.

Installed Mac Safari 27.2 at DPR 2 repeated the four pixel sizes, A/B comparisons and ten palettes successfully. Moonwake started and showed 12/12 with Replay. The individual switch effects were verified in Chrome. Safari steering, both switch effects in gameplay and replay were not independently verified. No physical mobile tests or new simulator runs were performed.

## Phase 3 · v0.3 · 17 December 2026

Type check, build, 41 unit tests and 10 installed Chrome tests passed. Unit coverage includes all four alpha depths, endpoints, partial source alpha, overlap order, shared ownership, visibility and playback. Chrome and installed Mac Safari 27.2 (DPR 2) passed all four sizes, ten palette cases and [A/B comparison](../tests/equivalence.ts) at two animation frames, fractional camera offset and all four switch combinations with repeated draws. Safari sizes were 640×360, 1002×602, 128×80 and 1320×780. Chrome cleanup checks now expect r32uint. Physical mobile checks and large custom palette performance remain open.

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
2. Open `/bay.html` in portrait. Record physical width, height and scale. Verify the [viewport calculation](API.md#create-a-display), sharp stars, an unbroken thin frame and centred bars differing by at most one physical pixel.
3. Tap **Small canvas**. Check for 0× and the enlarge message. Tap **Restore canvas** and confirm the scene returns without a reload.
4. Rotate to landscape with the demo still open. Repeat steps 2 and 3, then rotate back. Check for stale dimensions, clipping or blur. Save screenshots of both orientations and record any failures for the device test record.
5. Open `/` for Moonwake. Hold and release both directions, pause and compare the ticks and moon halo independently. Rotate during play, check controls remain reachable and test Replay after a round.
