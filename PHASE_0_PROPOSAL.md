# Spritr — Proposed project plan for v1.0

This is the proposed replacement for [PROJECT.md](PROJECT.md), based on the Phase 0 decisions. The API examples are sketches for review. The milestone durations are planning estimates.

Spritr is a lightweight 2D graphics framework for pixel art games. A game draws in a fixed virtual resolution, and Spritr presents it at a whole-number scale with crisp pixels and the original aspect ratio.

**Success means an interactive TypeScript game runs in Safari and Chrome on an Apple Silicon Mac, with pixel-perfect rendering verified at multiple canvas sizes.** Native macOS support can be revisited after v1.

This is a small learning project for practising AI-assisted software development and sharing the results on GitHub and LinkedIn.

## Scope

### A — Rendering library

The game tells Spritr what to draw each frame.

- Set a fixed, configurable virtual resolution. Preserve its aspect ratio and scale by a whole number without smoothing.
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

- **Compatibility targets** — Safari 26 or newer is the primary v1 target, and current stable Chrome is secondary. Both targets are desktop browsers on Apple Silicon Macs. Other browser and device combinations can try the demo if WebGPU is available. The demo checks WebGPU at startup and explains when it cannot start.
- **Language** — TypeScript for Spritr and the game-facing API.
- **Renderer** — Browser WebGPU. A draws at the virtual resolution and presents the result on the canvas.
- **Scaling** — Measure the canvas in physical pixels and choose the largest whole-number scale that fits the fixed virtual resolution. Centre the result without smoothing and fill the unused space with bars. If 1× cannot fit, report that the canvas is too small so the game can prompt the player to enlarge it.
- **Pixel alignment** — Keep fractional game positions and snap the final screen coordinates at draw time. B subtracts the camera position before handing world-layer coordinates to A. A uses one snapping function for both APIs, with nearest pixel as the default and a Round Down option in the showcase. Switching the showcase toggle leaves the game position as it is.
- **Frame loop** — The game schedules frames with `requestAnimationFrame`, handles input and updates game state. It calls A to draw directly or passes elapsed time to B to advance animations and draw the scene.
- **Tools** — npm for dependencies and scripts, Vite for running and building the demo, and `tsc` for type checking.
- **Testing** — Vitest for logic such as scaling, pixel alignment, animation timing and layer order. Use Playwright with Chrome on a WebGPU-capable test machine and check the actual Safari browser on the release Mac. Start with one pixel check and a Safari smoke test in v0.1, then extend the rendering checks as features land. Playwright's WebKit build is separate from Safari. [Playwright browser documentation](https://playwright.dev/docs/browsers)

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

## API preview

Both examples show the same scene. The hero walks across a scrolling background while the score stays fixed on screen. Each example uses the shared setup and supplies its own `draw` callback. The game provides `canvas`, `state` and `updateGame`.

### Shared setup and game loop

```ts
const spritr = await Spritr.create(canvas, { width: 320, height: 180 });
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
  scene.draw(dt);
});
```

## Deliverables

| Area | What to deliver |
| --- | --- |
| Design | Architecture overview and API previews for A and B |
| Software | Spritr Core (A), Spritr Framework (B) and a browser WebGPU renderer |
| Demos | Small feature examples and a live, interactive web showcase |
| Quality | Automated logic and browser rendering tests, plus benchmarks for rendering speed and resource use |
| Documentation | README, build instructions, getting started guide and API reference |
| Publication | GitHub repository, licence, downloadable v1.0 release and a LinkedIn retrospective |

## Roadmap and estimates

The Phase 0 estimate was **about 15–24 focused working days** from final design review through release. With Phase 0 wrapped up, the implementation and release milestones total **14–23 days**. The estimates include tests and documentation alongside features and assume one small showcase with simple assets.

| Phase | Version | Milestone | Effort |
| --- | --- | --- | --- |
| 0 | — | **Technical design.** Agree on the target, stack, architecture and frame loop. Review the API previews and record the estimates. | 0.5–1 day for final review and write-up |
| 1 | v0.1 | **First pixels.** Draw at the virtual resolution, verify scaling and the too-small canvas case with Playwright in Chrome, and check first pixels in Safari. | 1–2 days |
| 2 | v0.2 | **Rendering library.** Demonstrate backgrounds, sprites, sprite sheets, flipping, transparency and bitmap text through A. | 3–5 days |
| 3 | v0.3 | **Graphics framework.** Demonstrate object management, animation, layers, cameras and resources through B. | 4–6 days |
| 4 | v0.4 | **Showcase.** Build a playable browser demo with its own input handling, a Nearest Pixel / Round Down toggle and small feature examples. | 2–3 days |
| 5 | v0.9 | **Release candidate.** Verify the demo and rendering in Safari and Chrome, benchmark frame time and resource use, and optimise where measurements show a need. | 3–5 days |
| 6 | v1.0 | **Public release.** Finish the docs, publish the GitHub release and live demo, and share the LinkedIn retrospective. | 1–2 days |

WebGPU availability in the browser test environment is the main uncertainty. The v0.1 checks verify it early. Throughout development, record design decisions, AI-assisted development lessons, screenshots and short clips for the retrospective.
