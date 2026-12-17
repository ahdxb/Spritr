# 7. Transparency and colour blending

[Previous](06-tilemaps.md) · [Contents](index.md) · [Next: Particles, smoke and atmospheric effects](08-particles.md)

[Setup](index.md#run-the-exercises) · [Run the exercise](http://127.0.0.1:5190/docs/guide/play.html?chapter=7) · [Complete TypeScript](../../demo/guide/07-blending.ts)

Give the lantern a soft edge so the viewer can follow it across the trail. The halo is artwork with varying PNG alpha. Its tint is palette index 12. The centre has more alpha than the edge. The object’s opacity adjusts the whole halo while the lantern icon itself stays bright.

![Close-ups of a lantern halo on the keeper and the trail. The first fades through intermediate colours and the second has harder bands from palette matching.](illustrations/07-blending.png)

*Unrestricted blend on the left, palette-matched blend on the right. The halo passes over more than one background colour, so each overlap can match a different palette entry.*

## Draw the same art with two blend policies

With the artwork and layers from the example, add the halo after the keeper and place the lantern icon in front of it.

This excerpt starts inside `run(screen, ui)` in [demo/guide/07-blending.ts](../../demo/guide/07-blending.ts), after `art` is loaded and the `world` layer has drawn its scenery and keeper.

```ts
const halo = world.addImage(art.halo, { x: 81, y: 69, opacity: 0.85 })
world.addSprite(art.sparks, { x: 110, y: 98, frame: 2 })
screen.settings.quantizeBlending = false
scene.draw()

screen.settings.quantizeBlending = true
scene.draw()
```

Spritr multiplies PNG alpha by object opacity and rounds to a shared alpha level. It mixes each intermediate contribution over the existing opaque game pixel using encoded RGB bytes. Palette matching then chooses the closest palette entry after each blend, affecting what the next translucent layer sees. With the default unrestricted policy, intermediate RGB colours can survive to presentation.

The display sets `alphaBits` at creation. It supports 1, 2, 4 or 8 bits, giving 2, 4, 16 or 256 levels including the endpoints. An effective opacity around 25% becomes one third at two bits and zero at one bit. Blend matching is a separate setting. A lower alpha depth can make fades or layered fog break into discrete steps.

**Try it.** Change **Blending** while **Halo opacity** is above zero. Lower it until the first palette-matched band disappears. To compare alpha depths, pass an explicit third argument such as `2` to `openScreen` in [the exercise entry point](../../demo/guide/main.ts), then reload chapter 7. Use the [Scene lab](http://127.0.0.1:5190/world.html?lab) for a depth selector that reloads the display automatically.

## Give the workshop prop a halo

In `demo/lantern-workshop/shot.ts`, place this under the `const lamp` line in the cast block. This moves with the lantern because both objects use full world scroll.

<!-- workshop: after demo/lantern-workshop/shot.ts | const lamp = cast.addSprite -->
```ts
  const glow = cast.addImage(art.halo, { x: 0, y: 0, opacity: .85 })
```

Under `// Choreography`, position the image using its 32-pixel half-size and set the blend mode from the workshop URL.

<!-- workshop: after demo/lantern-workshop/shot.ts | // Choreography -->
```ts
    glow.x = lamp.x + 3 - 32
    glow.y = lamp.y + 3 - 32
    screen.settings.quantizeBlending = new URLSearchParams(location.search).has('strict')
```

**Workshop checkpoint.** Compare the same time with and without `?strict` on `lantern-workshop.html`. At the cottage the halo’s falloff goes from smooth to banded. Remove the query flag for the film’s unrestricted blends. Chapter 12 will drive this same halo’s position and opacity from the star choreography.

## Common mistakes

- **A dim PNG fails to load.** Its visible RGB samples still need exact palette colours. Encode softness in alpha.
- **The keeper disappears under a solid halo.** Check the PNG alpha and draw order. Keep the lantern icon in front, then adjust the halo independently.
- **A fade drops out sooner than expected.** Check the multiplied PNG alpha and object opacity at the chosen bit depth. Increase alpha depth for more levels, or design the fade around the available steps.
