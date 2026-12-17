# Spritr · Project plan for v1

Spritr is a lightweight TypeScript graphics framework for pixel art games. It gives developers a configurable virtual display with a fixed resolution and a shared palette. This is a learning project in AI-assisted development that we plan to share on GitHub and LinkedIn.

**Current status** — [Spritr v1.0.0](https://github.com/ahdxb/Spritr/releases/tag/v1.0.0) includes a browser module and a [first frame example](docs/START.md). The [Moonwake showcase](README.md#run-locally) is playable. The [frozen v1 API](docs/API.md) includes direct drawing, retained scenes and shared rendering settings. [Physical iPhone and iPad checks](docs/TESTING.md#deferred-device-checks) remain deferred.

**Phase 6 licensing decision.** Credit ahdxb. Use [MIT](LICENSE) for all project code and documentation and [CC BY 4.0](public/ARTWORK.txt) for original artwork.

**Success for v1** means the same interactive game runs with pixel-perfect rendering at multiple canvas sizes on every target. Safari 26+ on Apple Silicon Macs, iOS 26+ and iPadOS 26+ is primary. Current stable Chrome on Apple Silicon Macs is secondary. The demo checks for WebGPU at startup. Native macOS support can be reconsidered after v1.

## Scope and architecture

- **A · Rendering library.** The game draws each frame directly. A handles backgrounds, sprites, sprite sheets, flips, transparency, bitmap text and scaling. Keep WebGPU behind the public API so another backend can be added later.
- **B · Graphics framework.** The game creates, changes and removes objects. B manages shared resources, animations and playback, layers, drawing order and camera scrolling. It sends visible objects to A.
- **Game responsibilities.** The game owns the frame loop, input and game state. Game logic, physics, collisions, audio, networking, asset editors and 3D are outside Spritr. V1 also excludes arbitrary rotation, fractional scaling, colour tinting and programmable shader effects.

```mermaid
flowchart TD
    Game["Game · TypeScript<br/>Frame loop, input, rules and game state"]

    subgraph Spritr["Spritr · TypeScript"]
        API["Spritr API"]
        B["B · Graphics framework<br/>Objects, animations, layers and camera"]
        A["A · Rendering library<br/>Sprites, backgrounds, bitmap text and scaling"]
        GPU["WebGPU renderer"]
        API -->|Manage scene objects| B
        API -->|Draw each frame directly| A
        B -->|Issues draw commands| A
        A --> GPU
    end

    Game --> API
    GPU --> Canvas["Browser canvas"]
```

## Rendering rules

- **Scale.** Pick the largest integer scale that fits the physical canvas. Centre the image with bars and no smoothing. Report when 1× cannot fit. Preserve the [existing resize and recovery behaviour](docs/API.md#create-a-display).
- **Align.** Keep fractional positions in game state. B subtracts the camera offset for world layers. A snaps final screen coordinates once for both APIs. Changing the rounding rule leaves game positions intact.
- **Index.** Use one mandatory palette for all source artwork. Each of the five indexed modes (1, 2, 4, 8 and 16 bits) offers one [built-in palette](docs/API.md#one-palette-per-display) or a custom palette of the same size. Even 16-bit pixels address palette entries.

### Game-wide settings for v1

Configure the virtual resolution, colour depth, palette, alpha bit depth, pixel rounding and blend quantisation once per game through its Spritr instance. A and B share these settings across all scenes, layers, sprites and text. Individual objects cannot override them. Alpha bit depth determines how many opacity levels are available across the game. Different objects can still appear at different opacities.

| Setting | Default | Strict retro alternative |
| --- | --- | --- |
| Pixel rounding | Nearest Pixel | Round Down |
| Blended colours | Unrestricted blending | Round to the nearest global palette colour |
| Alpha bit depth | 8-bit (256 opacity levels) | 1-bit (2 levels), 2-bit (4 levels) or 4-bit (16 levels) |

Games that omit `alphaBits` use 8-bit alpha regardless of the palette size. Pixel rounding and blend quantisation can be switched independently at runtime for the whole game. Source artwork always uses the chosen palette. Unrestricted blending allows the result of mixing two colours to fall outside that palette. Both modes respect the game's alpha bit depth. Use one shared colour-mixing function for A and B.

## Working API

See [direct drawing](docs/API.md#draw-a-frame) and [retained scenes](docs/API.md#retained-scenes). Both paths multiply source alpha by opacity before rounding to the chosen depth. When enabled, palette matching happens after each blend.

## Roadmap and deliverables

| Phase | Deliverable and checks | Status or estimated effort |
| --- | --- | --- |
| 0 · Design | Architecture, technology choices and API previews | Complete |
| 1 · v0.1 | First pixels, integer scaling and resize recovery | Implemented, physical mobile checks deferred |
| 2 · v0.2 | Rendering library A, five indexed modes, asset loading and disposal, Sunset Bay demo | Complete |
| 3 · v0.3 | Graphics framework B and game-wide rendering settings. See [Phase 3 checks](#phase-3-checks). | Complete |
| 4 · v0.4 | Build a playable showcase with touch controls, animated background and independent toggles for rounding and blend quantisation. Include small feature examples. Use the demo to identify awkward API calls. | Complete |
| 5 · v0.9 | Check the demo and A/B pixel equivalence on every target, including both mobile orientations. Benchmark frame time and resource use, optimise where needed, review consistency and freeze the public API. | Complete, physical mobile checks deferred |
| 6 · v1.0 | Publish a licensed GitHub repository, downloadable release, live demo, getting started guide, build instructions, API reference and LinkedIn retrospective. | v1.0.0 · [Live demo](https://ahdxb.github.io/Spritr/) · LinkedIn post deferred |

### Phase 3 checks

1. Review a short usage example before implementation. Settle how A and B specify opacity, how partial asset alpha is handled and when overlapping colours are quantised. Keep the agreed game-wide defaults.
2. Implement game-wide pixel rounding, configurable alpha depth and both blending options in A. Test all four alpha depths, fully transparent and opaque endpoints, and intermediate values. Verify that quantised output stays in the selected palette.
3. Demonstrate object management, animation controls, layers, camera scrolling and shared resource disposal in B. Verify that releasing one object preserves assets still in use.
4. Compare A and B pixel for pixel with equivalent scenes, animation times, camera offsets and rendering settings. Check that repeated draws without an update produce the same frame.

Keep dependencies minimal. Use npm, Vite, TypeScript, Vitest and Playwright with Chrome, plus actual Safari checks. Maintain the [API reference](docs/API.md) and [test record](docs/TESTING.md) as features land. Capture decisions, screenshots, short clips and lessons about AI-assisted development for the retrospective.

### Phase 4 findings

[Moonwake](demo/moon.ts) uses B for the lake, animated sky, boat and falling objects. The demo owns input, elapsed time, HTML controls and [round rules](demo/round.ts). Pausing time while continuing to draw makes the two switches easy to compare. Shared artwork worked well for spawning and removing stars. The demo must keep the sheet handle for spawning, while it can release the background handles immediately.

**Proposal for later review.** New stars repeat the same animation definition. Consider reusable animation definitions if more games repeat this pattern. This proposal stays outside v1.

### Phase 5 findings

The [API review](docs/API.md) kept the v0.4 entry point and signatures. A and B share opacity, flips, settings and asset kinds. Direct draws supply a frame each time and retained sprites own playback. Keeping this distinction avoids a second animation API. The v1 contract is frozen.

[Measurements and target coverage](docs/TESTING.md#phase-5) include exact 16-bit lookup, first-use costs, gameplay and both simulated orientations. Chrome and Mac Safari passed A/B comparisons. Physical mobile Safari remains unverified. Phase 5 ended before publication.
