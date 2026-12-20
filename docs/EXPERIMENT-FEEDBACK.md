# Spritr feedback from GameExamples

## Frostline and Windward

Both games import the shared Spritr 2.1.0 browser module. Windward’s report also considers the 2.3.0-rc.1 checkout. The reports describe useful extensions and game-side workarounds. Neither identifies a regression in the candidate. RC.2 incorporates the first two proposals. See [drawing primitives](API.md#drawing-primitives) and [palette remapping](API.md#sprite-palette-remapping). The original recommendations follow.

| Priority | Proposal | Evidence and recommendation |
| --- | --- | --- |
| 1 | Draw simple shapes in the same frame | Frostline uses a second canvas for much of the game interface. Start with filled rectangles in world and screen layers. |
| 2 | Remap palette indices per sprite | Frostline duplicates eight frames for a second team. Windward suggests costume variants. Test a three-colour substitution on one shared sheet. |
| 3 | Sample timed poses and transform contact points | Windward stores artwork and movement separately. Prototype a small pose reader and verify contact alignment before extending retained animation. |

### Frostline · One canvas for the battlefield and interface

The camera and sprite sheet worked for twelve units on a 512×200 battlefield viewed through a 320×200 screen. The second canvas draws selection marks, health bars, effects, shroud edges, text and controls. Those pixels bypass Spritr’s palette validation and display effects. The game currently builds its palette from terrain and unit art, so migration also requires reserving the interface colours and preparing the bitmap labels.

**Start with filled rectangles.** The overlay’s drawing helper uses `fillRect` throughout. A 1×1 rectangle covers a pixel. Thin rectangles cover borders, corners and bars. Add outlines and arbitrary lines when an example shows the benefit. The important integration point is [retained layers](API.md#layer-methods). A separate `drawFrame` call clears the scene. Prototype a way to submit changing shapes at a chosen point in layer order, with a matching direct command. Use palette indices, ordinary opacity and lighting rules, virtual clipping and a single snap after camera projection. Keep fractional unit coordinates until that step. Frostline currently rounds them before submission.

**Acceptance check.** Scroll a selected unit while dragging a box across the viewport edge. Keep the bar attached to the unit and the command strip fixed. Check thin edges for gaps or double blending at corners. Compare 1× with 4×, then apply a display preset to the entire frame.

### Shared proposal · Team and costume colours

Frostline’s generator selects three blue or red shades. Its frame selector adds eight for the opposing faction. A per-sprite index map could let both teams use eight source frames instead of sixteen. Windward’s proposed costume swap is a second use case. This fits the existing one-palette rule because every destination is already in the active palette.

**Prototype.** Map each source index once, before lighting and blending. Preserve unmapped colours and alpha. Draw two cars from one frame, change one car’s mapping, and compare both with the authored variants. Check direct and retained output, source immutability and the cost of drawing ordinary sprites with no mapping.

### Windward · Animation data and contact points

**What works today.** The player draws one 96×96 sheet cell per 24 Hz tick at the position supplied by `timeline.json`. A local comparison of decoded pixels and timeline entries reconstructed all 240 ticks exactly from 120 two-tick intervals and 94 distinct cells. That result covers the courier pixels and positions. It makes no claim about compressed file size or playback speed. A generator can already reuse frame IDs. The [existing clip API](API.md#sprite-animation) also accepts repeated indices for holds. The outstanding need is to keep timing, contacts and movement aligned as poses change.

1. **Timed poses and markers.** Try a clip-level tick rate and per-pose frame, duration and optional markers. Keep sampling at a tick free of side effects. Query crossed markers separately during forward advancement. Test three crossed poses in one update, exact boundaries, looping, pauses, repeated draws and silent preview scrubbing. Preserve existing uniform-rate clips.
2. **Named points and rectangles.** A sprite anchor places the whole cell. A pose can additionally describe each palm, boot and body outline. Start with a transformed point helper. Define pixel centres and rectangle edges explicitly. Match the [sprite transform order](API.md#sprite-placement-and-turns), including the final projected origin. Overlay markers on mirrored, quarter-turned, off-centre artwork and check both rounding modes.
3. **Movement data.** Let the game read intended displacement over a tick interval and decide how far to move. Test the same stride from two origins, horizontal reversal, a blocked step and a repeated draw. Keep collision response, action selection and animation transition policy in the game.

### Examples and larger proposals

| Request | First experiment |
| --- | --- |
| Stable ground ordering | Separate a pine from Frostline’s baked terrain. Sort units and the pine by foot or trunk position, then call `bringToFront()` in that order. Use a stable insertion tie-breaker. A built-in sort would still require separate scenery. |
| Editable indexed surfaces | Compare direct indexed terrain creation and patch updates with Frostline’s generated canvas to PNG data URL path. Measure load time and repeated impact edits before introducing mutable asset ownership. |
| Visibility mask | Try a topmost world tilemap with [cell edits](API.md#edit-a-retained-map) for unseen, explored and visible states. Keep the command strip above it. Compare the result with the irregular shroud edge. |
| Multiple viewports | Evaluate a clipped inset with an independent camera only after defining how two views share one frame and one simulation update. Both views must share the screen’s fixed grid. |
| Facing, transitions and foregrounds | Map eight directions and an independently aimed turret to existing clips in a game example. Try a foreground arch layer in Windward before adding clipping. Evaluate starting a clip on a named footfall after marker semantics are established. |
| Animation inspector | Keep authoring tools separate from the renderer. Once the pose format stabilises, try scrubbing, neighbouring silhouettes, contact editing and path previews against a floor. Use Broken Span for foot sliding and High Ledge for hand alignment. |

**Sources and limits.** Reviewed `GameExamples/frostline/SPRITR-FEEDBACK.md`, `main.js`, `battle.js` and `art.js`, plus `GameExamples/windward/SPRITR-FEEDBACK.md`, `player.js`, `build.py`, `runner.png` and `timeline.json`. The Windward comparison ran in memory. The [RC.2 verification](TEST-HISTORY.md#v230-rc2) includes a focused Frostline comparison using its generated artwork. The full games were not replayed.

## Original review · Pulse Run, Tideline Post and Dead Line

These three games used Spritr 2.1.0. The recommendations below predate the [candidate and subsequent decisions](PROPOSED-ROADMAP.md). Timing figures come from the original reports.

## Original recommended order

| Priority | Candidate | Why |
| --- | --- | --- |
| First | [Asset load errors](#asset-load-errors) and [retained position validation](#retained-position-validation) | All three games struggled to identify a rejected PNG. A separate invalid call in Tideline Post exposed a retained-handle leak. Both fixes can preserve existing rendering and public signatures. |
| Next | [Offline palette validator and builder](#offline-palette-tooling) and [canvas coordinate example](#canvas-coordinate-example) | Each game wrote its own palette preparation. The coordinate example can use the current viewport API. |
| Evaluate as focused additions | [Tile edits](#tile-edits), [proportional bitmap text](#proportional-bitmap-text) and [sprite placement](#sprite-placement-and-quarter-turns) | Each addresses concrete game-side code. Tile edits and text have clear first versions. Try an anchor convention before committing to a general transform API. |
| Measure first | [Frame diagnostics](#frame-diagnostics), [virtual resolution switching](#virtual-resolution-switching) and [partial terrain tiles](#partial-terrain-tiles) | The reports establish where users encountered friction. Separate the costs before committing to new rendering APIs or optimisations. |

## Asset pipeline and API errors

### Asset load errors

**Observed.** Pulse Run saw `Colour outside palette at pixel 4` during concurrent loads. Dead Line reproduced the same failure at pixel zero on the source pier painting. Tideline Post also asked for the file and sample details. [Registration](../src/drawing.ts) has the decoded pixel data but throws only the linear index. [The public loaders](../src/index.ts) know the asset URL. The [PNG decoder](../src/load.ts) already preserves the cause of decoding failures.

**Review.** This is the strongest first change. Include the failing PNG's URL, zero-based image coordinates, decoded RGBA and palette depth. For bitmap fonts, identify the resolved atlas URL and the descriptor that requested it. Preserve the underlying cause where errors are wrapped. Exercise parallel loads with one mismatched translucent sample and confirm that fully transparent samples still pass regardless of RGB. Cover images, sheets and font atlases through their public loaders.

### Retained position validation

**Observed.** Tideline Post passed the text inside the options object and omitted the third argument to `layer.addText`. The call failed while reading `x` even though the [documented signature](API.md#layer-methods) is explicit. In [the shared creation path](../src/scene.ts), a handle is retained before placement is read. If `p` is missing, that handle has no retained node to release it and remains in the asset store until screen disposal.

**Review.** Validate required placement before retaining, with an error that shows the expected `addText(font, text, { x, y })` call shape. Apply the position check to all five retained add methods. Cover omitted options and missing or nonfinite coordinates, while accepting finite fractional positions. Verify a failed add acquires no reference and leaves subsequent valid calls usable.

### Offline palette tooling

**Observed.** Pulse Run built a shared palette from existing PNG colours and padded it to 256 entries. Tideline Post jointly quantised its map and panorama to 210 colours, leaving 46 entries for other artwork. Dead Line used the default RGB565 palette with independent alpha and converted painted rooms offline. Its playthrough reported good results with that combination.

**Review.** Start with validation and lossless palette collection from several PNGs. Match runtime decoding and exact colour membership, omit alpha-zero samples, include partially transparent ones, emit a deterministic palette of the required size and report which assets contribute colours beyond capacity. Let designers lock colours at explicit indices, especially index zero, which clears the virtual screen. Add opt-in conversion with a written copy of each converted PNG as a second step. Joint quantisation, dithering and visual quality remain art choices. [The current artwork guide](guide/03-artwork.md) explains the exact-match contract.

## Scene features

### Tile edits

**Observed.** Tideline Post used separate sprites for supplies that change appearance. [Tilemaps](API.md#tilemaps-and-parallax) copy caller data and expose `tilesDrawn`, with no cell mutation. [Shadow grids](../src/lighting.ts) cache solid-cell bounds and may also cache a sparse list, so changing the copied cell array alone can leave shadows stale.

**Review.** A bounded single-cell edit would cover a door, switch or destructible tile. Validate coordinates and accept the existing frame IDs or `-1`. Invalidate shadow metadata when a change affects blocker membership and refresh it before the next draw. Test adding the first blocker, removing the last, changing boundary cells and preserving seams under fractional camera motion. Consider batch editing once a frequent multi-cell use case is measured.

### Proportional bitmap text

**Observed.** Dead Line generated four glyph sheets and width tables per resolution. Its renderer centres and wraps lines, then submits one sprite per non-space character. That demonstrates duplicated layout work. The probe measured no separate text-rendering cost.

**Review.** Optional glyph advances and line height plus measurement would remove much of that code. Use the same layout for drawing and measurement, including spaces and newlines. A width limit could reuse that layout for wrapping once line-break behaviour is specified. Define the difference between advance width and painted glyph bounds so centring works with overhangs. Existing descriptors should retain their fixed-cell behaviour. Check an exact-fit line, narrow and wide glyphs, spaces and explicit newlines. [Current bitmap text contract](API.md#direct-commands)

### Sprite placement and quarter turns

**Observed.** Tideline Post offsets the courier, shadow, cursor and crabs by hand to align artwork with a game-owned coordinate. The courier changed from 16×16 to 24×24 cells. Pulse Run authored eight player orientations and asked whether flips plus quarter turns could reuse two drawings.

**Review.** Try an opt-in pixel anchor for sprites, starting with bottom-centre placement for the courier. Keep top-left as the default and subtract the anchor before final projection snaps. A consistent anchor convention can align separate sheets. Swapping a retained sprite's sheet would be a separate capability. Evaluate quarter turns independently with a rectangular sprite, defined transform order and explicit pivot and bounds. A 90° turn can remap integer source pixels without filtering. Test both rounding modes, flips, edge clipping and 1× versus magnified output. Whether rotated art reads well is the designer's call. [Current sprite placement and flips](API.md#layer-methods)

### Partial terrain tiles

**Observed.** In Pulse Run, a 16-virtual-pixel tile spans 48 game world units. Snapping pit edges to full tiles moved the visual boundary by up to 24 world units. The game uses 1×48-pixel strips to align the visual edge within one virtual pixel. Spritr's tilemap still snaps the projected map origin once and uses a shared grid for adjacent cells.

**Review.** The strip solution fits the rendering contract. Profile it first at the same coverage as wider tiles. If the extra submissions matter, compare cropped edge tiles with a broader layer-clip API. Cropped edges are the more focused fit for multiple independent gaps. Keep source crops and final edges on the virtual pixel grid. The game owns the collision boundary. [Current tilemap projection](API.md#tilemaps-and-parallax)

## Performance and presentation

### Frame diagnostics

Tideline Post used a 384×224 virtual screen with 3× Pixel Perfect presentation, a stationary camera near Dispatch and 66 visible baseline terrain tiles from a 158×14 map. The measurements are two short spot checks per configuration in headless Chrome 159 on macOS with an Apple Metal 3 WebGPU adapter. Each reported window is the last half-second HUD sample after 2.6 seconds. The JavaScript timer covers renderer work including updates and CPU submission. GPU execution time was outside the sample.

| Workload | Observed FPS | Mean draw time per sampled window |
| --- | ---: | ---: |
| Baseline | 60 | 2.8–4.5 ms |
| Baseline plus 256 translucent sprites | 60 | 5.2–5.3 ms |
| Baseline plus 1,024 translucent sprites | 58–60 | 4.5–13.5 ms |
| Baseline plus 4,096 translucent sprites and 4,096 live particles | 44–46 | 21.7–22.2 ms |
| Baseline with continuous lighting and terrain shadows | 60 | 4.2 ms |

**Review.** The combined stress case exceeded 16.7 ms in both checks. The 1,024-sprite readings varied enough that these runs cannot establish a scaling curve. Extend the [existing performance probes](TESTING.md#performance-and-memory) or the game's diagnostics with isolated sprite, particle and lighting workloads at fixed coverage. Start with opt-in counts for submitted items and fully versus partially clipped bounds, alongside existing tile and live-emitter counts. Use separate CPU timings for scene update, composition, upload call and presentation submission. Compare opaque and translucent workloads before choosing which path to optimise. Keep GPU completion and visible frame intervals as separate measurements. [Current resource guide](guide/11-performance.md#find-the-expensive-part-of-a-shot)

**Safari pacing.** Tideline Post measured 29.8 versus 60.0 callbacks per second on a blank foreground page in Safari 27.2 with macOS Low Power Mode on versus off. In the same scripted playthrough at 3×, the game drew 442 versus 884 frames, with camera steps of 5–6 versus 2–3 virtual pixels and a 2 ms median JavaScript draw in both runs. The runs reached the same finish position. A requested 60 fps stream encoded about 58 fps in one capture. A separate capture of each canvas update preserved all 1,213 frames over 20.2 seconds. This supports checking blank-page callback cadence and recording timestamps when investigating scroll pacing. There is no rendering correction indicated by these measurements. Game positions still snap only to the shared virtual grid.

### Virtual resolution switching

Dead Line disposes and recreates its screen to switch between 640×480 and 800×600. Each mode loads 37 PNGs plus glyph metrics. The virtual dimensions are fixed per screen, and asset handles are screen-owned. The game uses the same RGB565 palette and alpha depth in both modes. [Creation and ownership contract](API.md#create-a-display)

| New grid | Empty screen median | Game assets ready median | Through first draw median | Through first draw range |
| --- | ---: | ---: | ---: | ---: |
| 640×480 | 9.4 ms | 203.8 ms | 207.8 ms | 204.3–214.4 ms |
| 800×600 | 9.5 ms | 305.1 ms | 313.0 ms | 301.0–313.9 ms |

The probe ran on Apple Silicon macOS in headless Chrome 159.0.8154.107 at a 1,200×720 CSS viewport and simulated DPR 1.25, using a local HTTP server. Each median uses five switches after a warm-up per mode. Empty screen creation was a separate control. The game measurements are cumulative through asset readiness and JavaScript draw submission. The probe did not isolate fetch, decode and registration or measure time to visible presentation.

**Review.** This is the largest measured user-facing delay and the most involved API proposal. Measure lazy loading of the opening room and shared UI first, then compare with a prototype that preloads both art sets on one screen. [The compositor](../src/drawing.ts) owns the asset registry and a fixed-size virtual buffer. [The presenter](../src/renderer.ts) owns a size-dependent texture and binding. A same-screen resize would need to replace size-dependent resources and recalculate the viewport while retaining compatible assets and the device. Preserve the working frame and viewport if allocation fails. The game would still select art and lay it out on the new grid. Compare cold and warm switches, check that repeated preloaded switches issue no image loads, and measure memory before and after releasing the inactive art. Retest whole-number scaling, letterboxing, display presets, 0× recovery and the first complete frame after a switch.

### Canvas coordinate example

**Observed.** Dead Line uses CSS scaling and percentage-aligned overlays. Both Dead Line and Tideline Post would benefit from a reference showing where a client point lands in Spritr's virtual grid. The existing [`screen.viewport`](API.md#virtual-pixels-and-resizing) exposes backing dimensions, scale and offsets.

**Review.** Document a standalone mapping. For an axis-aligned, translated or scaled canvas, subtract the displayed content box origin from client coordinates and multiply each axis by backing size divided by displayed content size. Subtract the viewport offsets and divide by its integer scale. Reject zero scale, empty content boxes and points outside the image before flooring to a virtual pixel index. For a borderless canvas the content box is its bounding rectangle. Test letterbox edges, fractional device density, CSS scaling and physical resizing. A game can use the result for hit testing with any input library.

## Sources and verification limits

- Pulse Run · `GameExamples/LIBRARY-NOTES.md`, Spritr section. The strip and palette workarounds are in `renderer.js` and `scripts/worlds.cjs`. The notes report no vendor patches.
- Tideline Post · `GameExamples/tideline-post/FEEDBACK.md`, workload, Safari pacing and Spritr sections. The report records five passing Node tests and one scripted Chrome playtest with keyboard input. F3 shows the meter, T cycles load and L toggles lighting.
- Dead Line · `GameExamples/dead-line/FEEDBACK.md`, Spritr section and coordinate example. Its Chrome playthrough covered both endings, retries, replay and resolution changes during dialogue and puzzles. `dead-line/probe.cjs` contains the load and switch probe. From GameExamples, use `npm start`, then `node dead-line/probe.cjs` or `node dead-line/verify.cjs` with Chrome and Playwright installed.

The [Spritr test record](TESTING.md) tracks library verification. These game reports provide no physical iPhone or iPad coverage.
