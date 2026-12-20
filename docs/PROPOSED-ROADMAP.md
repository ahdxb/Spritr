# Spritr roadmap · GameExamples

**Local completion · 20 December 2026.** The three stages below were implemented together in 2.3.0. The release also includes [drawing primitives](API.md#drawing-primitives) and [per-sprite palette remapping](API.md#sprite-palette-remapping). The numbers in the table describe the original sequence. See the [API and examples](API.md), [test results](TESTING.md#v230-local-release-build) and [original feedback](EXPERIMENT-FEEDBACK.md).

- Sprite anchors and clockwise quarter turns are in both drawing paths. Two Pulse Run frames reproduced all eight orientations.
- Frame diagnostics are available as an optional browser probe. The rendering API retains the existing tile and particle counters.
- **Decision · Fixed virtual resolution.** Occasional mode changes such as Dead Line’s can use screen recreation. The transition can take time, so the extra memory and resource management for fast switching are unnecessary.
- Pre-cropped terrain edges saved about 0.05 ms per test frame. The [tile example](API.md#edit-a-retained-map) explains the asset approach.
- **Decision · Palette tooling.** Spritr validates PNGs and collects exact colours. External artwork tools handle colour conversion and dithering.
- **Decision · Standalone wrapping.** [wrapText](API.md#word-wrapping) returns a string with explicit line breaks. It preserves existing breaks and keeps oversized words intact.

## Original plan

| Proposed release | Goal | Deliverables |
| --- | --- | --- |
| **2.1.1** | Make failures actionable | Identify invalid PNG samples, validate retained placement before ownership is acquired and document canvas coordinate mapping. |
| **2.2** | Make shared palettes easier to prepare | Provide an offline PNG validator and deterministic palette builder. |
| **2.3** | Reduce game-side scene code | Add bounded tile edits and proportional bitmap text with measurement. |
| **Later, depending on results** | Improve placement, workload visibility and resolution transitions | Evaluate sprite anchors and quarter turns, frame diagnostics, virtual grid switching and partial terrain tiles. |

## 2.1.1 · Diagnostics and integration

- **Asset errors.** Report the failing PNG URL, zero-based image coordinates, decoded RGBA and active palette depth. For bitmap fonts, identify the atlas and its descriptor. Preserve the underlying cause when wrapping errors. Verify two concurrent loads with one mismatched translucent sample, an alpha-zero sample and failure reporting through each public loader. [Field observations](EXPERIMENT-FEEDBACK.md#asset-load-errors)
- **Retained placement.** Validate missing options and coordinates before acquiring an asset reference. Check all retained add methods and make the expected signature clear for `addText`. Verify that a failed add leaves no reference and that finite fractional coordinates still work. [Field observation](EXPERIMENT-FEEDBACK.md#retained-position-validation)
- **Coordinate example.** Show how to map a client point to the virtual canvas using `screen.viewport`. Demonstrate fractional display density, CSS scaling, letterbox rejection and a hidden or too-small viewport. Keep hit testing in the game. [Field observations](EXPERIMENT-FEEDBACK.md#canvas-coordinate-example)

## 2.2 · Offline palette tooling

- **Validate and collect.** Provide a command-line tool that checks PNG batches against a supplied palette or collects their exact visible colours into a shared palette. Support reserved indices, including index zero, deterministic ordering and padding, and asset-level overflow reports. Include partially transparent samples and skip alpha-zero samples. Keep the tool outside the browser runtime and retain exact matching at runtime.
- **Acceptance.** Repeated runs with identical inputs produce the same palette. A generated palette loads its source PNGs unchanged in Spritr. Validate fixtures with translucent edges and reserved colours. Provide a small multi-PNG example from preparation through loading.
- **Follow-up candidate.** Evaluate opt-in conversion against Tideline Post's landscape and fixed sprite colours. Agree on how the tool handles reserved entries and dithering before adding colour conversion. [Field observations](EXPERIMENT-FEEDBACK.md#offline-palette-tooling)

## 2.3 · Mutable terrain and better bitmap text

- **Bounded tile edits first.** Let a retained map change a cell to an existing frame ID or `-1`. An edit takes effect for both drawing and shadow casting on the next draw. Show a door that changes frame and shadow together. Test invalid edits, first and last blockers, and alignment while the camera scrolls fractionally. Leave batch editing for a demonstrated need. [Field observation](EXPERIMENT-FEEDBACK.md#tile-edits)
- **Proportional bitmap text second.** Add optional glyph advances and line height to the existing descriptor and expose measurement that uses the same layout as drawing. Use a dialogue example to show centring and width checks. Preserve fixed-cell behaviour for existing fonts and verify direct and retained output for spaces, explicit newlines and exact-fit lines. Agree on line breaking before adding an automatic wrapping option. [Field observation](EXPERIMENT-FEEDBACK.md#proportional-bitmap-text)

## Prototypes and release decisions

| Candidate | First investigation | When to put it on a release plan |
| --- | --- | --- |
| **Sprite anchors and quarter turns** | Try bottom-centre placement for Tideline Post's courier across both sheet sizes. Independently check a rectangular Pulse Run sprite with 90° turns and flips. | Add anchors if one definition removes repeated offsets and produces matching direct and retained output. Consider quarter turns separately if they replace authored frames that the designer wants to reuse and give exact bounds and pivot behaviour. [Review](EXPERIMENT-FEEDBACK.md#sprite-placement-and-quarter-turns) |
| **Frame diagnostics** | Separate sprite, particle and lighting probes. Compare opaque and translucent loads, track clipped and visible bounds, and time update, CPU composition, upload and submission separately. | Promote opt-in counters or timings to public API if they identify actionable bottlenecks across representative workloads with tolerable collection cost. Keep cadence and GPU execution separate from JavaScript timing. [Review](EXPERIMENT-FEEDBACK.md#frame-diagnostics) |
| **Virtual resolution switching** | Compare lazy room loading with a prototype that retains both Dead Line art sets on one screen. Capture switch latency, memory and the first visible frame. | Consider an API if preserving prepared assets materially improves repeated switches within an acceptable memory budget. Failed switches must preserve the current screen. Verify integer presentation, display presets and resize recovery. [Review](EXPERIMENT-FEEDBACK.md#virtual-resolution-switching) |
| **Partial terrain tiles** | Compare Pulse Run's narrow strips with cropped edge tiles for the same visible terrain. | Add a targeted crop if the strips show a repeatable cost or the workaround obstructs tile authoring in another scene. Verify pixel-aligned pit edges and seams. [Review](EXPERIMENT-FEEDBACK.md#partial-terrain-tiles) |

## Release checks

- Preserve v2.0 API compatibility, v2.1 declarations and existing defaults. Check a TypeScript consumer using the extracted release files for additions to the public API.
- Keep fractional motion until projection. Snap once to the shared virtual grid, compose every game layer there and apply display effects after composition. Check direct and retained output and exact integer magnification for any rendering change. [Design principles](../PROJECT.md#design-principles)
- Run the existing verification for the affected paths and record targeted regressions where the roadmap calls for them. Record actual browser and device coverage. The previously deferred physical iPhone and iPad checks remain separate. [Test record](TESTING.md)
- Update the API and examples when behaviour lands. Keep the README focused on the current release and record agreed work in the project overview.
