# Spritr test history

These records describe the builds and environments tested at the time. For current instructions, verification limits and deferred checks, see [Testing Spritr](TESTING.md).

## v2.3.0 RC.2

**2.3.0-rc.2 · 20 December 2026.** See [RC.1 results](#v230-rc1) for the preceding build.

| Check | Result |
| --- | --- |
| Clean source and extracted ZIP | Apple M5, macOS 27.2.1, Node 26.14.0 and npm 11.21.3. Separate offline installs with scripts disabled passed type checking, lint, 130 unit tests and production builds. Production trees matched byte for byte. |
| TypeScript | The extracted browser declarations passed the strict bundler-resolution consumer, including primitive groups, direct commands and remaps. The candidate’s `Spritr` type remained assignable in both directions with the v2.0.0 source and v2.1.0 browser types. |
| Chrome 159.0.8154.107 on Mac | All 40 headless tests passed on the extracted candidate using one worker and both timing probes. A combined frame with terrain, turned and remapped sprites, text and all four primitives matched across drawing paths and at exact 4× magnification. All twelve guide exercises passed. Phone and tablet viewports were simulated. |
| Safari 27.2 on Mac at DPR 2 | The extracted production build in a visible iframe passed pixel and resize checks at 640×360, 1002×602, 128×80 and 1320×780, repeated draws, direct and retained equivalence, translucent PNGs and ten palettes. The browser module passed first frame and matching direct and retained draws with primitives, remaps, anchors, turns, tile editing and wrapped text. Lantern Pass sought to 0:32. The six preset checksums were distinct and returning to Pixel Perfect restored its original checksum. |

**Packaging.** The local ZIP inventory, first-frame example, licence comparison and Pages preview passed. All 159 packaged source and documentation files matched the checkout. The packaging run used a temporary Git index for new files.

**Primitive and remap regressions.** Coverage includes clipped and reversed lines, degenerate shapes, outlines with translucent corners, fractional cameras, both rounding modes, parallax, ordering, group visibility and disposal, source alpha, strict blending, lighting, simultaneous substitutions, invalid replacements and two sprites sharing one sheet.

**Frostline artwork.** A separate local Safari harness used the game’s terrain and unit generator. The original sheet had four extra grey pixels in the first red frame where the preceding car shadow crossed the cell boundary. A temporary copy of the generator clipped each cell to 24×24. Three index substitutions then matched all eight authored red variants. Twelve frame comparisons passed with three camera positions, one car switching teams in both directions, a world health bar, a clipped selection box and a fixed command strip in Pixel Perfect and Arcade CRT. This was an isolated rendering comparison. The original game files stayed intact.

**CPU probes.** The three Node probes completed sequentially. At 256×144, one continuous light on sparse terrain took 1.43 ms median CPU time. The 16-light sparse shadow stress case took 53.61 ms. In all eight smoke cases, 49,152 bytes of retained particle array buffers returned to baseline after removal and forced garbage collection.

**Workload probe.** At 384×224 with 3× presentation, median JavaScript composition time over 30 samples was 8.5 ms for 4,096 opaque sprites, 25.4 ms for translucent sprites, 32.3 ms for particles, 44.0 ms for lit opaque sprites and 58.2 ms for translucent sprites plus particles. This synthetic workload uses unremapped sprites. Times varied from RC.1 and do not isolate the cost of either feature. Heavy scenes exceeded the 16.7 ms budget at 60 Hz. The probe excludes GPU completion.

Physical iPhone and iPad checks remain [deferred](TESTING.md#deferred-device-checks). All candidate checks were local.

## v2.3.0 RC.1

**2.3.0-rc.1 · 20 December 2026.** See the [development checks and experiments](#v230-development-build) for earlier results.

| Check | Result |
| --- | --- |
| Clean installs and builds | Apple M5, macOS 27.2.1, Node 26.14.0, npm 11.21.3. Separate source and ZIP extractions passed offline `npm ci` with scripts disabled, type checking, lint, 123 unit tests and production builds. The production trees matched byte for byte. All twelve guide workshop checkpoints assembled and type checked with the demo sources. |
| TypeScript | The strict consumer compiled against the extracted browser declarations with bundler resolution. The candidate’s `Spritr` type and each of the v2.0.0 source and v2.1.0 browser types were assignable in both directions. |
| Chrome 159.0.8154.107 on Mac | All 40 headless checks passed on the extracted candidate with one worker and both timing probes. Coverage included exact 4× pixels, direct and retained drawing, asset diagnostics, proportional text, turns, tile edits, resize recovery, simulated touch, display controls and all twelve guide chapters. |
| Packaging and local preview | The ZIP inventory, browser first frame, licence comparison and local Pages preview passed in Chrome. All 157 packaged source and documentation files matched the checkout. The ZIP used a temporary Git index to include new files. |
| Safari 27.2 on Mac, DPR 2 | A visible iframe served the extracted production build. Exact pixel checks passed at 640×360, 1002×602, 128×80 and 1320×780, including 0× recovery. Direct and retained equivalence, repeat draws, translucent PNGs, all ten palettes and the bundled first frame passed. A second comparison exercised `wrapText`, `measureText`, `setTile`, anchors and a quarter turn in the browser module. Lantern Pass sought to 0:32. Six display styles produced distinct checksums and returning to Pixel Perfect restored the original. This checks differences and recovery without per-style reference images. |

Two issues surfaced during verification. Clean installs initially rejected inconsistent lockfile metadata for Vite’s optional Windows dependency. The corrected version matches the locked 0.1.0 archive. The first Chrome run passed 39 of 40 checks and saw off-palette pixels immediately after a simulated phone rotation. The screenshot test now waits for both backing dimensions and a repaint before sampling. It still requires zero off-palette pixels. Both viewport sizes passed five consecutive runs each.

The three [Node probes](TESTING.md#performance-and-memory) ran sequentially after the browser tests. At 256×144, one continuous light on sparse terrain took 1.70 ms median CPU time. The sparse 16-light shadow stress case took 58.98 ms. Across eight smoke configurations, the 960-particle workload retained 49,152 bytes of array buffers until removal, then returned to baseline after forced garbage collection. These measurements exclude GPU memory.

The [Chrome workload probe](../tests/browser/workload.spec.ts) used 384×224 at 3× with 30 samples after ten warm-up frames. Median CPU composition times were 4.6 ms for 4,096 opaque sprites, 21.8 ms for translucent sprites, 27.5 ms for 4,096 particles, 41.9 ms for lit opaque sprites and 49.3 ms for translucent sprites plus particles. Heavy scenes can exceed the 16.7 ms budget at 60 Hz. The probe measures JavaScript work through submission, excluding GPU completion.

Phone and tablet viewports are simulations. Physical iPhone and iPad checks remain [deferred](TESTING.md#deferred-device-checks). Verification was local. The public release remains v2.1.0.

## v2.3.0 development build

**2.3.0-dev.0 · 20 December 2026.** Local Apple Silicon Mac, Node 26.14.0. The published release remains v2.1.0.

- **Standalone wrapping follow-up.** Lint, 123 unit tests and the production build passed. The two targeted Chrome asset tests passed again, including wrapping a loaded proportional font through the public export. Unit tests cover exact fits, fractional limits, oversized words, repeated spaces, blank lines, Unicode code points, missing glyphs, invalid widths and disposed fonts. The extracted TypeScript consumer now calls `wrapText`. The full Chrome and Safari runs below predate this addition.
- **Source and ZIP.** Lint with type checking, 121 unit tests and the production build passed. Local packaging used a temporary Git index to include new files. The strict consumer compiled against the extracted browser module, including sprite anchors, text measurement and tile editing. The v2.1.0 and development ZIPs’ `Spritr` types were assignable in both directions. ZIP integrity and selected source copies were checked.
- **Chrome 159.0.8154.107.** Installed headless Chrome passed 39 checks with both timing probes and one worker. A subsequent two-test asset run repeated the public loader check and passed an additional direct/retained pixel comparison at 1× and exact 4× for an edited tile, an anchored rectangular turn and measured text. The loader test used concurrent requests, an invalid translucent PNG, an alpha-zero sample, font descriptor and atlas URLs, and a CLI-generated palette. Phone and tablet viewports were simulated.
- **Safari 27.2 at DPR 2.** The production check page in a visible iframe passed 640×360, 1002×602, 128×80 and 1320×780 pixel checks, direct/retained equivalence, repeated draws, translucent PNGs and all ten palettes. The new combined asset test ran in Chrome. Physical iPhone and iPad checks remain [deferred](TESTING.md#deferred-device-checks).
- **Regression coverage.** Invalid placement acquired no references on all five retained add paths. Tests covered 16×16 and 24×24 anchored cells, both rounding modes, all four rectangular turns, clipping, proportional advances and line height, glyph errors, and tile shadow changes through the 16/17 blocker threshold. Coordinate mapping used simulated fractional bounds and a suspended viewport. Palette fixtures covered reserved indices, stable ordering, padding, alpha, overflow and multiple failing files.

### Workload measurements

Run `WORKLOAD_BENCH=1 npm run test:chrome -- workload --workers=1` for the [isolated benchmark](../tests/browser/workload.spec.ts). The final Chrome run used 384×224 at 3×, ten warm-up frames and 30 samples per case. Values below are median JavaScript milliseconds per stage. Zeros reflect timer precision. The sprite workload had 4,096 solid 16×16 frames, with 2,821 fully inside, 676 partially clipped and 599 outside. Particle cases used 4,096 moving, fading particles.

| Case | Update | Compose | Upload call | Submit |
| --- | ---: | ---: | ---: | ---: |
| Opaque sprites | 1.1 | 7.3 | 0.2 | 0.1 |
| Translucent sprites | 0.2 | 21.5 | 0.2 | 0 |
| Particles | 0.1 | 27.3 | 0.2 | 0 |
| Opaque sprites with one continuous light | 0.3 | 41.2 | 0.2 | 0 |
| Translucent sprites and particles | 0.3 | 49.1 | 0.2 | 0 |

Composition dominated these synthetic loads. GPU completion and browser presentation fall outside these stage timings. The probe counts sprite bounds during setup. It establishes no per-frame instrumentation overhead for a public API.

### Local GameExamples experiments

- **Dead Line.** A temporary single-device prototype replaced the frame buffer, texture and binding when switching grids. Headless Chrome loaded local PNGs through Playwright routing with four workers. Each mode alternated 640×480 and 800×600 twelve times, discarding the first pair. The six-file lazy case recreated the screen and loaded the pier, HUD, actor kit, body font, items and shadow. The prepared case loaded all 37 PNGs per grid once in 716.7 ms. Both drew the pier and HUD. The middle upper sample through submission was 102.7 ms lazy versus 3.0 ms prepared. Through the next animation callback it was 128.1 versus 33.2 ms. Canvas screenshots matched across approaches at each size. The callback is a proxy for display latency. The prototype passed oversize rejection, 1× centring, CRT selection and 0× recovery. Chrome backing storage after forced GC was 29,709,406 bytes with both sets and 14,084,656 after dropping the 800 set. GPU memory, forced allocation failure and full dialogue or puzzle transitions were outside this probe.
- **Pulse Run.** Pixel comparison of the original 16×16 frames confirmed clockwise turns of frames 16 and 17 reproduce 16–23. A rectangular 13×9 crop round-tripped four turns with each flip combination. A Node probe compared one-pixel strips with pre-cut transparent edges in 16-pixel tiles for a 320×48 view with two gaps. Output matched at 64 fractional camera positions. Two 2,000-frame passes per approach averaged 0.249 and 0.250 ms for strips versus 0.204 and 0.203 ms for wider tiles.
- **Tideline Post.** All 25 actively loaded PNGs passed the supplied 8-bit palette. Seven unused PNGs failed a whole-directory scan. A nearest-colour comparison against the supplied palette left the prepared bay, chart, actors and atlas unchanged. All visible samples in the unused sky and sea would change. This check assessed colour membership and conversion impact. Visual quality and dithering choices remain open.

## v2.1.0 publication

18 December 2026 (Dubai) · The [v2.1.0 tag](https://github.com/ahdxb/Spritr/releases/tag/v2.1.0) resolves to `5a9e62b4d23003bbc0c63d54b549e914bfe4f347`. The [main](https://github.com/ahdxb/Spritr/actions/runs/50176340960) and [tag](https://github.com/ahdxb/Spritr/actions/runs/50176369924) CI runs passed.

- **Clean builds.** A fresh clone and the extracted ZIP each passed clean installs with install scripts disabled, lint with type checking, 113 unit tests and production builds. Both production trees matched. The strict TypeScript consumer, ZIP inventory and local Pages preview passed. All 149 packaged tracked files matched the source. The browser module matched the candidate after accounting for temporary directory and version comments.
- **Mac browsers.** Installed headless Chrome passed all 37 checks from the final ZIP, including display timings, exact 4× magnification and all twelve exercises. Phone and tablet viewports were simulations. Installed Safari 27.2 at DPR 2 passed the four resize and pixel checks, direct and retained equivalence, repeated draws, translucent PNGs and all ten palettes in a visible iframe. Seeking to 0:32 worked. The six styles had distinct checksums and switching back restored Pixel Perfect. Physical iPhone and iPad checks remain [deferred](TESTING.md#deferred-device-checks).
- **Public download.** The [release ZIP](https://github.com/ahdxb/Spritr/releases/download/v2.1.0/spritr-2.1.0.zip) downloaded without authentication matched the local ZIP byte for byte. Its SHA-256 matched GitHub’s digest of `e7164236448945974235902d4b11d4528e04a41ba42fb800f2df7e1e2bb13525`.
- **Pages.** [Deployment](https://github.com/ahdxb/Spritr/actions/runs/50176479404) of `4693287` succeeded. All 60 public files matched the verified archive byte for byte, excluding the deployment marker.
- **Signed-out Chrome.** The live site passed Moonwake start and pause, Sunset Bay navigation, palette checks, Lantern Pass seeking, scene lab star collection, all twelve guide exercise starts, chapter 12 replay and essay index navigation. The release page, tagged README, setup, API, guide index, test record and release notes returned HTTP 200.

## v2.1.0 release candidate

**2.1.0-rc.1 · 18 December 2026**. See the [development checks](#v210-development-build) for the particle comparisons and workshop verification.

| Check | Result |
| --- | --- |
| Clean builds | On an Apple Silicon Mac with Node 26.14.0 and npm 11.21.3, separate copies of tracked source and extracted ZIP passed clean installs with install scripts disabled, type checking, lint, 113 unit tests and production builds. The production trees matched byte for byte. |
| TypeScript | The strict ZIP consumer passed with bundler resolution. A compatibility check against v2.0.0 caught an interface that prevented passing the screen to helpers accepting `Record<string, unknown>`. The new `Screen` type alias preserves this use and the consumer check covers it. The two versions’ `Spritr` types were assignable in both directions. |
| Installed Chrome on Mac | All 37 headless checks passed with one worker and the optional timing probe. These include exact 1× to 4× scaling, both drawing paths and all twelve exercises. Phone and tablet viewports were simulations. |
| Installed Safari 27.2 on Mac, DPR 2 | The ZIP production build in a visible iframe passed resize and recovery at four sizes, direct and retained pixel comparisons, repeat draws, translucent PNGs and all ten palettes. Lantern Pass sought to 0:32. Each display style produced a distinct checksum and Pixel Perfect restored the original checksum. No per-style reference images were used. |

The candidate was tested locally. Physical iPhone and iPad tests remain [deferred](TESTING.md#deferred-device-checks).

## v2.1.0 development build

**2.1.0-dev.0 · 18 December 2026 · Apple Silicon Mac, Node 26.14.0**. No publication or remote CI run.

| Check | Result |
| --- | --- |
| Library | Type check, lint, 113 unit tests, production and Pages builds passed. The current and v2.0.0 `Spritr` types were assignable in both directions under strict checking. |
| Browser | Installed headless Chrome passed all 37 checks with one worker, including the optional display timing probe, exact 1× to 4× magnification and all twelve exercises. Phone and tablet viewports were simulations. No new Safari or physical mobile results. |
| Particles | A temporary comparison against v2.0.0 matched counts, emission state and sprite draw arguments after 45,000 updates across six rates and five lifetimes, including bursts, stops, restarts and large time jumps. With 960 live particles at 8-bit alpha and strict blending, retained array buffers returned from 49,152 bytes to baseline after removal and forced GC. |
| Distribution | The extracted ZIP passed a clean install with install scripts disabled, type checking and production build. A separate strict TypeScript consumer passed with bundler resolution and no ambient project types. The ZIP inventory, first frame and local Pages preview passed in Chrome. |
| Documentation | All twelve workshop checkpoints assembled and type checked separately. Local Markdown links and heading anchors passed. |

## v2 publication

18 December 2026 (Dubai) · The annotated [v2.0.0 tag](https://github.com/ahdxb/Spritr/releases/tag/v2.0.0) resolves to `02461a10d655028eedeb5e1060dfb007cc29a3db`. GitHub reported a published, non-prerelease build. The [ZIP](https://github.com/ahdxb/Spritr/releases/download/v2.0.0/spritr-2.0.0.zip) downloaded without authentication matched the approved file byte for byte. GitHub and the local SHA-256 agreed on `48c82c1da907e89276bca09ac6ee5b831eeff53a4504c7ce91e639f104d5d1bb`.

- **Clean installs.** A fresh clone and the extracted ZIP each passed npm ci, type checking, 113 unit tests and a production build. The production trees matched byte for byte. The final workshop checkpoint assembled and type checked. Checked 221 local Markdown references, including anchors.
- **Pages.** GitHub reported a successful build at [a71a504](https://github.com/ahdxb/Spritr/commit/a71a5049b2b7f0d770da066397b7d1dfbeb9002f). All 58 served files matched the approved build, including the seven essay pages. The deployment marker was excluded.
- **Signed-out Chrome on Mac.** Started and paused [Moonwake](https://ahdxb.github.io/Spritr/), followed its link to [Sunset Bay](https://ahdxb.github.io/Spritr/bay.html) and passed the [pixel and palette checks](https://ahdxb.github.io/Spritr/tests/safari.html). Sought to 46 seconds in [Lantern Pass](https://ahdxb.github.io/Spritr/world.html), clicked Collect star in the scene lab, loaded all twelve [exercises](https://ahdxb.github.io/Spritr/docs/guide/play.html), replayed chapter 12 and opened the essay index. The release, tagged README, setup, API, guide index, test record and release notes all returned HTTP 200.
- **Scope.** Safari results below cover the local candidate. Physical iPhone and iPad checks remain deferred.

## v2 release candidate

18 December 2026 · Apple Silicon Mac, macOS 27.2.1, Node 26.14.0.

**Safari 27.2, DPR 2.** A visible same-origin iframe in installed Safari ran the unchanged [standard page](../tests/safari.html) with its original animation-frame waits. Layout and pixel readback passed at 640×360, 1002×602, 128×80 and 1320×780 (2× → 3× → 0× → 4×), including recovery. A/B, repeat draws, translucent PNGs and all ten palettes passed. The story advanced and accepted a seek to 32 seconds. In the paused scene lab after collecting a star, six presets gave six distinct canvas checksums. Returning to Pixel Perfect restored its checksum. This checks switching and restoration without asserting a reference image for each shader. A local wrapper reported results without SafariDriver.

**Chrome.** Type check, build, 113 unit tests and all 37 installed headless Chrome checks passed with `DISPLAY_BENCH=1 npm run test:chrome -- --workers=1`. Includes Moonwake, Sunset Bay, exact 1× to 4× parallax, story seeking and replay, the scene lab and all twelve chapters. Phone and tablet viewports were simulations. Physical iPhone and iPad testing remains deferred.

**Performance.** Moonwake median and p95 animation intervals were 16.7 ms for both policies, with a 50 ms maximum in unrestricted mode. At 6× the median cost per display submission ranged from 0.083 ms for Pixel Perfect to 0.603 ms for Arcade CRT over seven measured batches of 30, including queue completion and excluding frame composition, uploads and browser compositing.

The [world probe](../tests/world-benchmark.mjs) and its `shadows` run overlapped other checks. Treat timings as samples. At 256×144, sparse terrain with one continuous light took 1.73 ms median and 1.95 ms p95. Eight lights over dense terrain took 27.35 / 40.35 ms. In the four-blocker stress case 16 radius-200 lights took 66.85 / 72.49 ms, well above the entire 16.7 ms budget at 60 Hz. Reduce light coverage or count on busy frames.

With 960 live smoke particles, medians ranged from 0.45 to 1.69 ms. All eight depth and blend combinations retained 49,152 array-buffer bytes while active and cleared, returning to baseline after removal and forced GC. The [blend probe](../tests/benchmark.mjs) reported 3,547,096 retained bytes for the planes case with a 19.03 ms cold batch. These samples exclude GPU memory and peak allocations.

**Packaging.** The local Pages preview passed Moonwake startup, Sunset Bay, the pixel checks, story seeking, scene lab collection and startup of all twelve exercises. Reviewed Chrome screenshots of both original demos, the beacon at 46 seconds, the lab and chapter 10. The extracted browser example started successfully. Run `node scripts/check-release.mjs` after the two [package builds](../README.md#build-and-package) to repeat the automated checks.

## Pre-release review

**Independent review of the fixes, 18 December 2026.** Repeated the type check and all 113 unit tests. Temporary probes passed all 528 particle combinations for each of three time inputs and another 36 fixed-step cases over 265 seconds. Compared 300 generated scenes against the pre-fix source-shading path with varied grid sizes, blocker densities, camera offsets and rounding modes. The combined frame hashes matched. Also checked the bright clear colour, an empty unlit layer, screen-layer shadow metadata and display defaults.

**Phase 11 fixes, 18 December 2026.** Type checking, the production build and 113 unit tests passed. Added checks for preset-specific display controls, unlit layer metadata, source shading over a bright clear colour, and exact shadow equivalence between sparse-cell and grid traversal. A separate probe matched 187,500 light samples against the earlier shadow walker. Particle checks cover all 3,600 frames of 60 Hz emission, immediately preceding birth and expiry boundaries, and 528 combinations of update frequency, emission rate and lifetime. The matrix checks each elapsed time using equal increments, differences between successive timestamps and a single update. A 257-second timestamp test crosses the emission clock rebase.

All 37 installed headless Chrome checks passed on the final run, including the optional display timing probe. One earlier run timed out in the Moonwake display test and the full rerun passed. All 16 sampled Lantern Pass story frames matched the previous production build byte for byte. The scene lab changed the foreground lighting while keeping identical sky pixels at two camera positions. The palette mode and collection burst also rendered. No new Safari or physical mobile checks.

Run `node --expose-gc tests/world-benchmark.mjs shadows` for the comparable shadow measurements. Each CPU frame draws an opaque 256×144 backdrop and uses continuous lights with radius 200 at the same positions before and after the fix. Both map workloads use 1×1 tiles. The empty map lists a solid frame ID and contains no solid cells. The sparse map places four blockers across the viewport. Measurements are median milliseconds over nine draws after three warm-up draws on an Apple Silicon Mac using Node 26.14.0.

| Map | 1 light before / after | 4 lights before / after | 16 lights before / after |
| --- | ---: | ---: | ---: |
| No map | 1.72 / 1.80 | 3.97 / 3.46 | 15.47 / 11.99 |
| Empty | 44.07 / 1.57 | 152.19 / 3.78 | 612.28 / 12.67 |
| Four blockers | 39.17 / 4.15 | 149.89 / 16.24 | 616.89 / 57.36 |

The 16-light sparse workload still exceeds a 60 Hz frame budget on this Mac. The measurements exclude WebGPU and browser compositing.

**18 December 2026.** Temporary strict TypeScript assignments accepted v2's screen, scene, layer, sprite and direct drawing types where the corresponding v1.0.0 types were expected. This checks one direction only. A separate declaration-only build of `src/index.ts` reported TS4023 for `Animation` and `Position` in both versions and additionally `LayerOptions` in v2. The ZIP distributes TypeScript source and browser JavaScript.

The independent Sol review reported a passing type check, production build, 98 unit tests and 37 installed Chrome tests including the optional display timing probe. It compared a sample retained scene against v1 at 2× under both rounding and blending policies, inspected 16 Lantern Pass captures and type checked all 12 assembled checkpoints. SafariDriver could not start remote automation. There were no new Safari rendering or physical mobile checks.

In a temporary checkout Sol found that the [release script](../scripts/release.mjs) built a working browser bundle but omitted untracked engine modules, the showcase and guide from the source ZIP. With the candidate staged in that checkout, ZIP and Pages smoke checks passed and the extracted sources type checked and built with existing dependencies. The [release checker](../scripts/check-release.mjs) still needs an extracted-source build and coverage of the default story and guide. No clean dependency install was tested.

Follow-up probes before the Phase 11 fixes found the following.

- TypeScript accepted an explicit undefined `rgbMonitor.scanlines` and a separately declared `pixelPerfect` preset with `glow` set to 0.5. Both failed [runtime validation](../src/display.ts).
- A screen layer rejected a tilemap with `solidTiles: [0]` unless the caller explicitly passed `lit: false`. Both [layers](../src/scene.ts) reported `lit === false`.
- At rate 10 and lifetime 0.1, one second of [emitter updates](../src/particles.ts) left one live particle in a single step and two in 24 equal steps.

- Start an emitter at rate 60 with a two-second lifetime. After 30, 31 and 32 updates of 1/60 second, the respective counts were 30, 30 and 32. With capacity 4,096 and lifetime 60, 103 of the first 3,600 frames were one emission behind. Whole-second checks miss the delay.
- On a white-first, black-second palette with ambient zero and no lights, a blank 2×1 world changed from black to white when a visible empty unlit world layer was added. This followed the previous choice of lighting pass based on visible layers.
- At 256×144, 16 continuous lights at (16i, 72) for i from 0 through 15, radius 320, strength 0.03 and ambient zero took a median of 12 ms per CPU draw without a map. A full-screen map containing only −1 with frame 0 listed as solid took 81 ms with 16×16 tiles, 139 ms with 8×8 tiles and 829 ms with 1×1 tiles. Three timed draws after one warm-up per case, including a frame copy. This deliberately exercises long shadow rays without early termination. It measures neither Lantern Pass nor GPU or mobile performance.
- JavaScript could see internal lighting and tilemap functions on the draw object and internal update and disposal functions on emitters. A callback from a separate Node VM context also bypassed the synchronous callback check.

## Developer Guide

**Workshop revision, 18 December 2026.** Assembled each of the twelve cumulative checkpoints from the guide using [the assembly script](../scripts/assemble-guide.mjs). Each checkpoint type checked and ran in installed headless Chrome on an Apple Silicon Mac. Compared the assembled short against the original at 18 distinct timestamps from 0 to 60 seconds. The 256×144 Pixel Perfect frames matched byte for byte, including the gap between the boat’s flashes and the gap between the beacon replies. Seeking back to 29 seconds gave the same frame. A simulated clock verified pause, resume, completion and replay. Also built the assembled page as a standalone production bundle, then verified its frame at 38.5 seconds and replay in headless Chrome.

The project build, 98 unit tests and full 36-test Chrome suite passed. The 13 guide checks passed again on the production preview, including the near-ridge artwork and offset changing together, the Arcade CRT glow control, and the chapter picker on a simulated 390×844 touch viewport. Validated 149 local document paths and anchors, recaptured and reviewed the four revised illustrations, and removed the temporary workshop source files. No new Safari or physical device checks.

17 December 2026 · Apple Silicon Mac · Local v2 preview. Type checking, the production build, 98 unit tests and all 36 installed headless Chrome tests passed with one worker. The 13 [guide browser checks](../tests/browser/guide.spec.ts) also passed against the production preview. The checks exercised each chapter's rendered result, a simulated 390×844 touch viewport at DPR 3, and the full minute with a simulated clock. Seeking back restored an identical paused frame and replay finished at 1:00.

Validated the local chapter, navigation and illustration links. Captured and reviewed all 13 guide illustrations from the exercises. Also assembled the standalone chapter 12 page from its two code blocks, type checked it and verified startup, seeking back to the same frame and replay in Chrome. The temporary assembly was removed. No new Safari, physical iPhone or iPad, device performance, packaging or publication checks for the guide.

To use the guide's port for the suite, run `SPRITR_TEST_PORT=5190 npm run test:chrome -- --workers=1` from the project root.

## Phases 8–10

**Lantern Pass short, 17 December 2026.** Type checking, the production build and all four Lantern Pass checks in installed headless Chrome passed. The story test used a simulated clock to check reduced-motion startup, pause, seeking back to an identical frame, completion at one minute and replay. The three scene lab checks still cover 1× and 4× output, display controls and simulated phone sizes. Separately recorded the story canvas in real time at 768×432 (60.03 seconds) and reviewed samples throughout, including the fireflies reaching the beacon and the two sets of flashes. No new Safari, physical mobile or release package checks.

**Lantern Pass parallax, 17 December 2026.** Type checking, the production build and all three Lantern Pass Chrome checks passed, including exact 1× to 4× magnification. Reviewed a 10.5-second 768×432 headless Chrome recording at 60 fps. In the first 3.25 seconds, matching successive frames in two unobstructed strips on the right gave median step intervals of 100 ms for the far ridge and 66.7 ms for the near ridge. The previous single ridge moved about every 167 ms. Individual intervals vary. No Safari or physical mobile checks for this change.

**Virtual screen constraint, 17 December 2026.** Type checking and all three [Lantern Pass browser checks](../tests/browser/world.spec.ts) passed in installed headless Chrome on Mac. With Pixel Perfect and the scene paused, the 1024×576 capture matched an exact 4× enlargement of the 256×144 capture at camera positions 1.4 and 1.5 under both nearest and floor rounding. These are canvas sizes on the Mac. No new Safari or physical mobile checks.

**Layer lighting follow-up, 17 December 2026.** Type check, production build, 98 unit tests and 21 installed headless Chrome checks passed. Tests covered translucent lit pixels over unlit scenery, layer order, shadow casting and an exact top-half pixel comparison in paused Lantern Pass with lighting on and off. Compared two 10.5-second Chrome recordings at 768×432. Around 4.2–4.9 seconds the ground shadow switches sides without sweeping across the sky or mountains. The lantern still overlaps the wall and the smoke becomes very dark in shadow. No new Safari or physical mobile checks. The performance figures below predate this change.

17 December 2026 · Local Apple Silicon Mac. The type check, production build, 96 unit tests and 21 installed headless Chrome checks passed with one browser worker. Lantern Pass covered scrolling, rounding, lighting, display restoration, particles and the fixed score. Reviewed the unlit capture after correcting the sky above the ridges. Phone and tablet viewports in Chrome were simulations. No physical mobile or new Safari results are claimed here.

The emitter review reproduced nine births instead of ten in 60 steps and 99 instead of 100 in 600 steps at 10 particles per second. After the fixes, runs at 1, 5, 10, 12 and 30 particles per second gave the expected ten-second totals at 60 Hz.

The local ZIP and Pages builds passed in a temporary fresh clone with the candidate changes staged and the workspace dependencies linked. Installed Chrome loaded the ZIP's bundled first-frame example and the local Pages preview of Moonwake, Sunset Bay, the browser check page and Lantern Pass. The ZIP contained the new source modules and showcase entry point. SafariDriver required remote automation setup, so the new browser results cover Chrome.

Run `node --expose-gc tests/world-benchmark.mjs` for the [CPU benchmark](../tests/world-benchmark.mjs). A fixed viewport drew 20 tiles on each of the 16×16, 128×128 and 1,024×1,024 grids. With 960 live smoke particles across all four alpha depths and both blend policies, median time ranged from 0.223 to 0.847 ms. The measured array buffer increase stayed at 49,152 bytes during emission and returned to zero after cleanup and forced collection.

### Lighting cost

At 256×144 with sparse blockers, median CPU time was 0.285 ms with lighting off. Continuous lighting took 1.101, 3.037 and 5.799 ms with one, four and eight lights. Palette lighting took 1.513, 3.634 and 6.209 ms respectively. With eight palette lights the median was 2.628 ms without blockers and 5.962 ms with dense blockers. These measurements exclude GPU presentation and do not predict device frame rates.

## Phase 7

**Colour Handheld follow-up, 17 December 2026.** After correcting a WebGPU shader type error, the type check, production build, 71 unit tests and three installed Chrome display checks passed. Compared 3× gameplay captures with Pixel Perfect and inspected 1× with the grid suppressed. No Safari, physical mobile or timing results for this preset. The full run and timing table below predate its addition.

17 December 2026 · Local Apple Silicon Mac. Type check, production build and 71 unit tests passed. Installed headless Chrome passed 20 checks with `DISPLAY_BENCH=1 npm run test:chrome -- --workers=1` (19 regular checks plus the optional timing probe).

- [Display checks](../tests/browser/display.spec.ts) verified four distinct outputs, each slider changing a paused frame, reset, exact Pixel Perfect restoration, resizing to 1× and back, and direct drawing after asset disposal and 0× suspension. Chrome touch simulation covered tuning and comparison at 390×844 DPR 3 and after rotation. Existing gameplay simulations also covered 820×1180 DPR 2.
- Visually inspected 256×144 Chrome captures of all four styles. The rabbit, shoreline ticks and reflection remain distinct at 1×. The monochrome styles remove colour cues. Review the moving stars and mines together before signing off the defaults.
- Actual Mac Safari 27.2 at DPR 2 loaded Moonwake, selected Arcade CRT, showed the three default values and switched the comparison control to Restore Arcade CRT. The fixed canvas page reported pixel, A/B and repeat passes at 2×, 4×, 5× and 7× plus translucent PNGs. The final palette result was not observed. The standard live resize page again showed no first layout result during the check. Full Safari preset pixel comparisons remain unverified. Physical iPhone and iPad testing remains deferred.

[Display timing probe](../tests/browser/display-performance.spec.ts) in installed Chrome, milliseconds per presentation of Moonwake’s stored lagoon background. Each entry is the median of seven batches of 30 calls after one warm-up batch. Includes setting the style, issuing draws and waiting for the GPU queue at the end of each batch. Excludes scene drawing, frame upload and browser compositing. These are throughput measurements on this Mac. They cannot predict mobile frame rates.

| Physical pixels | Pixel Perfect | Arcade CRT | RGB Monitor | Green Phosphor | Retro Handheld |
| --- | ---: | ---: | ---: | ---: | ---: |
| 256×144 | 0.067 | 0.063 | 0.060 | 0.057 | 0.060 |
| 768×432 | 0.060 | 0.143 | 0.057 | 0.083 | 0.057 |
| 1536×864 | 0.057 | 0.213 | 0.077 | 0.240 | 0.057 |

## Educational essays

**Published collection · 17 December 2026 · Pages commit `a370168`.** The Pages build and all seven public HTML responses matched the reviewed files byte for byte. In signed-out headless Chrome on Mac, opened the [contents page](https://ahdxb.github.io/Spritr/essays/), followed all six links and exercised interactive examples in each essay at 1280 CSS pixels and in a 390-pixel touch simulation. No page errors or horizontal overflow. The public commit changed only the seven essay pages. No Safari or physical mobile checks for this publication.

17 December 2026 · [How many colours do you really need?](https://ahdxb.github.io/Spritr/essays/colours/) · Pages commit `2e3a14b`

The Pages build passed. Headless Chrome on Mac passed the local preview at widths of 320, 390, 768 and 1280 CSS pixels and the public page at 390 and 1280. The two narrowest widths used simulated touch. No physical mobile device or Safari checks were run for the essay.

The main illustration rendered 16, 8, 4 and 2 distinct colours and returned to 16. Both comparison images used two colours. Keyboard input reached all 16 switch combinations, with green pixel counts totalling 57,600. The trade changed 27 green pixels to one and back while keeping 16 colours. The optional section opened and the page had no horizontal overflow.

**Direct file review.** Opening the source HTML directly in Chrome reproduced two missing PNGs and hidden controls. The local essay now embeds both images. With networking disabled, the direct file passed the same interaction checks at 1280 and 390 CSS pixels in headless Chrome. The unchanged public page passed again at both widths. The Pages build produced a byte-identical copy of the fixed local file. The in-app browser was unavailable for verification.

**Expanded local essay.** The Pages build matched the source HTML byte for byte. Headless Chrome on Mac passed the interaction checks offline at widths of 320, 390, 768 and 1280 CSS pixels and on the local Pages preview at 390 and 1280. The two narrowest widths used simulated touch. The dithered sky retained two colours at 1×, 4× and 10×. The enlarged 8×8 grid contained ten flag pixels at index 10 and a seven-pixel mast at index 0. Reviewed screenshots of the boat, binary diagram and zoom controls. No physical mobile or Safari checks for this revision.

**Local collection and essays 02–06.** Opened all six links from the contents page offline in headless Chrome on Mac. Tested each new essay at 320, 390, 768 and 1280 CSS pixels, with simulated touch at the two smallest widths. Each optional section opened, with no horizontal overflow or page errors. Reviewed screenshots of the contents, illustrations and controls. No Safari or physical mobile checks for the new essays.

- Rounded 4.5 both ways and followed the quarter-pixel steps and camera example. At +0.2 the early result jumped from 6 to 7 while rounding last kept 7.
- Tested the RGB sliders and glow at 0%, 29% and 60%. Confirmed the score of 737 and the craters switching to turquoise.
- Checked all three star positions and the box cuts. For the three full-size searches the tree checked 13, 25 and 65 colours respectively. All three winners matched the exhaustive scans.
- Checked the 64-tick clock, ten seconds of drift, folded strip and rabbit frames. The two drawings differed at update six and agreed at seven.
- Verified the five-signal tie, the winner at six, cache counts of 1, 8 and 4 distinct searches and the three displayed timing comparisons. The timings come from the recorded v1 benchmark, which was not rerun for the essays.

**Slider layout, essays 02–06.** In offline headless Chrome on Mac, exercised every setting of all 13 sliders at 18 simulated viewport sizes from 320×568 and 568×320 to 1280×900 and 1440×675. Checked the position of each track as the values changed, proximity of the result, available height for the controls and diagrams, and horizontal overflow. Mouse drags at 390×844 and 844×390 kept each result in view with no page scrolling. No physical mobile or Safari checks.

## Release verification

[Phase 6 · v1.0.0](https://github.com/ahdxb/Spritr/releases/tag/v1.0.0) · 17 December 2026 · Apple Silicon Mac

- **Local checks.** Type checking, production builds, 70 unit tests and 16 installed Chrome tests passed with one worker. The extracted browser example loaded the bundled module and submitted its first frame. The local Pages preview passed Moonwake startup, Sunset Bay and the browser check page in Chrome.
- **Packaging.** A fresh clone excluded an untracked file and an ignored file from the ZIP and Pages build. All 11 tracked public files matched. Both [benchmark commands](#performance) ran and returned matching checksums. See the [build instructions](../README.md#build-and-package).
- **Public release.** The repository and release page opened without signing in. The downloaded ZIP matched the local release byte for byte. In signed-out Chrome, [Moonwake](https://ahdxb.github.io/Spritr/) started and paused, [Sunset Bay](https://ahdxb.github.io/Spritr/bay.html) rendered at 3× and the [live checks](https://ahdxb.github.io/Spritr/tests/safari.html) passed four sizes, A/B equivalence, repeat draws, translucent PNGs and all ten palette cases.
- **Limits.** Mac Safari results remain those recorded in [Phase 5](#phase-5), including the live resize limitation. [Physical iPhone and iPad checks](TESTING.md#deferred-device-checks) remain deferred.

## Phase 5

17 December 2026 · v0.9 release candidate · Apple Silicon Mac. Type check, production build, 70 unit tests and 16 installed Chrome tests passed. Run `npm run test:chrome -- --workers=1` for the recorded configuration.

- Chrome headless passed Sunset Bay screenshot comparisons, resize recovery, startup and lifecycle checks. Moonwake caught a star, paused, changed pixels independently with each switch, restored the original frame and resumed. A controlled round with centred drops ended at six stars and zero lives. Replay restored zero stars and three lives. Unit tests cover both outcomes.
- Chrome **simulations** used 390×844 DPR 3 and 820×1180 DPR 2 and their landscape counterparts. Both demos resized live. Moonwake passed strict sky sampling in both orientations and resumed in landscape. The [viewport check](http://127.0.0.1:5173/tests/safari.html?viewport) adds a full viewport canvas and runs A/B after a fresh load in each orientation. [A/B](../tests/equivalence.ts) compares all RGBA bytes at two animation times with fractional camera offsets, both rounding rules and both blend modes, drawing each retained frame twice.
- **After the bounding-box fix**, installed Mac Safari 27.2 at DPR 2 passed the unchanged [fixed canvas checks](http://127.0.0.1:5173/tests/safari.html?fixed). Sunset Bay reference pixels, A/B equivalence and repeat draws passed at every simulated size. Phone portrait and landscape measured 780×1688 (2×) and 1688×780 (4×). Tablet portrait and landscape measured 1640×2360 (5×) and 2360×1640 (7×). Each size used a fresh display on the Mac. Translucent PNGs and all ten palettes passed.
- **Live resize rerun.** The standard page stalled before the first layout report on repeated attempts. A diagnostic in Safari reported a hidden document, zero animation frames and a working ResizeObserver. A temporary copy resolved layout directly from ResizeObserver and replaced each animation-frame wait with a 250 ms timer. The same display passed layout and RGB readback at 640×360 (2×), 1002×602 (3×), 128×80 (0×) and 1320×780 (4×), including recovery. A/B and repeat draws at the final size, translucent PNGs and all ten palettes passed. The unmodified animation-frame sequence remains unconfirmed after the fix.
- **16-bit search rerun.** A temporary Safari probe imported the updated mixer and ran the 13 strict planes batches described below. The checksum was 560049920. All 442 queries sampled at every 31st offset in each batch matched an exhaustive scan. This directly exercised the custom search alongside the 4-bit A/B scene.
- **Before the fix**, Mac Safari passed the standard live resize sequence and restored Sunset Bay from 0× to 8×. Moonwake caught the first star, paused and changed both switch states. Right arrow started another round and missed the centre star. After left input the round eventually ended at five stars. Replay reset the score and all lives. Independent switch pixel effects in Moonwake were confirmed in Chrome only.
- No new iOS or iPadOS simulator runs. [Physical device verification](TESTING.md#deferred-device-checks) remains deferred, including touch, live rotation and device performance.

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
