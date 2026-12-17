# 8. Particles, smoke and atmospheric effects

[Previous](07-blending.md) · [Contents](index.md) · [Next: Lighting and shadows](09-lighting.md)

[Setup](index.md#run-the-exercises) · [Run the exercise](http://127.0.0.1:5190/docs/guide/play.html?chapter=8) · [Complete TypeScript](../../demo/guide/08-particles.ts)

Rehearse a star catch and a drifting plume. The catch needs a brief, bright burst so the eye knows where to look. Smoke establishes a place and wind direction with lower contrast. The rehearsal uses two Spritr emitters, the film’s 8×8 effects sheet, and the cottage and keeper from the opening. The film uses story-time sprites for its chimney puffs, star trail, bridge gust and fireflies.

![The Lantern Pass cottage with smoke above its chimney and sparks near the keeper, followed by the same frame after both effects fade.](illustrations/08-particles.png)

*Half a second after a burst on the left. On the right, three more seconds have elapsed with emission stopped.*

## Give each emitter a budget and motion

The [exercise source](../../demo/guide/08-particles.ts) loads `art` from `demo/story-art.ts`. Frame 4 of `art.sparks` is a soft puff. Frame 0 is the spark. The smoke starts at the cottage chimney around (7, 57). Layer order places both effects above the trail.

```ts
const air = scene.addLayer()
const smoke = air.addEmitter(art.sparks, {
  x: 7, y: 57, frame: 4, capacity: 128, rate: 36, lifetime: 2.6,
  velocityX: 10, velocityY: -18, spreadX: 8, spreadY: 6, seed: 581,
})
const sparks = air.addEmitter(art.sparks, {
  x: 109, y: 91, capacity: 96, lifetime: 0.65,
  velocityY: -18, spreadX: 45, spreadY: 40, seed: 37,
})
smoke.start()
sparks.burst(32)
for (let i = 0; i < 30; i++) scene.update(1 / 60)
scene.draw()
```

Velocity and spread are in virtual pixels per second. Negative y rises. The seed controls the repeatable random sample sequence, given the same emission and update sequence. At rate 36 and lifetime 2.6, a mature plume has about 94 live puffs, within a capacity of 128. At capacity, new particles replace the oldest. A particle keeps the position and velocity it receives at birth and ages on scene updates. Changing the emitter’s position moves subsequent births.

**Try it.** Press **Catch star**, advance half a second, then press **Stop smoke** and step until the plume ages out. **Clear particles** removes live particles immediately and preserves the emission switch. In code, reverse `velocityX` for smoke and look at how it redirects attention away from or toward the lantern.

## Rehearse time-stepped effects in the workshop

In `demo/lantern-workshop/shot.ts`, insert the following under `// Air`, before the caption layer. It uses the same effects sheet as the lantern. The air layer follows the camera because its emissions start at world coordinates. `simulated` records the number of fixed steps completed.

<!-- workshop: after demo/lantern-workshop/shot.ts | // Air -->
```ts
  const air = scene.addLayer({ lit: false })
  const smoke = air.addEmitter(art.sparks, {
    x: 7, y: 57, frame: 4, rate: 36, capacity: 128, lifetime: 2.6,
    velocityX: 10, velocityY: -18, spreadX: 8, spreadY: 6, seed: 581,
  })
  const sparks = air.addEmitter(art.sparks, {
    x: 109, y: 91, lifetime: .65, capacity: 96,
    velocityY: -18, spreadX: 45, spreadY: 40, seed: 37,
  })
  smoke.start()
  let simulated = 0
```

Add this under `// Atmosphere`. Spawn the catch burst once when a fixed step reaches the catch time. A backward scrub clears the emitters and rebuilds the elapsed plume using the current random sequence. Reload the page to return to their initial seeded sequence. Chapter 12 replaces the rehearsal with time-derived positions, which makes the film safe to seek in any order.

<!-- workshop: after demo/lantern-workshop/shot.ts | // Atmosphere -->
```ts
    const target = Math.floor(t * 60)
    if (target < simulated) {
      smoke.stop()
      smoke.clear()
      smoke.start()
      sparks.clear()
      simulated = 0
    }
    while (simulated < target) {
      if (++simulated === 516) sparks.burst(32) // 8.6 seconds at 60 steps/s
      scene.update(1 / 60)
    }
```

**Workshop checkpoint.** Compare 8.5 and 8.8 seconds. The plume hugs the roofline and the star catch adds a brief burst near the keeper. At 9.4 seconds the spark lifetime has elapsed.

## Common mistakes

- **The emitter is visible but motionless.** Call `scene.update` with seconds. Drawing by itself leaves both age and emission time in place.
- **Smoke vanishes in clumps.** Compare capacity with rate × lifetime. Increase the budget or vary rate and lifetime until replacements stop interrupting the plume.
- **Seeking a story leaves traces from the last frame.** Emitter state depends on earlier updates. Use time-derived sprites like the film does, or build explicit reset and reconstruction of the simulation for each seek.
