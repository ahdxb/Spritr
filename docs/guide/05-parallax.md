# 5. Layers, cameras and parallax

[Previous](04-animation.md) · [Contents](index.md) · [Next: Building worlds with tilemaps](06-tilemaps.md)

[Setup](index.md#run-the-exercises) · [Run the exercise](http://127.0.0.1:5190/docs/guide/play.html?chapter=5) · [Complete TypeScript](../../demo/guide/05-parallax.ts)

Let the keeper run while the coast moves past. The stationary sky holds the moon in place. The far ridge gives a slow reference, the near ridge moves more quickly and the trail passes at full camera speed. The caption stays at a screen coordinate.

![Three frames with the moon, keeper and caption fixed. The camera moves in the middle frame and the near ridge shifts three more pixels in the last frame.](illustrations/05-parallax.png)

*Left to right, camera x = 0, camera x = 30 with the near ridge at 1/2, and camera x = 30 with the near ridge at 3/5.*

## Set a factor for each plane

Spritr projects a world object to `x - camera.x * scrollX` and similarly for y. It then snaps the projected coordinate. In the exercise the keeper is staged to remain at x = 92 on screen. Its world x increases along with the camera. Screen layers ignore the camera on both axes. Setting just `scrollX: 0` anchors x and leaves vertical scrolling at the default factor of 1.

This reference excerpt isolates the projection. It starts after `const art = await loadStory(screen)` and `const scene = screen.createScene()` in [demo/guide/05-parallax.ts](../../demo/guide/05-parallax.ts). The complete exercise creates both near-ridge choices and selects one.

```ts
scene.addLayer({ scrollX: 0 }).addImage(art.stars, { x: 0, y: 0 })
scene.addLayer({ scrollX: 1 / 3 }).addImage(art.far, { x: 0, y: 0 })
scene.addLayer({ scrollX: 1 / 2 }).addImage(art.near, { x: 0, y: 0 })
const ground = scene.addLayer()
ground.addImage(art.path, { x: 0, y: 0 })
const keeper = ground.addSprite(art.hero, { x: 92, y: 88 })
scene.addLayer({ space: 'screen' }).addText(art.text, 'I RAN FOR THE BEACON.', { x: 12, y: 15 })

scene.camera.x = 30
keeper.x = scene.camera.x + 92
scene.draw()
```

| Plane | Factor | Shift after one second at camera speed 30 | Nominal frames per pixel at 60 Hz |
| --- | ---: | ---: | ---: |
| Sky | 0 | 0 px | Stationary |
| Far ridge | 1/3 | 10 px left | 6 |
| Near ridge | 1/2 | 15 px left | 4 |
| Trail | 1 | 30 px left | 2 |

The film pans 960 pixels from second 10 to 42, which gives 30 pixels per second during that stretch. It also adds a forest at factor 0.75. The table describes steady rates. The first visible change depends on rounding and starting phase. Real render intervals can also vary.

**Try it.** Compare camera x = 0 and 30. Move through 1.4 and 1.5 under each rounding mode and watch the more sensitive edges. Select 0.60 for the near ridge and compare visually. A stronger separation in speed can improve depth, especially with silhouettes distinct enough to track. Make sure the ridge art covers the full projected range.

## Take the workshop camera along the trail

In `demo/lantern-workshop/shot.ts`, replace the block between `// Scenery` and `// Cast`, keeping those comments. The return values from `scene.addLayer` are retained layers. The near ridge stays behind the forest and the keeper stays above the trail.

<!-- workshop: between demo/lantern-workshop/shot.ts | // Scenery | // Cast -->
```ts
  const background = (scrollX: number) => scene.addLayer({ scrollX, lit: false })
  const sky = background(0)
  sky.addImage(art.stars, { x: 0, y: 0 })
  const farFactor = 1 / 3, nearFactor = 1 / 2
  background(farFactor).addImage(art.far, { x: 0, y: 0 })
  background(nearFactor).addImage(art.near, { x: 0, y: 0 })
  background(.75).addImage(art.wood, { x: 0, y: 0 })
  const ground = scene.addLayer()
  ground.addImage(art.path, { x: 0, y: 0 })
```

Replace the contents between `// Travel` and `// Choreography` with the complete camera and cast update. The interval from 10 to 42 is 32 seconds, so a journey of 960 pixels gives 30 pixels per second. Selecting the pose from absolute time makes this part of a future seekable stage.

<!-- workshop: between demo/lantern-workshop/shot.ts | // Travel | // Choreography -->
```ts
    const camera = 960 * progress(t, 10, 42)
    scene.camera.x = camera
    const x = 54 + 50 * progress(t, 5, 8)
    const walk = (t > 5 && t < 8) || (t > 10 && t < 42)
    keeper.x = camera + x - 12
    keeper.frame = walk ? 1 + Math.floor(t * 10) % 5 : 0
    lamp.x = camera + x + 6
    lamp.y = 101 + keeper.frame % 2
```

**Workshop checkpoint.** Compare seconds 10 and 11. The keeper stays near screen x = 104 while the trail moves 30 cells left. In the independent exercise, set **Camera x** to 30, then select **0.60** for **Near ridge factor**. The near offset changes from 15 to 18 in both the artwork and the readout. The exercise uses the factor from the same array to create the layer and compute the offset. Pixel positions still snap only after projection.

## Common mistakes

- **The trail occasionally jumps two cells.** Keep both the camera and object fractions, then let Spritr snap the projected result. Check the elapsed update interval if the jump persists.
- **The moon drifts during a vertical pan.** Set both scroll axes to zero or use screen space where the layering calls for it.
- **The far ridge vanishes as you travel.** Provide enough image width for the viewport plus the layer’s share of the camera range. Spritr clips at the image boundary.
