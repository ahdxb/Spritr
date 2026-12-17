# Spritr · Roadmap to v2

Spritr is a lightweight TypeScript graphics framework for pixel art games in the browser. It is also a learning project in AI-assisted development.

## Current status

**Released** — [v1.0.0](https://github.com/ahdxb/Spritr/releases/tag/v1.0.0) shipped on 17 December 2026 at `164a441`. The repository is public. [Moonwake](https://ahdxb.github.io/Spritr/) and [Sunset Bay](https://ahdxb.github.io/Spritr/bay.html) are live. Phases 0–6 are closed. The retrospective is off the roadmap. The standalone game is a separate project.

**Developer Guide** — The agreed twelve-chapter [Lantern Pass guide](docs/guide/index.md) is complete locally. Each chapter includes an illustration, runnable exercise and source. The illustrated exercises are independently runnable. The workshop grows one project from a blank screen to a complete short, and its checkpoints assemble from the written code.

**Phase 11 closed · 18 December 2026** — The [Spritr v2 public API](docs/API.md) is frozen. The freeze covers the public exports of [src/index.ts](src/index.ts), their TypeScript signatures, defaults and documented behaviour. Keep fixes and performance improvements compatible with this contract. Defer new API features until after v2. See the [independent review and regression results](docs/TESTING.md#pre-release-review).

**Next** — Verify the frozen implementation on Mac Safari and Chrome. The [proposed release roadmap](#proposed-roadmap-to-release) separates verification, release preparation and publication.

**Verification** — See the [Developer Guide checks](docs/TESTING.md#developer-guide), [local Phases 8–10 checks](docs/TESTING.md#phases-810), [display checks](docs/TESTING.md#phase-7) and [v1 release checks](docs/TESTING.md#release-verification). Physical iPhone and iPad testing remains deferred by agreement. The standard Mac Safari live resize sequence after the last rendering fix remains unconfirmed.

**Separate workstream** — All six [educational essays](docs/PRESENTATIONS.md) and the [illustrated contents page](https://ahdxb.github.io/Spritr/essays/) are public. This completes the agreed collection. No further essays are scheduled.

## Completed v2 phases

| Phase | Scope | State |
| --- | --- | --- |
| [7](#phase-7--retro-display-effects) | Retro display effects | Closed locally |
| [8](#phase-8--tilemaps-scrolling-worlds-and-parallax) | Tilemaps, scrolling worlds and parallax | Closed locally |
| [9](#phase-9--particle-and-smoke-effects) | Particle and smoke effects | Closed locally |
| [10](#phase-10--lighting-and-shadows) | Lighting and shadows | Closed locally |
| 11 | Independent review, corrective work and public API freeze | Closed locally |

The release number and publication date remain open.

## Design principles

**Spritr provides the tools and enforces the constraints. The game designer determines how to use them to achieve the desired visual result.**

Spritr is responsible for correct, predictable rendering, sensible defaults and clear examples. The designer chooses the virtual resolution, artwork, palette, camera speed, parallax ratios, lighting and particle settings. In Lantern Pass, tuning the camera speed and scroll factors made the mountains move more smoothly while preserving the same virtual pixel grid.

**Virtual screen constraint.** The chosen virtual resolution defines the console screen. All game graphics, including parallax, particles, lighting, shadows and the HUD, share its pixel grid. Fractional coordinates accumulate between frames. Final positions snap to whole virtual pixels before presentation. At 4×, a one-pixel step moves four physical pixels. A larger display must never unlock smaller steps. Tune motion through timing, scroll factors and artwork. Physical-pixel scrolling and interpolation between game pixels are out of scope.

Pixel Perfect magnifies the completed frame by a whole number. Optional display effects may simulate the appearance of a screen, but cannot reposition game layers or change their timing.

## Starting point

- **Direct drawing (A)** lets the game issue draw commands each frame. **Retained scenes (B)** manage objects, animations, layers and a camera. Both use the same drawing rules. WebGPU presents the virtual frame on a browser canvas.
- **Pixel rules** include one palette per display, 1/2/4/8/16-bit indexed artwork, shared alpha depth, one final position snap and optional palette matching after each blend. The display centres the largest integer scale that fits and recovers after a resize. See the [frozen v2 API](docs/API.md).
- **Scope** stays focused on rendering. The game owns time, input, rules and state. Physics, collision handling, audio, networking, editors and 3D are outside this roadmap.
- **Browser targets** remain Safari 26+ on Apple Silicon Macs, iOS 26+ and iPadOS 26+, plus current stable Chrome on Apple Silicon Macs. Distinguish targets from [tested configurations](docs/TESTING.md).
- **Licensing** remains [MIT](LICENSE) for code and documentation and [CC BY 4.0](public/ARTWORK.txt) for original artwork. Credit ahdxb.

## Local implementation

### Lantern Pass

The default [Lantern Pass](world.html) is a self-playing 60-second story rendered by Spritr on a 256×144 virtual screen. A young keeper carries a fallen star to a dark beacon. The [stage](demo/story-stage.ts) derives movement, effects and bitmap captions from time. The [player](demo/story-player.ts) lets viewers pause, seek or replay without playing a game. The original interactive demonstration remains available through **Scene lab**.

### Phase 7 · Retro display effects

Agreed and implemented as a [module inside Spritr](src/display.ts). Pixel Perfect remains the default. Arcade CRT, RGB Monitor, Green Phosphor, Retro Handheld and Colour Handheld each offer a small set of [specific controls](docs/API.md#display-effects). No mixing controls across styles. Home Television, Amber Phosphor and Modern LCD were dropped.

Both handheld styles are retained. Retro Handheld uses olive monochrome and Colour Handheld simulates a muted full-colour LCD.

In Moonwake, start a round and pause with a star over the water. Select a style, tune it, then use **Show Pixel Perfect** and restore the style without moving the scene. **Reset** affects just the selected style. Check the moon highlights, the mine against the sky and the ticks above the water. Resume to judge the moving reflections.

### Phase 8 · Tilemaps, scrolling worlds and parallax

The local implementation uses finite, row-major maps and clips tile drawing to the viewport. Each world layer can use independent scroll factors. The Lantern Pass scene lab keeps its sky, stars and score fixed. The far ridge, near ridge and 96×9 terrain map scroll at 10, 15 and 30 virtual pixels per second respectively. At 60 Hz this gives a nominal step every six, four and two frames on the shared pixel grid. [The map example and pixel rules](docs/API.md#tilemaps-and-parallax) cover the tileset, empty cells and edges.

Streaming sections, editors, procedural terrain and collision rules remain outside this scope.

### Phase 9 · Particle and smoke effects

A retained emitter owns a fixed-capacity group and reuses its storage. The Lantern Pass scene lab shows a burst when collecting a star and continuous smoke with controls for emission, cleanup, pause and alpha depth. [The emitter API](docs/API.md#particles) defines the seed, motion, opacity and overflow policy.

### Phase 10 · Lighting and shadows

World layers can opt out of lighting and shadows with `lit: false`. Lantern Pass uses this for its stars, sky and mountains. The foreground receives ambient light and additive point lights before screen-space layers and display effects. Full-scroll map cells can cast hard shadows. The scene lab combines a moving lantern, a wall and smoke. The lighting selector compares continuous falloff, nearest-palette shading and disabled lighting.

The [CPU measurements](docs/TESTING.md#lighting-cost) support keeping the first lighting API to point lights and tile blockers. Defer soft shadows and additional light shapes. [The lighting API](docs/API.md#lighting-and-shadows) records the layer, palette and occlusion rules.

## Proposed roadmap to release

### Phase 12 · Browser and performance verification

- Run the standard live resize and recovery sequence in Mac Safari. Check Pixel Perfect, all five display effects, Lantern Pass and the scene lab. Record any Safari automation limits.
- Repeat type checking, the production build, unit tests and Chrome regressions, including Moonwake, Sunset Bay and the guide.
- Measure representative scenes and document performance limits in [TESTING.md](docs/TESTING.md). The 16-light stress test with four blockers took 57.36 ms per CPU frame, above the 16.7 ms budget at 60 Hz. Keep physical iPhone and iPad checks deferred as agreed.

### Phase 13 · Release candidate

- Confirm the release number. Prepare release notes, v1 compatibility guidance, [getting started instructions](docs/START.md) and release-facing README changes.
- Build the source ZIP and browser bundle from the same complete snapshot. Verify a fresh checkout and an extracted ZIP with clean installs, type checks and production builds.
- Check the browser bundle and local Pages preview, including the default Lantern Pass story, scene lab and guide. Record the candidate, checks and known limitations for release approval.

### Phase 14 · Publication

After explicit approval, push the reviewed changes, tag the approved version, publish the release with its verified ZIP and deploy the demos. Check the public download, documentation links and live examples.

For historical context, the [original v1 plan and architecture](https://github.com/ahdxb/Spritr/blob/v1.0.0/PROJECT.md) are preserved at the release tag.
