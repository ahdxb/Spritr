# Spritr — Project plan for v1.0

**Phase 2 (v0.2) is implemented.** Type checking, build, Vitest, Chrome pixel checks and Mac Safari checks passed. Physical iPhone and iPad testing remains deferred. See the [demo and test record](README.md#verify).

Spritr is a lightweight 2D graphics framework for pixel art games. A game draws in a fixed virtual resolution, and Spritr presents it at a whole-number scale with crisp pixels and the original aspect ratio.

**Success means the same interactive TypeScript game runs in Safari and Chrome on an Apple Silicon Mac and in Safari on iPhone and iPad, with pixel-perfect rendering verified at multiple canvas sizes on each target.** Native macOS support can be revisited after v1.

This is a small learning project for practising AI-assisted software development and sharing the results on GitHub and LinkedIn.

## Scope

### A — Rendering library

The game tells Spritr what to draw each frame.

- Set a fixed, configurable virtual resolution. Preserve its aspect ratio and scale by a whole number without smoothing.
- Choose an indexed display mode and one global palette for the whole virtual screen.
- Draw backgrounds, sprites and bitmap text. Support sprite sheets, flipping and transparency.
- Expose a TypeScript drawing API and keep the WebGPU code behind it so another backend can be considered later.

### B — Graphics framework

The game creates graphical objects and tells Spritr what changes. Spritr remembers the objects and draws the visible ones each frame using A.

- Create, update and remove graphical objects.
- Advance sprite animations using the elapsed time supplied by the game and provide playback controls.
- Manage layers, drawing order, camera position and scrolling.
- Manage image and bitmap font resources.

Keep the API simple and minimise dependencies. Game logic, physics, collision detection, input handling, audio, networking, asset editors and 3D rendering are outside the framework. The v1 drawing API covers traditional pixel art operations. Arbitrary rotation, fractional scaling, colour tinting and programmable shader effects are outside v1.

## Agreed design

- **Compatibility targets** — Safari 26 or newer is the primary v1 target on Apple Silicon Macs, iPhones running iOS 26 or newer and iPads running iPadOS 26 or newer. Current stable Chrome on Apple Silicon Macs is secondary. [Safari 26 introduced WebGPU on all three platforms](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/#webgpu). Other browser and device combinations can try the demo if WebGPU is available. The demo checks WebGPU at startup and explains when it cannot start.
- **Language** — TypeScript for Spritr and the game-facing API.
- **Renderer** — Browser WebGPU. A draws at the virtual resolution and presents the result on the canvas.
- **Scaling** — Measure the canvas in physical pixels and choose the largest whole-number scale that fits the fixed virtual resolution. Centre the result without smoothing and fill the unused space with bars. If 1× cannot fit, report that the canvas is too small so the game can prompt the player to enlarge it.
- **Pixel alignment** — Keep fractional game positions and snap the final screen coordinates at draw time. B subtracts the camera position before handing world-layer coordinates to A. A uses one snapping function for both APIs, with nearest pixel as the default and a Round Down option in the showcase. Switching the showcase toggle leaves the game position as it is.
- **Frame loop** — The game schedules frames with `requestAnimationFrame`, handles input and updates game state. With A, it draws directly. With B, it calls `scene.update(dt)` to advance animations by the elapsed time in seconds and `scene.draw()` to render the current state without advancing time.
- **Tools** — npm for dependencies and scripts, Vite for running and building the demo, and `tsc` for type checking.
- **Testing** — Use Vitest for scaling, pixel alignment, animation timing and layer order. Run Playwright with Chrome on the Mac and test Safari directly on a Mac, iPhone and iPad. In v0.1, check pixels in Chrome and verify integer scaling at multiple canvas sizes on each target. Include portrait and landscape on mobile. Extend the rendering checks as features land. Playwright's WebKit build is separate from Safari. [Playwright browser documentation](https://playwright.dev/docs/browsers)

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

### Indexed display modes

Every v1 game selects a colour depth and a global palette at initialisation. Each mode includes one built-in default palette. A game can select that default or supply its own palette of the same size. Backgrounds, sprites and bitmap text all share it.

| Bits per pixel index | Palette entries | Built-in default |
| --- | ---: | --- |
| 1 | 2 | Black and white |
| 2 | 4 | Four shades from black to white |
| 4 | 16 | A hand-picked set of retro colours |
| 8 | 256 | RGB332 colour grid (8 red × 8 green × 4 blue levels) |
| 16 | 65,536 | RGB565 colour grid (32 red × 64 green × 32 blue levels) |

Each pixel stores an index into the global palette, including in 16-bit mode. The RGB grids describe how to generate default palette entries. The renderer can still use RGBA8 for display. See the [final colours and entry order](README.md#one-palette-per-display).

## API preview

Both examples show the same scene. The hero walks across a scrolling background while the score stays fixed on screen. Each example uses the shared setup and supplies its own `draw` callback. The game provides `canvas`, `state` and `updateGame`.

### Shared setup and game loop

This v1 preview explicitly selects the built-in 4-bit palette. The [v0.2 demo](README.md#phase-2-api-review) uses A. B is planned for Phase 3.

```ts
const spritr = await Spritr.create(canvas, {
  virtualWidth: 320,
  virtualHeight: 180,
  colorDepth: 4,
  palette: "default",
});
const hills = await spritr.loadImage("hills.png");
const hero = await spritr.loadSpriteSheet("hero.png", {
  frameWidth: 16,
  frameHeight: 16,
});
const font = await spritr.loadBitmapFont("font.json");

function start(draw: (game: GameState, dt: number) => void) {
  let previous: number | undefined;

  function frame(now: number) {
    const dt = (now - (previous ?? now)) / 1000;
    previous = now;
    updateGame(state, dt); // Read input and update position, camera and score.
    draw(state, dt);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
```

### A — Draw each frame directly

The game chooses the sprite frame, applies the camera offset and specifies draw order.

```ts
let walkTime = 0;

start((game, dt) => {
  walkTime = game.moving ? walkTime + dt : 0;
  const spriteFrame = game.moving ? 1 + Math.floor(walkTime * 8) % 4 : 0;

  spritr.drawFrame(draw => {
    draw.image(hills, -game.cameraX, 0);
    draw.sprite(hero, spriteFrame, game.heroX - game.cameraX, 128);
    draw.text(font, `Score ${game.score}`, 8, 8);
  });
});
```

### B — Create the scene once and update what changes

The game supplies the hero position, animation choice, camera position and score. Spritr advances the animation, applies the camera to the world layer and keeps the HUD fixed. Calling `play()` with the current animation lets it continue.

```ts
const scene = spritr.createScene();
const world = scene.addLayer({ space: "world" });
const hud = scene.addLayer({ space: "screen" });

world.addImage(hills, { x: 0, y: 0 });
const player = world.addSprite(hero, { x: 0, y: 128 });
player.addAnimation("idle", { frames: [0] });
player.addAnimation("walk", { frames: [1, 2, 3, 4], fps: 8, loop: true });
const score = hud.addText(font, "", { x: 8, y: 8 });

start((game, dt) => {
  player.x = game.heroX;
  player.play(game.moving ? "walk" : "idle");
  scene.camera.x = game.cameraX;
  score.text = `Score ${game.score}`;
  scene.update(dt);
  scene.draw();
});
```

## Deliverables

| Area | What to deliver |
| --- | --- |
| Design | Architecture overview and API previews for A and B |
| Software | Spritr Core (A), Spritr Framework (B), a browser WebGPU renderer and one default palette for each of the five indexed modes |
| Demos | Small feature examples and a live, interactive web showcase |
| Quality | Automated logic and browser rendering tests, plus benchmarks for rendering speed and resource use |
| Documentation | README, build instructions, getting started guide and API reference |
| Publication | GitHub repository, licence, downloadable v1.0 release and a LinkedIn retrospective |

## Roadmap and estimates

Phases 1–6 total an estimated **14–23 focused working days** through release. The estimates include tests and documentation alongside features and assume one small showcase with simple assets.

### API design reviews

The [API previews](#api-preview) reflect three agreed choices. Set the virtual resolution with `virtualWidth` and `virtualHeight`, select an indexed mode and global palette, and keep `scene.update(dt)` separate from `scene.draw()`. The palette and immediate drawing API are implemented in v0.2.

The [Phase 1](README.md#phase-1-api-review) and [Phase 2](README.md#phase-2-api-review) API reviews are complete. At the start of Phase 3, draft usage examples and agree on the API before implementing it. Then test and document the agreed behaviour.

| Phase | Review focus |
| --- | --- |
| 1 — First pixels | Review initialisation, configuration, virtual resolution, scaling and how the game learns about errors or a canvas that is too small. |
| 2 — Rendering library | Review palette selection, default colours, asset loading and disposal, drawing commands, sprite sheets and bitmap fonts. Define how to handle transparency and colours outside the global palette. |
| 3 — Graphics framework | Review scenes, objects, layers, animations and cameras. Verify that redrawing a scene without updating it leaves animations unchanged. |
| 4 — Showcase | Use the API to build the showcase. Identify and address awkward or confusing calls. |
| 5 — Release candidate | Check naming, parameters and behaviour across A and B. Resolve inconsistencies and freeze the public API for v1.0. |

### Milestones

| Phase | Version | Milestone | Estimated effort |
| --- | --- | --- | --- |
| 0 | — | **Technical design — complete.** Agreed on the targets, stack, architecture and frame loop. Reviewed both API previews and recorded the estimates. | 0.5–1 day for final review and write-up |
| 1 | v0.1 | **First pixels — physical mobile checks deferred.** Draw at the virtual resolution. Verify integer scaling at multiple canvas sizes on all targets, including after rotating the iPhone and iPad. Use Playwright in Chrome to check pixels and verify that Spritr reports when the canvas is too small. | 1–2 days |
| 2 | v0.2 | **Rendering library — complete.** Implement all five indexed modes. Test each default and a custom palette, including the first and last indices. Demonstrate backgrounds, sprites, sprite sheets, flipping, transparency and bitmap text through A using one shared palette. Define and implement how to release images, fonts and their GPU resources. | 3–5 days |
| 3 | v0.3 | **Graphics framework.** Demonstrate object management, animation, layers, cameras and resources through B. Implement and test resource disposal in B, including shared assets. Check that A and B produce identical pixels for the same scene and animation state. | 4–6 days |
| 4 | v0.4 | **Showcase.** Build a playable browser demo with its own input handling, including touch controls on iPhone and iPad. Include an animated background, a Nearest Pixel / Round Down toggle and small feature examples. | 2–3 days |
| 5 | v0.9 | **Release candidate.** Verify gameplay and repeat the A and B pixel comparison on every target. Check touch controls in both orientations on iPhone and iPad. Benchmark frame time and resource use, and optimise where measurements show a need. | 3–5 days |
| 6 | v1.0 | **Public release.** Finish the docs, publish the GitHub release and live demo, and share the LinkedIn retrospective. | 1–2 days |

WebGPU availability in the browser test environment is the main uncertainty. The v0.1 checks verify it early. Throughout development, record design decisions, AI-assisted development lessons, screenshots and short clips for the retrospective.
