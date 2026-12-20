# Testing Spritr

## v2.3.0 publication

20 December 2026 (UTC) · GitHub lists [v2.3.0](https://github.com/ahdxb/Spritr/releases/tag/v2.3.0) as the latest stable release. The tag resolves to `58360a9c2250a25d7dd632a6bd93ec70d7fc923a`. Both [main](https://github.com/ahdxb/Spritr/actions/runs/50676147905) and [tag](https://github.com/ahdxb/Spritr/actions/runs/50676147886) passed CI.

- **Download.** The anonymous [ZIP download](https://github.com/ahdxb/Spritr/releases/download/v2.3.0/spritr-2.3.0.zip) matched the local archive byte for byte. Its SHA-256 matched GitHub’s digest of `a0f1791afdacb0347befd4dc2d64ad8e10bb67b96ff91ed7df8f6a71e4178b4b`.
- **Pages.** The [deployment](https://github.com/ahdxb/Spritr/actions/runs/50676462459) of `24ceb48` succeeded. All 60 public files matched the archive byte for byte. The comparison excluded the `.nojekyll` marker.
- **Signed-out Chrome.** The [live site](https://ahdxb.github.io/Spritr/) passed Moonwake play and pause, Sunset Bay navigation, all ten palettes, Lantern Pass seeking, star collection, all twelve exercise starts, chapter 12 replay and essay index navigation. The release and six tagged documents returned HTTP 200. Chrome rendered the README, setup, API, guide index, test record and release notes.

## v2.3.0 local release build

**20 December 2026 · Apple M5, macOS 27.2.1, Node 26.14.0 and npm 11.21.3.** The final version was prepared and tested locally.

- **Clean builds.** Separate source and ZIP extractions passed offline `npm ci` with install scripts disabled, type checking, lint, all 130 unit tests and production builds. Both production trees matched byte for byte. The extracted browser module passed the strict TypeScript consumer check with bundler resolution. The `Spritr` type was assignable in both directions with v2.0.0 source and v2.1.0 browser declarations.
- **Chrome 159.0.8154.107.** All 40 headless checks passed from the extracted ZIP with a single worker and both optional timing probes. Coverage included exact 4× scaling, direct and retained drawing, primitive and remap comparisons, font metrics, wrapping, tile edits, display controls, resize recovery and all twelve guide exercises.
- **Safari 27.2 at DPR 2.** The production check page in a visible iframe passed four sizes including 0× recovery, exact pixels, direct and retained equivalence, repeated draws, translucent PNGs and ten palettes. The later background-tab checks passed the bundled first frame, matching direct and retained output for the new features, twelve Frostline comparisons using the clipped test artwork, and seeking to 0:32. Six preset checksums differed and returning to Pixel Perfect restored the initial checksum.
- **Packaging.** The 159 source and documentation files in the final ZIP matched the local checkout. Packaging used a temporary Git index to include new files. The runtime matches RC.2 after normalising generated path comments. The local Chrome preview covered ZIP inventory, first frame, licences, demos and all twelve exercise starts. The Pages archive contains 61 files. Checksums are stored alongside the local archives.

Phone and tablet viewport tests were simulations. Physical iPhone and iPad checks remain [deferred](#deferred-device-checks). See the [RC.2 checks and performance measurements](TEST-HISTORY.md#v230-rc2) for the feature comparisons, including the Frostline artwork test.

See the [v2.1.0 publication checks](TEST-HISTORY.md#v210-publication) and [v2.0.0 results](TEST-HISTORY.md#v2-publication) for earlier releases.

## Run local checks

Follow [local setup](../README.md#run-locally) and run these from the project root.

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

The lint command runs the type checker with extra checks for unused locals, unused parameters and switch fallthrough. The GitHub Actions workflow runs lint, unit tests, the production build and local ZIP packaging on Linux with Node 26. Browser checks run separately.

To format selected files with Prettier, pass their paths to `npm run format`, for example `npm run format -- src/scene.ts`. This rewrites the named files.

For the ZIP and Pages preview, use the [package commands](../README.md#build-and-package) in a Git checkout. The `npm run release` command includes a strict TypeScript consumer check against the extracted browser module and declarations.

## Browser checks

Run `npm run test:chrome -- --workers=1` with Google Chrome installed. Playwright starts Vite if needed. Set `SPRITR_TEST_PORT=5190` to use the guide’s port. For the full run including display and workload timing probes, use `DISPLAY_BENCH=1 WORKLOAD_BENCH=1 npm run test:chrome -- --workers=1`.

With the development server running on port 5173, open [the check page](http://127.0.0.1:5173/tests/safari.html) in Safari. Look for four size passes followed by PASS A/B and repeat draws (direct drawing versus retained scenes), PASS translucent PNGs and PASS all 10 palettes. Layout lines alone confirm sizing.

To check display controls manually, pause [Moonwake](http://127.0.0.1:5173/) with a star over the water. Select a style and tune it. Compare the moon highlights, mine and ticks with **Show Pixel Perfect**, then restore the style without advancing play. Check that **Reset** affects only the selected style. Resume to judge the moving reflections.

## Performance and memory

Run each probe separately on an idle machine. Record the hardware, software versions and workload alongside the results.

```sh
node --expose-gc tests/benchmark.mjs
node --expose-gc tests/world-benchmark.mjs
node --expose-gc tests/world-benchmark.mjs shadows
```

The [blend probe](../tests/benchmark.mjs) measures palette matching. The [world probe](../tests/world-benchmark.mjs) exercises tilemaps, particles and lighting. Its `shadows` mode isolates shadow workloads. These CPU measurements exclude browser presentation.

## Deferred device checks

Repeat on **both** an iPhone running iOS 26+ and an iPad running iPadOS 26+. Serve the contents of `dist/` at the root of a trusted HTTPS site. Plain HTTP over a LAN can prevent WebGPU startup.

1. In Safari at default zoom, open `/tests/safari.html` in portrait. Record model, OS, Safari version, DPR and all four sizes and the palette result. Repeat in landscape.
2. Open `/bay.html` in portrait. Record physical width, height and scale. Verify the [viewport calculation](API.md#create-a-display), sharp stars, an unbroken thin frame and centred bars differing by at most one physical pixel.
3. Tap **Small canvas**. Check for 0× and the enlarge message. Tap **Restore canvas** and confirm the scene returns without a reload.
4. Rotate to landscape with the demo still open. Repeat steps 2 and 3, then rotate back. Check for stale dimensions, clipping or blur. Save screenshots of both orientations and record any failures for the device test record.
5. Open `/` for Moonwake. Hold and release both directions, pause and compare the ticks and moon halo independently. Rotate during play, check controls remain reachable and test Replay after a round.
