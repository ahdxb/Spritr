# 12. Building Lantern Pass from scratch

[Previous](11-performance.md) · [Contents](index.md)

[Setup](index.md#run-the-exercises) · [Run the complete short](http://127.0.0.1:5190/docs/guide/play.html?chapter=12) · [Complete exercise entry](../../demo/guide/12-short.ts)

A keeper sees the beacon go dark while her father is still at sea. A fallen star gives her a way to relight it. The star goes out on the bridge. Fireflies gather around the keeper and rise into the beacon. She answers two flashes from the boat with two of her own.

![Eight frames of Lantern Pass, read left to right across four rows. The sequence follows the cottage, falling star, windy bridge, dark star, fireflies, relit beacon, boat signal and returning light.](illustrations/12-short.png)

*Frames at 2, 7.6, 23, 29, 38, 46, 51 and 56 seconds. The silent film draws its captions on the virtual screen.*

## 1. Start from the workshop stage

Continue with `lantern-workshop.html` and `demo/lantern-workshop/` after chapter 11. To start here on a fresh checkout, follow the [jump-in instructions](index.md#join-at-any-chapter) to assemble checkpoint 11, then make the edits below. Use the supplied [artwork loader](../../demo/story-art.ts). You’ll write all the stage and playback code for the minute in your own workshop files. The preview slider is already usable while you work through the shots.

In `demo/lantern-workshop/shot.ts`, replace `import { progress } from './timing'` with the import below. Delete the `import { addTiledTrail } from './trail'` line. The film stages the crossing with the original trail image. The tilemap remains available for the earlier rehearsals. The timing helpers still come from chapter 4.

<!-- workshop: line demo/lantern-workshop/shot.ts | import { progress } -->
```ts
import { clamp, fade, progress } from './timing'
```

<!-- workshop: delete demo/lantern-workshop/shot.ts | import { addTiledTrail } -->
Replace the block between `// Scenery` and `// Cast`. It keeps the four parallax layers from chapter 5 and adds 22 sky glints and 32 water ripples. Put the water plane before the trail so the bridge planks occlude the ripples. The 1,216-pixel trail covers the entire visible range at camera x = 960. Each ridge and the forest cover the camera range scaled by their own scroll factors.

<!-- workshop: between demo/lantern-workshop/shot.ts | // Scenery | // Cast -->
```ts
  const background = (scrollX: number) => scene.addLayer({ scrollX, lit: false })
  const sky = background(0)
  sky.addImage(art.stars, { x: 0, y: 0 })
  const glints = Array.from({ length: 22 }, (_, i) =>
    sky.addSprite(art.sparks, { x: (i * 71) % 256, y: 32 + (i * 17) % 34, frame: i % 5 ? 1 : 0 }))
  background(1 / 3).addImage(art.far, { x: 0, y: 0 })
  background(1 / 2).addImage(art.near, { x: 0, y: 0 })
  background(.75).addImage(art.wood, { x: 0, y: 0 })
  const water = background(0)
  const ripples = Array.from({ length: 32 }, () =>
    water.addSprite(art.sparks, { x: 0, y: 0, frame: 3, opacity: 0 }))
  const ground = scene.addLayer()
  ground.addImage(art.path, { x: 0, y: 0 })
```

Replace the block between `// Cast` and `// Air`. The vessel, keeper and lamp use full camera scroll. The beam has a fixed world position. The movable star and halo use world coordinates so their positions include the camera offset before Spritr projects them back to the view. These objects are unlit, which keeps their drawn highlights independent of the light that falls on the trail.

<!-- workshop: between demo/lantern-workshop/shot.ts | // Cast | // Air -->
```ts
  const cast = background(1)
  const vessel = cast.addImage(art.ship, { x: 1218, y: 77 })
  const keeper = cast.addSprite(art.hero, { x: 0, y: 88 })
  const lamp = cast.addSprite(art.sparks, { x: 0, y: 101, frame: 2 })
  const ray = cast.addImage(art.ray, { x: 1089, y: 34, opacity: 0 })
  const glow = cast.addImage(art.halo, { x: 0, y: 0, opacity: 0 })
  const star = cast.addSprite(art.sparks, { x: 0, y: 0, opacity: 0 })
  const signal = cast.addSprite(art.sparks, { x: 0, y: 0, opacity: 0 })
  const reply = cast.addImage(art.halo, { x: 0, y: 0, opacity: 0 })
```

Keep the `// Travel` update from chapter 5. It already covers the approach between 5 and 8 seconds, the 960-pixel camera run between 10 and 42 seconds, the walk pose and the lantern bob. At second 42 the camera stops. The beacon’s glass at world x = 1089 appears at virtual x = 129.

## 2. Choreograph the catch, darkness and relighting

Replace the block between `// Choreography` and `// Atmosphere`. The falling star’s y increases with the square of its fall fraction. It arrives near the hand at 8.6 seconds. The carried light then uses the lantern and halo. A gust extinguishes the flame between seconds 24 and 27. The fireflies return warmth from 32 to 39. From 42 to 45, the effect moves toward the beacon, with the final handoff into the beam beginning at 44.5.

Use the same pulse shape twice, separated by 0.35 seconds of darkness. The boat signals around seconds 50–53. The beacon replies around 55–58. Each flash drives a visible luminous object. Two of the brightness values also drive point lights in the next step.

<!-- workshop: between demo/lantern-workshop/shot.ts | // Choreography | // Atmosphere -->
```ts
    const fall = progress(t, 5.8, 8.6)
    const lift = progress(t, 42, 45)
    const sx = 180 + (114 - 180) * fall + 15 * lift
    const sy = 8 + 97 * fall * fall - 44 * lift
    const flame = clamp((t - 8) * 2) *
      (1 - progress(t, 24, 27) + progress(t, 32, 39)) * (1 - lift)
    const flash = (start: number) => fade(t, start, start + 1) + fade(t, start + 1.35, start + 2.35)
    const answer = flash(55.4)
    const beacon = progress(t, 44.5, 45.2) * (1 - fade(t, 55, 58.2) + answer)
    const flicker = .94 + .06 * Math.sin(17 * t)

    lamp.opacity = .22 + .78 * flame
    glow.x = camera + sx - 32
    glow.y = sy - 32
    glow.opacity = t < 5.8 ? 0 : t < 8.6 ? fall : t < 42 ? flame * flicker : t < 45 ? 1 : .5 + .5 * beacon
    star.x = camera + sx - 3
    star.y = sy - 3
    star.opacity = t < 5.8 ? 0 : t < 9 ? 1 : t < 42 ? 0 : t < 45 ? 1 : beacon
    ray.opacity = beacon

    vessel.x = 1218 - 112 * progress(t, 46, 59)
    vessel.y = 77 + Math.round(Math.sin(t * 3))
    signal.x = vessel.x + 2
    signal.y = vessel.y + 20
    signal.opacity = flash(50.5)
    reply.x = signal.x - 29
    reply.y = signal.y - 29
    reply.opacity = signal.opacity
```

## 3. Derive every atmospheric particle from time

Apply both edits in this section before reloading. The preview used Spritr emitters whose state accumulated on updates. Arbitrary seeking needs to reconstruct each effect directly at the requested second. Allocate its sprites once and use time and sprite index to derive position, opacity and frame.

Replace the block between `// Air` and `// Captions` with the four small groups below. They share one screen-relative world layer. The effects are placed below the captions. The smoke formula manually projects its chimney’s world x by subtracting the camera because this layer’s horizontal scroll factor is zero.

<!-- workshop: between demo/lantern-workshop/shot.ts | // Air | // Captions -->
```ts
  const air = background(0)
  const smoke = Array.from({ length: 14 }, () =>
    air.addSprite(art.sparks, { x: 0, y: 0, frame: 4 }))
  const tail = Array.from({ length: 12 }, () =>
    air.addSprite(art.sparks, { x: 0, y: 0, frame: 1 }))
  const gust = Array.from({ length: 88 }, () =>
    air.addSprite(art.sparks, { x: 0, y: 0, frame: 1 }))
  const swarm = Array.from({ length: 100 }, () =>
    air.addSprite(art.sparks, { x: 0, y: 0 }))
```

Replace the block between `// Atmosphere` and `// Finish` with these two consecutive code blocks in order. The periodic age of a smoke particle runs from zero to one. Each index has a different age offset, which sustains the plume even after seeking. The falling trail samples earlier moments on the same curve. The gust wraps its sprites across the screen at different rates and fades over its twelve-second window.

<!-- workshop: between demo/lantern-workshop/shot.ts | // Atmosphere | // Finish -->
```ts
    glints.forEach((s, i) => { s.opacity = .36 + .34 * Math.sin(t * 2 + i * 47) })
    ripples.forEach((s, i) => {
      s.x = (i * 39 + Math.sin(t * 1.6 + i) * 3 + 256) % 256
      s.y = 104 + (i * 13) % 36
      s.opacity = .43 + .38 * Math.sin(3 * t + i)
    })
    smoke.forEach((s, i) => {
      const life = (t * .35 + i / 14) % 1
      s.x = 7 - camera + life * 18 + Math.sin(life * 8) * 3
      s.y = 57 - life * 30
      s.opacity = (1 - life) * .7
    })
    tail.forEach((s, i) => {
      const f = progress(t - .024 * (i + 1), 5.8, 8.6)
      s.x = 177 - 66 * f
      s.y = 5 + 97 * f * f
      s.opacity = fade(t, 5.8, 8.95) * (1 - i / 12)
    })
    gust.forEach((s, i) => {
      s.x = 256 - ((t * (85 + i % 7 * 12) + i * 53) % 264)
      s.y = (i * 37 + t * (9 + i % 5)) % 145
      s.frame = i % 4 ? 1 : 3
      s.opacity = fade(t, 20, 32) * (.18 + .15 * (i % 4))
    })
```

Now append this immediately under the gust update, still above `// Finish`. A staggered gather fraction pulls the fireflies into orbits around the hand. A second staggered fraction raises the orbit centres by 44 pixels and squeezes the radii toward the beacon glass. The sine wave makes individual fireflies blink while the fade controls whether they are present at all.

<!-- workshop: before demo/lantern-workshop/shot.ts | // Finish -->
```ts
    swarm.forEach((s, i) => {
      const phase = i * 2.4
      const gather = progress(t, 30 + i * .055, 34 + i * .055)
      const rise = progress(t, 42 + i * .012, 44.9 + i * .012)
      const radius = (1 - gather) * (70 + i % 90) + gather * (7 + i % 23) * (1 - rise)
      const angle = phase + t * (.7 + i % 5 * .1)
      s.x = 111 + 15 * rise + Math.cos(angle) * radius
      s.y = 100 - 44 * rise + Math.sin(angle) * radius * .72
      s.opacity = fade(t, 30 + i * .055, 45.5 + i * .008) * (.62 + .37 * Math.sin(t * 5 + phase))
      s.frame = i % 15 ? 1 : 0
    })
```

## 4. Light the trail and caption the minute

Create `demo/lantern-workshop/captions.ts`. Each row has a start, end and the exact glyphs to draw. The narrow font uses the uppercase and punctuation supplied by the art loader. Some pauses leave space to read a gesture or look for a light.

<!-- workshop: create demo/lantern-workshop/captions.ts -->
```ts
export const captions: [number, number, string][] = [
  [0, 4.5, 'THE BEACON WENT DARK.'],
  [4.5, 8.5, 'PAPA WAS STILL AT SEA.'],
  [9, 13, 'I CAUGHT A FALLING STAR.'],
  [15, 19.5, 'I RAN FOR THE BEACON.'],
  [22, 26, 'ON THE BRIDGE THE WIND ROSE.'],
  [27, 30.5, 'MY STAR WENT OUT.'],
  [32, 36, 'THEN THE FIREFLIES CAME.'],
  [38, 42, 'A HUNDRED LITTLE LIGHTS.'],
  [45, 49, 'ENOUGH FOR ONE BIG LIGHT.'],
  [50, 54.5, 'TWO FLASHES. PAPA.'],
  [55, 59.8, 'I BLINKED BACK TWICE.'],
]
```

Import the table above `buildShot` in `shot.ts`.

<!-- workshop: before demo/lantern-workshop/shot.ts | export async function buildShot -->
```ts
import { captions } from './captions'

```

Replace only the code after `// Finish` and above `scene.draw()` with the light and caption update. The lamp follows the keeper in world space, while the cottage and beacon lights have fixed positions. A low ambient value would hide the bridge while the star is out. The film uses .54 so the path still reads against the sea. The screen-space caption draws after the lighting pass. The old opening caption on the retained text object is overwritten on every draw.

<!-- workshop: between demo/lantern-workshop/shot.ts | // Finish | scene.draw() -->
```ts
    scene.setLighting({
      ambient: .54, mode: 'continuous',
      lights: [
        { x: camera + x + 10, y: 105, radius: 55, strength: flame * flicker * .8 },
        { x: 1089, y: 61, radius: 88, strength: beacon * .86 },
        { x: 22, y: 93, radius: 52, strength: .55 },
      ],
    })
    const line = captions.find(([start, end]) => t >= start && t < end)
    words.text = line?.[2] ?? ''
    words.opacity = line ? fade(t, line[0], line[1]) : 0
```

**Workshop checkpoint.** With Pixel Perfect selected, use the existing preview slider to inspect these beats. The complete choreography now draws at any time. The next section adds automatic playback and end-of-minute controls.

| Seek to | Expected frame |
| --- | --- |
| 2 | Opening caption, idle keeper by the cottage and chimney smoke |
| 7.6 | Falling star with a warm halo and a trailing chain of sparks |
| 23 | Gust over the bridge with the carried light still visible |
| 29 | Extinguished star and `MY STAR WENT OUT.` |
| 38.5 | Glimmering swarm gathering near the keeper |
| 44 | Swarm and lifted star rising toward the beacon glass |
| 46 | Steady beacon, lit trail and `ENOUGH FOR ONE BIG LIGHT.` |
| 51, 52.35 | The two distinct boat flashes |
| 55.90, 57.25 | Peaks of the beacon’s two reply pulses |
| 60 | Last frame with the caption cleared |

## 5. Play, pause, seek and replay

Add a Play button in `lantern-workshop.html` after the legend. The slider and display controls remain in the page.

<!-- workshop: after lantern-workshop.html | <legend>Workshop preview</legend> -->
```html
    <button id="toggle" type="button">Play</button>
```

In `demo/lantern-workshop/main.ts`, replace everything between `// Preview` and `// Ready`. The browser clock gives milliseconds. Set the origin on every play or resume so `(now - origin) / 1000` gives the same current story time even after long pauses. Move the playhead with the slider during a pause. On replay, show time zero and start with a fresh origin.

<!-- workshop: between demo/lantern-workshop/main.ts | // Preview | // Ready -->
```ts
    const toggle = document.querySelector<HTMLButtonElement>('#toggle')!
    const duration = 60
    let request = 0
    let seconds = 0
    let origin = 0
    let playing = false

    function show(t: number) {
      seconds = Math.min(duration, Math.max(0, t))
      shot.draw(seconds)
      time.value = String(seconds)
      clock.value = seconds === duration ? '1:00' : '0:' + String(Math.floor(seconds)).padStart(2, '0')
      if (seconds === duration) toggle.textContent = 'Replay'
    }

    function tick(now: number) {
      show((now - origin) / 1000)
      if (seconds < duration) request = requestAnimationFrame(tick)
      else playing = false
    }

    function pause() {
      cancelAnimationFrame(request)
      playing = false
      toggle.textContent = 'Resume'
    }

    function play() {
      if (seconds === duration) show(0)
      origin = performance.now() - seconds * 1000
      playing = true
      toggle.textContent = 'Pause'
      request = requestAnimationFrame(tick)
    }

    function visibilityChanged() {
      if (document.hidden && playing) pause()
    }

    time.oninput = () => { pause(); show(time.valueAsNumber) }
    toggle.onclick = () => playing ? pause() : play()
    document.addEventListener('visibilitychange', visibilityChanged)
    show(0)
    if (!document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) play()

    disconnect = () => {
      cancelAnimationFrame(request)
      document.removeEventListener('visibilitychange', visibilityChanged)
      time.oninput = null
      toggle.onclick = null
      crt.onchange = null
      glow.oninput = null
      shot.dispose()
    }
```

**Try it.** Seek 29 → 46 → 29. Both views of 29 seconds should match, including the stray gust pixels. Seek to 60 and press **Replay**, then pause near the beginning and resume. Try altering the gust’s fade start in `shot.ts` from 20 to 22. At 21 seconds the bridge should now have no gust while the light still drops out at 27.

## Build a standalone browser bundle

Once your workshop runs from the dev server, Vite can bundle the page and its dependencies into `dist/lantern-workshop/`. Run this from the repository root with your assembled files in place.

```sh
node --input-type=module <<'JS'
import { build } from 'vite'
await build({
  configFile: false,
  publicDir: false,
  build: {
    outDir: 'dist/lantern-workshop',
    rolldownOptions: { input: 'lantern-workshop.html' },
  },
})
JS
```

Serve that directory as the site root on localhost. With Python 3 installed, run `python3 -m http.server 5192 --bind 127.0.0.1 --directory dist/lantern-workshop`, then open `http://127.0.0.1:5192/lantern-workshop.html`. The PNGs and font data are generated from the bundled code when the page starts.

## Common mistakes

- **The star misses the glass.** The beacon world coordinate is 1089, while its x on screen at the end is 129. Add the current camera x when placing the star, and let Spritr subtract it once during world projection.
- **Seeking produces a different shot from playing through it.** Check that every mutable pose is set from the requested time. A partial update can carry a value over from a later frame.
- **Replay skips the opening or runs fast.** Cancel the pending update when pausing. Rebuild the origin on every resume. Draw zero before scheduling the first replay frame.
- **A midpoint between flashes looks too bright.** Inspect the two pulse peaks and the gap at the intended display scale. Tune the fade windows and the ambient floor while maintaining whole virtual-pixel placement.
