# Spritr · Roadmap to v2

Spritr is a lightweight TypeScript graphics framework for pixel art games in the browser. It is also a learning project in AI-assisted development.

## Current status

**Released** — [v1.0.0](https://github.com/ahdxb/Spritr/releases/tag/v1.0.0) shipped on 17 December 2026 at `164a441`. The repository is public. [Moonwake](https://ahdxb.github.io/Spritr/) and [Sunset Bay](https://ahdxb.github.io/Spritr/bay.html) are live. Phases 0–6 are closed. The retrospective is off the roadmap. The standalone game is a separate project.

**Next** — Plan [Phase 7](#phase-7--retro-display-effects) only. No v2 feature has been implemented. The earlier CRT comparison was a visual study. Start by deciding whether display effects belong inside Spritr or in a reusable companion library. Then agree on the first comparison to build in Moonwake.

**Verification** — See the [v1 release checks](docs/TESTING.md#release-verification). Physical iPhone and iPad testing remains deferred by agreement. The standard Mac Safari live resize sequence after the last rendering fix remains unconfirmed.

## Agreed feature order

| Phase | Scope | State |
| --- | --- | --- |
| [7](#phase-7--retro-display-effects) | Retro display effects | Next, design open |
| [8](#phase-8--tilemaps-scrolling-worlds-and-parallax) | Tilemaps, scrolling worlds and parallax | Planned |
| [9](#phase-9--particle-and-smoke-effects) | Particle and smoke effects | Planned |
| [10](#phase-10--lighting-and-shadows) | Lighting and shadows | Planned |

The four topics and their order are agreed. The phase numbers continue the v1 plan. The detailed proposals below are starting points for discussion. No intermediate release numbers, deadlines, API signatures or changes to v1 compatibility have been agreed.

## Starting point

- **Direct drawing (A)** lets the game issue draw commands each frame. **Retained scenes (B)** manage objects, animations, layers and a camera. Both use the same drawing rules. WebGPU presents the virtual frame on a browser canvas.
- **Pixel rules** include one palette per display, 1/2/4/8/16-bit indexed artwork, shared alpha depth, one final position snap and optional palette matching after each blend. The display centres the largest integer scale that fits and recovers after a resize. See the [frozen v1 API](docs/API.md).
- **Scope** stays focused on rendering. The game owns time, input, rules and state. Physics, collision handling, audio, networking, editors and 3D are outside this roadmap.
- **Browser targets** remain Safari 26+ on Apple Silicon Macs, iOS 26+ and iPadOS 26+, plus current stable Chrome on Apple Silicon Macs. Distinguish targets from [tested configurations](docs/TESTING.md).
- **Licensing** remains [MIT](LICENSE) for code and documentation and [CC BY 4.0](public/ARTWORK.txt) for original artwork. Credit ahdxb.

## Proposed scope and deliverables

### Phase 7 · Retro display effects

Simulate the display after the virtual frame has been drawn. Keep the original pixel-perfect output as the default. A display effect could change the colours people see without changing the game's indexed artwork or blending rules.

**First decision.** Integrate effects into Spritr or build a companion library? Integration gives both drawing paths access to the existing frame and resize handling. A companion could serve other renderers but would need a separate way to accept frames and manage display resources. Start with integration unless reuse outside Spritr is important.

**Deliverables**

- A switch between original output and one adjustable CRT preset combining scanlines and glow. Compare the same paused Moonwake frame in both modes. Leave curvature, persistence and other presets for review after the comparison.
- Document how to select an effect, what happens at 1× and whether the effect covers screen layers, canvas borders and HTML controls.
- Verify that disabling effects restores the original pixels, including after resizing. Compare the cost of enabling the preset at several physical canvas sizes. Check readability at the smallest scale.

### Phase 8 · Tilemaps, scrolling worlds and parallax

Extend the existing camera to draw a world larger than the viewport. Use tile IDs to select cells from a sheet. Move distant layers more slowly than the foreground and keep the interface fixed.

**Key decision.** A finite grid is easy to author and inspect. Loading sections on demand supports larger worlds but adds loading and disposal rules. Start with a finite grid and draw only the visible cells.

**Deliverables**

- A tileset, map data example and scrolling scene with distant scenery, terrain and a fixed score. Document tile dimensions, empty cells, map edges and layer scroll factors.
- Compare a small map against equivalent sprite draws. Pan across tile boundaries at fractional camera positions under both rounding modes. Check for gaps, jitter and movement of fixed text.
- Record the number of tiles drawn as the map grows at a fixed viewport. Keep map editors, terrain generation and collision rules outside the first example.

### Phase 9 · Particle and smoke effects

Support short bursts and continuous emission. Give particles a lifetime, movement and a way to fade. Use smoke to exercise overlapping transparency and palette restrictions.

**Key decision.** Should each particle be a public sprite or should the game control an emitter as a group? Individual sprites offer more control. Group control makes it easier to limit work and reuse storage. Start with group control and a documented particle limit.

**Deliverables**

- A star collection burst and a smoke plume that drifts, spreads and fades. Show how to start, stop and clear each effect, including what happens to existing particles when emission stops.
- Use fixed inputs and repeatable randomness to check pause, resume and expiry. Repeated draws without an update should leave the effect unchanged.
- Compare smoke under both blending modes and all supported alpha depths. Measure frame time and memory during sustained emission and after cleanup.

### Phase 10 · Lighting and shadows

Light the virtual scene before display effects. Begin with ambient light, one moving point light and solid map cells that block light. Keep the interface readable.

**Key decision.** Matching illumination to the palette preserves the indexed look but creates visible brightness steps. Continuous shading gives smoother falloff. Compare both before deciding which modes to expose and when to match colours.

**Deliverables**

- A scrolling night scene with a moving lantern, a wall casting a shadow and smoke near the light. Define which layers receive light, which objects block it and how overlapping lights combine.
- Check shadows at wall corners and map edges, camera alignment, palette membership in strict mode and unchanged output with lighting disabled.
- Measure the effect of increasing light count and shadow coverage. Use the results to decide whether more complex shapes or soft shadows belong in v2.

## Proposed v2 release checks

1. Combine the four features in a small showcase. Check each independently and together. Keep v1 demo frames as regression references when the new features are off.
2. Review the public API against real examples. Identify any breaking changes and document migration before freezing v2.
3. Run type checks, unit tests, Chrome and actual Safari checks. Record frame time, resource use, device coverage and remaining gaps in [TESTING.md](docs/TESTING.md). Revisit the deferred device checks without treating simulations as hardware results.
4. Update the [getting started guide](docs/START.md), [build instructions](README.md#build-and-package) and [API reference](docs/API.md). Verify the downloadable package and Pages preview from a fresh clone. Obtain explicit approval before publishing.

For historical context, the [original v1 plan and architecture](https://github.com/ahdxb/Spritr/blob/v1.0.0/PROJECT.md) are preserved at the release tag.
