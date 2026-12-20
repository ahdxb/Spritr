# Spritr · Project overview

Spritr is a lightweight TypeScript library for drawing pixel art games in the browser with WebGPU. It is also a learning project in AI-assisted development.

## Current status

[Spritr v2.1.0](https://github.com/ahdxb/Spritr/releases/tag/v2.1.0) shipped on 18 December 2026 at `5a9e62b`. See the [release notes](docs/RELEASE.md), [API reference](docs/API.md) and [verification results](docs/TESTING.md). The v2 roadmap, twelve-chapter [Developer Guide](docs/guide/index.md) and six [educational essays](docs/PRESENTATIONS.md) are complete. Physical iPhone and iPad checks remain [deferred](docs/TESTING.md#deferred-device-checks).

The [v2.0.0 API](https://github.com/ahdxb/Spritr/blob/v2.0.0/docs/API.md) remains the compatibility baseline. Preserve public exports, TypeScript signatures, defaults and documented behaviour.

## v2.1.0 maintenance update

- The guide, API reference and test records now separate current usage from historical results.
- The only public addition is the TypeScript `Screen` type. The release ZIP includes browser declarations and editor documentation. Packaging checks a separate TypeScript game against the extracted files.
- Internal changes separate particle timing from storage, clarify retained object ownership and share drawing and demo helpers. The project now includes Prettier, extra TypeScript checks and a small CI workflow.

## Local release build · 2.3.0

20 December 2026 · The three stages of the [GameExamples roadmap](docs/PROPOSED-ROADMAP.md) are combined in one local build. The release adds drawing primitives and per-sprite palette remapping following the [Frostline and Windward review](docs/EXPERIMENT-FEEDBACK.md#frostline-and-windward). The [feedback review](docs/EXPERIMENT-FEEDBACK.md) records the original reports. The [API](docs/API.md) covers asset diagnostics, placement validation, offline palette tooling, sprite anchors and quarter turns, bounded tile edits with shadow updates, proportional bitmap text, measurement and standalone word wrapping. The canvas coordinate example lives in the demo. See [local verification](docs/TESTING.md#v230-local-release-build) for browser coverage and the [development history](docs/TEST-HISTORY.md#v230-development-build) for prototype results.

**Next** — The final 2.3.0 ZIP and Pages archive are prepared locally. Publication and deployment require separate approval. Earlier roadmaps are preserved at [v1.0.0](https://github.com/ahdxb/Spritr/blob/v1.0.0/PROJECT.md) and [v2.0.0](https://github.com/ahdxb/Spritr/blob/v2.0.0/PROJECT.md).

### Follow-up proposals

Timed poses and contact points remain proposals. Keep frame timings in the optional benchmark for now. Pre-cropped terrain art covers the measured strip case.

## Design principles

**Spritr provides the tools and enforces the constraints. The game designer determines how to use them to achieve the desired visual result.**

Spritr is responsible for correct, predictable rendering, sensible defaults and clear examples. The designer chooses the virtual resolution, artwork, palette, camera speed, parallax ratios, lighting and particle settings. In Lantern Pass, tuning the camera speed and scroll factors made the mountains move more smoothly while preserving the same virtual pixel grid.

**Artwork preparation.** Spritr validates PNGs and collects exact colours into a shared palette. Designers use external artwork tools for colour conversion and dithering.

**Text layout.** Games can call `wrapText` to insert line breaks using the font’s advances. The game controls alignment, pagination and when to reflow text.

**Screen lifetime.** Each screen keeps its virtual resolution for its lifetime. Games that occasionally offer another resolution can recreate the screen and reload the appropriate artwork. A short pause is acceptable for this exceptional transition.

**Virtual screen constraint.** The chosen virtual resolution defines the console screen. All game graphics, including parallax, particles, lighting, shadows and the HUD, share its pixel grid. Fractional coordinates accumulate between frames. Final positions snap to whole virtual pixels before presentation. At 4×, a one-pixel step moves four physical pixels. A larger display must never unlock smaller steps. Tune motion through timing, scroll factors and artwork. Physical-pixel scrolling and interpolation between game pixels are out of scope.

Pixel Perfect magnifies the completed frame by a whole number. Optional display effects may simulate the appearance of a screen, but cannot reposition game layers or change their timing.

## Scope

Spritr handles rendering. The game owns time, input, rules and state. Physics, collision handling, audio, networking, editors and 3D are outside the scope of the library.

Target browsers are Safari 26+ on Apple Silicon Macs, iOS 26+ and iPadOS 26+, plus current stable Chrome on Apple Silicon Macs. See [tested configurations](docs/TESTING.md) for actual coverage.
