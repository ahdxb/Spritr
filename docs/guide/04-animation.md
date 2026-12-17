# 4. Sprites and animation

[Previous](03-artwork.md) · [Contents](index.md) · [Next: Layers, cameras and parallax](05-parallax.md)

[Setup](index.md#run-the-exercises) · [Run the exercise](http://127.0.0.1:5190/docs/guide/play.html?chapter=4) · [Complete TypeScript](../../demo/guide/04-animation.ts)

Give the keeper a compact walk cycle and a steady pace. The supplied keeper sheet is one row with six 24×24 cells. Frame zero is idle. Frames one through five vary the feet, body bob and scarf. All cells share the same origin for a stable pose change.

![Five adjacent close-ups show the keeper’s changing feet and scarf over one walk cycle.](illustrations/04-animation.png)

*At ten frames per second, the walk poses shown here start at 0.0, 0.1, 0.2, 0.3 and 0.4 seconds.*

## Give playback and travel their own timing

The exercise loads `art.hero` through [the story artwork loader](../../demo/story-art.ts), then adds a sprite to a retained layer. A retained sprite stores its position and frame between draws. Spritr advances the frame sequence when the game supplies elapsed seconds. The movement equation also uses seconds, at a separate rate of 30 virtual pixels per second.

```ts
const scene = screen.createScene()
const world = scene.addLayer()
const keeper = world.addSprite(art.hero, { x: 80, y: 88 })
keeper.addAnimation('walk', { frames: [1, 2, 3, 4, 5], fps: 10, loop: true })

function showWalk(time: number) {
  keeper.play('walk', true)
  scene.update(time)
  keeper.x = 80 + 30 * time
  scene.draw()
}
showWalk(0.3)
```

This slider exercise restarts playback and advances by the slider’s absolute value. For a live loop, start playback once and call `scene.update(dt)` with the seconds since the last update. The finished film chooses its own pose from absolute story time, using `1 + Math.floor(t * 10) % 5` while walking. That gives the film frame-accurate control from a seek.

**Try it.** Set **Walk time** to 0.30 and switch between **10 frames/s** and **5 frames/s**. The keeper’s pose changes and the position stays at x = 89. For a slower journey, lower both the travel speed and pose rate, then compare the amount of apparent foot sliding.

## Put the workshop keeper on a retained stage

Create `demo/lantern-workshop/timing.ts`. Both helpers accept time in seconds. `progress` moves from zero to one over an interval. `fade` gives an effect half a second to come in and half a second to go out, with both ramps clamped to the interval.

<!-- workshop: create demo/lantern-workshop/timing.ts -->
```ts
export const clamp = (n: number) => Math.max(0, Math.min(1, n))

export function progress(t: number, start: number, end: number) {
  return clamp((t - start) / (end - start))
}

export function fade(t: number, start: number, end: number) {
  return clamp((t - start) * 2) * clamp((end - t) * 2)
}
```

Replace `demo/lantern-workshop/shot.ts` with the retained version below. The keeper now has a frame cycle, and the film’s 8×8 lantern cell replaces the palette exercise prop. A slider jump restarts the walk and evaluates that preview time in one update. The rest of the stage can stay in place while the pose changes.

<!-- workshop: replace demo/lantern-workshop/shot.ts -->
```ts
import type { Spritr } from '../../src'
import { loadStory } from '../story-art'
import { progress } from './timing'

export async function buildShot(screen: Awaited<ReturnType<typeof Spritr.create>>) {
  const art = await loadStory(screen)
  const scene = screen.createScene()
  // Scenery
  const sky = scene.addLayer({ scrollX: 0, lit: false })
  sky.addImage(art.stars, { x: 0, y: 0 })
  scene.addLayer({ lit: false }).addImage(art.far, { x: 0, y: 0 })
  scene.addLayer({ lit: false }).addImage(art.near, { x: 0, y: 0 })
  const ground = scene.addLayer()
  ground.addImage(art.path, { x: 0, y: 0 })
  // Cast
  const cast = scene.addLayer({ lit: false })
  const keeper = cast.addSprite(art.hero, { x: 42, y: 88 })
  keeper.addAnimation('walk', { frames: [1, 2, 3, 4, 5], fps: 10, loop: true })
  const lamp = cast.addSprite(art.sparks, { x: 0, y: 101, frame: 2 })
  // Air
  // Captions
  const words = scene.addLayer({ space: 'screen' }).addText(art.text, 'THE BEACON WENT DARK.', { x: 12, y: 15 })
  // Ownership

  function draw(t: number) {
    // Travel
    const x = 54 + 50 * progress(t, 5, 8)
    keeper.x = x - 12
    if (t > 5 && t < 8) {
      keeper.play('walk', true)
      scene.update(t - 5)
    } else keeper.frame = 0
    lamp.x = x + 6
    // Choreography
    // Atmosphere
    // Finish
    scene.draw()
  }
  return { draw }
}
```

**Workshop checkpoint.** At seconds 5.15 and 5.25, look for the keeper’s changing boots and scarf. At second 8 she holds the idle pose. The x equation starts travel from the cottage and stops it at the catching point. Next, let the camera carry the rest of the journey.

## Common mistakes

- **The animation sits on its first pose.** Call scene update with elapsed seconds and reserve `play(name, true)` for explicit restarts or the absolute-time scrubber pattern above.
- **Setting `frame` stops the walk.** That assignment ends retained playback. Use named playback for automatic advancement or set frames explicitly on every story draw.
- **The sprite jitters against the path.** Align the ground contact and anchor consistently across the source cells. Check cell size and padding before adjusting camera motion.
