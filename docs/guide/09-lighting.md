# 9. Lighting and shadows

[Previous](08-particles.md) · [Contents](index.md) · [Next: Retro display effects](10-display.md)

[Setup](index.md#run-the-exercises) · [Run the exercise](http://127.0.0.1:5190/docs/guide/play.html?chapter=9) · [Complete TypeScript](../../demo/guide/09-lighting.ts)

Carry a light past a stone obstacle to separate foreground depth from distant scenery. This rehearsal uses masonry cells cropped from the film’s beacon, with the same cottage-coast palette and keeper. In the film, the point lights reveal the generated trail and beacon tower. Its trail is an image and has no tile blockers. The painted beam, halo and bright lantern pixels are separately drawn effects.

![The keeper holds a lantern on either side of a masonry wall. The third frame shows the same coast with lighting off.](illustrations/09-lighting.png)

*Continuous lighting with the lantern at x = 104 and x = 200, then Off. The light moves across a wall at x = 144–159. The scene keeps its sky, ridges and caption colours.*

## Choose what receives light

The guide stage sets `lit: false` on the sky and ridges. The tilemap is in a lit layer with default full camera scroll. Its [map data](../../demo/guide/trail-map.ts) lists the stone frame ID in `solidTiles`. The keeper and lantern are unlit, so the lantern’s bright pixels read as the source. The caption is screen-space text.

```ts
// From demo/guide/09-lighting.ts, with the tiled trail and cast in place.
lamp.x = x - 3
scene.setLighting({
  ambient: .30, mode: 'continuous',
  lights: [{ x, y: 102, radius: 104, strength: .9 }],
})
scene.draw()
```

Set point coordinates in world space. Spritr projects them with the camera and rounds on the same grid as the world. Ambient is the base light. Point contributions fall linearly to zero at the radius, add to ambient and cap at full brightness. For a shadow, an intervening solid cell blocks the ray. The source and destination cells are exempt, which lets light reach the near face of the wall.

Lighting shades lit source pixels before blending them. A shaded translucent puff can sit over an unlit ridge while the scenery behind it keeps its colours. The clear colour also keeps palette index zero. Spritr draws screen-space layers after the world when lighting is enabled. With lighting off, normal layer insertion order applies. Put captions last for both cases.

**Try it.** Move **Lantern x** from 104 to 200. Switch to **Palette matched** to compare stepped shading against rounded RGB channels. Then set the light’s `shadows` to `false` in the exercise source and repeat. Reduce ambient for a more alarming crossing or raise it to preserve the shape of the route in the dark.

## Light the workshop trail

In `demo/lantern-workshop/shot.ts`, add this under `// Finish`, just above `scene.draw()`. The foreground trail receives light. The sky, far and near ridges, and forest remain unlit.

<!-- workshop: after demo/lantern-workshop/shot.ts | // Finish -->
```ts
    scene.setLighting({
      ambient: .30, mode: 'continuous',
      lights: [{ x: lamp.x + 3, y: 102, radius: 104, strength: .9 }],
    })
```

**Workshop checkpoint.** In `lantern-workshop.html?tiles`, compare 10.2 and 11.8 seconds. The light crosses the first pillar and illuminates the opposite side of the ground. Reload without `?tiles`. The light still falls off around the cast on the full trail image. The film uses this image route and adds two fixed point sources for the cottage and beacon.

## Common mistakes

- **The whole sky darkens.** Mark the distant world layers `lit: false` when the foreground light should leave them alone.
- **A visible wall casts no shadow.** Check the listed frame ID, layer visibility and lighting, and full scroll on both axes. Artwork transparency and collision rules are separate from the blocking cells.
- **Palette lighting still produces extra colours.** Use palette lighting together with strict blending and Pixel Perfect when you want final game pixels constrained to the palette.
