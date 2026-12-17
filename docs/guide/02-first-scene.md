# 2. Creating your first scene

[Previous](01-virtual-console.md) · [Contents](index.md) · [Next: Preparing artwork and palettes](03-artwork.md)

[Setup](index.md#run-the-exercises) · [Run the exercise](http://127.0.0.1:5190/docs/guide/play.html?chapter=2) · [Complete TypeScript](../../demo/guide/02-first-scene.ts)

Frame the cottage against the moon and ice-blue mountains. The keeper starts near the door, with the opening caption in the top-left. This is a direct drawing exercise. The film later uses retained objects so it can move them independently.

![Two opening compositions with the same cottage, mountains and caption. The keeper stands close to the cottage in the first and farther along the trail in the second.](illustrations/02-first-scene.png)

*The keeper’s top-left x coordinate changes from 42 to 84. Each draw reconstructs the rest of the frame at the same positions.*

## Draw back to front

Create a display using the sixteen-entry `colours` palette and a 256×144 resolution as in chapter 1. The [story art loader](../../demo/story-art.ts) supplies every handle below, including the bitmap font. `loadStory` belongs to Lantern Pass. The methods it uses to load the artwork are public Spritr calls.

The excerpt follows [the reference exercise](../../demo/guide/02-first-scene.ts). Put the import at the top of that file and run the other lines inside `run(screen, ui)`, after the guide creates the display. The workshop below has a complete file to copy.

```ts
import { loadStory } from '../story-art'

const { stars, far, near, path, hero, text, ...unused } = await loadStory(screen)
for (const asset of Object.values(unused)) asset.dispose()

function draw(x: number) {
  screen.drawFrame(frame => {
    frame.image(stars, 0, 0)
    frame.image(far, 0, 0)
    frame.image(near, 0, 0)
    frame.image(path, 0, 0)
    frame.sprite(hero, 0, x, 88)
    frame.text(text, 'THE BEACON WENT DARK.', 12, 15)
  })
}
draw(42)
```

Frame zero is the idle pose. The top-left y of 88 plus the 24-pixel frame height puts the feet at the trail around y = 112. Load everything asynchronously first. The synchronous drawing callback spells out the order in which the pixels are composed. The transparent space above the trail lets the ridges show through. The letters have a one-pixel shadow for legibility.

**Try it.** Drag **Keeper x** to 84. In the source, move the caption toward the moon, then put it back. The pale text loses contrast over pale moon pixels even though the renderer draws it correctly. Layout and the bitmap shadow are design tools.

## Add the opening composition to your workshop

Keep `lantern-workshop.html` and `demo/lantern-workshop/main.ts` from chapter 1. Replace `demo/lantern-workshop/shot.ts` with this direct-drawing version. It uses the supplied Lantern Pass art loader from `demo/story-art.ts`. The preview slider drives the keeper’s position. No assets need to be copied into `public/`.

<!-- workshop: replace demo/lantern-workshop/shot.ts -->
```ts
import type { Spritr } from '../../src'
import { loadStory } from '../story-art'

export async function buildShot(screen: Awaited<ReturnType<typeof Spritr.create>>) {
  const art = await loadStory(screen)
  // Load props

  return {
    draw(seconds: number) {
      const x = 42 + Math.min(seconds, 4) * 10
      screen.drawFrame(frame => {
        frame.image(art.stars, 0, 0)
        frame.image(art.far, 0, 0)
        frame.image(art.near, 0, 0)
        frame.image(art.path, 0, 0)
        frame.sprite(art.hero, 0, x, 88)
        // Draw props
        frame.text(art.text, 'THE BEACON WENT DARK.', 12, 15)
      })
    },
  }
}
```

**Workshop checkpoint.** Move from 0 to 4 seconds. The keeper slides from x = 42 to x = 82 using the idle pose. The cottage and caption stay fixed. The next chapter puts a hand-painted prop in front of the coat.

## Common mistakes

- **The keeper disappears behind the path.** Issue the keeper draw after the path. Opaque pixels from a later draw cover earlier ones.
- **The renderer rejects an async callback.** Await asset loads before `drawFrame`, then use a regular synchronous callback.
- **A caption throws on a new character.** The story font supplies uppercase A–Z, space and period. Add a glyph and update the font’s frame order when adding punctuation or lowercase.
