# Testing Spritr

## v2.3.0 local release build

**20 December 2026 · Apple M5, macOS 27.2.1, Node 26.14.0 and npm 11.21.3.** The final version was prepared and tested locally. Public release and deployment are pending.

- **Clean builds.** Separate source and ZIP extractions passed offline `npm ci` with install scripts disabled, type checking, lint, all 130 unit tests and production builds. Both production trees matched byte for byte. The extracted browser module passed the strict TypeScript consumer check with bundler resolution. The `Spritr` type was assignable in both directions with v2.0.0 source and v2.1.0 browser declarations.
- **Chrome 159.0.8154.107.** All 40 headless checks passed from the extracted ZIP with a single worker and both optional timing probes. Coverage included exact 4× scaling, direct and retained drawing, primitive and remap comparisons, font metrics, wrapping, tile edits, display controls, resize recovery and all twelve guide exercises.
- **Safari 27.2 at DPR 2.** The production check page in a visible iframe passed four sizes including 0× recovery, exact pixels, direct and retained equivalence, repeated draws, translucent PNGs and ten palettes. The later background-tab checks passed the bundled first frame, matching direct and retained output for the new features, twelve Frostline comparisons using the clipped test artwork, and seeking to 0:32. Six preset checksums differed and returning to Pixel Perfect restored the initial checksum.
- **Packaging.** The 159 source and documentation files in the final ZIP matched the local checkout. Packaging used a temporary Git index to include new files. The runtime matches RC.2 after normalising generated path comments. The local Chrome preview covered ZIP inventory, first frame, licences, demos and all twelve exercise starts. The Pages archive contains 61 files. Checksums are stored alongside the local archives.

Phone and tablet viewport tests were simulations. Physical iPhone and iPad checks remain [deferred](#deferred-device-checks). See the [RC.2 checks and performance measurements](TEST-HISTORY.md#v230-rc2) for the feature comparisons, including the Frostline artwork test.

## v2.1.0 publication

18 December 2026 (Dubai) · The [v2.1.0 tag](https://github.com/ahdxb/Spritr/releases/tag/v2.1.0) resolves to `5a9e62b4d23003bbc0c63d54b549e914bfe4f347`. The [main](https://github.com/ahdxb/Spritr/actions/runs/50176340960) and [tag](https://github.com/ahdxb/Spritr/actions/runs/50176369924) CI runs passed.

- **Clean builds.** A fresh clone and the extracted ZIP each passed clean installs with install scripts disabled, lint with type checking, 113 unit tests and production builds. Both production trees matched. The strict TypeScript consumer, ZIP inventory and local Pages preview passed. All 149 packaged tracked files matched the source. The browser module matched the candidate after accounting for temporary directory and version comments.
- **Mac browsers.** Installed headless Chrome passed all 37 checks from the final ZIP, including display timings, exact 4× magnification and all twelve exercises. Phone and tablet viewports were simulations. Installed Safari 27.2 at DPR 2 passed the four resize and pixel checks, direct and retained equivalence, repeated draws, translucent PNGs and all ten palettes in a visible iframe. Seeking to 0:32 worked. The six styles had distinct checksums and switching back restored Pixel Perfect. Physical iPhone and iPad checks remain [deferred](#deferred-device-checks).
- **Public download.** The [release ZIP](https://github.com/ahdxb/Spritr/releases/download/v2.1.0/spritr-2.1.0.zip) downloaded without authentication matched the local ZIP byte for byte. Its SHA-256 matched GitHub’s digest of `e7164236448945974235902d4b11d4528e04a41ba42fb800f2df7e1e2bb13525`.
- **Pages.** [Deployment](https://github.com/ahdxb/Spritr/actions/runs/50176479404) of `4693287` succeeded. All 60 public files matched the verified archive byte for byte, excluding the deployment marker.
- **Signed-out Chrome.** The live site passed Moonwake start and pause, Sunset Bay navigation, palette checks, Lantern Pass seeking, scene lab star collection, all twelve guide exercise starts, chapter 12 replay and essay index navigation. The release page, tagged README, setup, API, guide index, test record and release notes returned HTTP 200.

## v2.1.0 release candidate

**2.1.0-rc.1 · 18 December 2026**. See the [development checks](TEST-HISTORY.md#v210-development-build) for the particle comparisons and workshop verification.

| Check | Result |
| --- | --- |
| Clean builds | On an Apple Silicon Mac with Node 26.14.0 and npm 11.21.3, separate copies of tracked source and extracted ZIP passed clean installs with install scripts disabled, type checking, lint, 113 unit tests and production builds. The production trees matched byte for byte. |
| TypeScript | The strict ZIP consumer passed with bundler resolution. A compatibility check against v2.0.0 caught an interface that prevented passing the screen to helpers accepting `Record<string, unknown>`. The new `Screen` type alias preserves this use and the consumer check covers it. The two versions’ `Spritr` types were assignable in both directions. |
| Installed Chrome on Mac | All 37 headless checks passed with one worker and the optional timing probe. These include exact 1× to 4× scaling, both drawing paths and all twelve exercises. Phone and tablet viewports were simulations. |
| Installed Safari 27.2 on Mac, DPR 2 | The ZIP production build in a visible iframe passed resize and recovery at four sizes, direct and retained pixel comparisons, repeat draws, translucent PNGs and all ten palettes. Lantern Pass sought to 0:32. Each display style produced a distinct checksum and Pixel Perfect restored the original checksum. No per-style reference images were used. |

The candidate was tested locally. Physical iPhone and iPad tests remain [deferred](#deferred-device-checks).

## Earlier release

The following results cover **v2.0.0** on 18 December 2026. See the [test history](TEST-HISTORY.md) for detailed measurements and earlier builds.

### v2 publication

Fresh installations from Git and the extracted ZIP both passed type checking, 113 unit tests and the production build. The downloaded ZIP matched the approved file byte for byte. Signed-out Chrome on Mac exercised the public demos, test page and all twelve guide exercises. See the [publication record](TEST-HISTORY.md#v2-publication).

### v2 release candidate

| Configuration | Verified | Limits |
| --- | --- | --- |
| Installed headless Chrome on Apple Silicon Mac | All 37 checks passed, including the optional timing probe, exact 4× scaling and story seeking. | Phone and tablet viewports were simulations. |
| Installed Safari 27.2 on Mac, DPR 2 | Resize and recovery, pixel readback, direct and retained equivalence, repeated draws, transparency, all ten palettes, seeking and preset restoration passed. | The check page ran in a visible iframe. Shader switching used checksums without per-preset reference images. |
| Physical iPhone and iPad | [Deferred by agreement](#deferred-device-checks). | Touch, live rotation and performance remain unverified on hardware. |
| CPU performance at 256×144 | Median frame cost ranged from 1.73 ms for sparse terrain with one light to 66.85 ms in the 16-light shadow stress test. | Heavy shadows can exceed the 16.7 ms budget at 60 Hz. Other checks ran concurrently. |
| Memory | With 960 smoke particles, the 49,152 bytes of retained array buffers returned to baseline after removal and forced garbage collection. | Measurements exclude peak allocations and GPU memory. |

See the [candidate measurements and packaging checks](TEST-HISTORY.md#v2-release-candidate) and [guide workshop results](TEST-HISTORY.md#developer-guide).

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
