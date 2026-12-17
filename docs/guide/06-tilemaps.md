# 6. Building worlds with tilemaps

[Previous](05-parallax.md) · [Contents](index.md) · [Next: Transparency and colour blending](07-blending.md)

[Setup](index.md#run-the-exercises) · [Run the exercise](http://127.0.0.1:5190/docs/guide/play.html?chapter=6) · [Complete TypeScript](../../demo/guide/06-tilemaps.ts)

Lay out a repeatable route for rehearsing the bridge crossing. The film’s finished trail is a hand-directed composition generated as one wide image. This rehearsal cuts reusable cells from that same artwork and builds a tilemap. The keeper, moon, ridges, forest and 16-colour palette are the film’s own.

![Lantern Pass at the first masonry wall and near the far map edge where the tiled trail ends against the sea.](illustrations/06-tilemaps.png)

*At camera x = 0, the foreground fills the width. At x = 1,500, only the final 36 virtual pixels of the tilemap are in view. The ridges and forest are separate film images and reach their edges at different camera positions.*

## Lay out rows of frame IDs

A map has a width and height in cells. Supply one sheet frame ID per cell, left to right across each row, then top to bottom. The 16×16 atlas comes from four crops of the film’s trail in the [artwork loader](../../demo/story-art.ts). The atlas uses the same `colours` palette as the cottage and keeper. Frame 0 is the path surface and −1 leaves a cell empty. The [exercise map](../../demo/guide/trail-map.ts) places cells into a 96×9 grid.

```ts
// From demo/guide/06-tilemaps.ts, after creating the display and layers.
const path = ground.addTilemap(sheet, trailMap, { x: 0, y: 0 })
sheet.dispose()
scene.camera.x = 1500
scene.draw()
console.log(path.tilesDrawn)
```

A full 96×9 map with 16-pixel cells covers 1,536×144 game pixels. The near ridge is 736 pixels wide and scrolls at 1/2. At camera x = 1,500 it has passed out of view. The 576-pixel far ridge scrolls at 1/3, so only its final 76 pixels remain visible. The sky and sea stay fixed underneath them. The film stops its camera at x = 960, inside the range those images were designed to cover. Spritr culls cells outside the visible rectangle and reports how many nonempty cells it submitted. It snaps the origin of the projected map, then lays out adjacent cells from that origin with exact integer spacing. A fractional camera can move the whole map without opening gaps between its tiles.

**Try it.** Bring **Camera x** to the far right and watch the count fall. Then change the wall-column rule in `demo/guide/trail-map.ts` from `x % 16 === 9` to `x % 16 === 6`. Compare how the gap between the first wall and the start changes the timing of a lantern reveal. The same terrain also appears in chapter 9’s light-and-wall rehearsal.

## Add a tiled route to the workshop

Create `demo/lantern-workshop/trail.ts`. It defines an alternate route with short stone walls and a bridge across open water. Reuse path, soil, bridge and masonry cells along the route. The original trail image remains available when composing the film.

<!-- workshop: create demo/lantern-workshop/trail.ts -->
```ts
import type { Scene } from '../../src'
import { loadTrailTiles, trailTile } from '../story-art'

export async function addTiledTrail(
  screen: Parameters<typeof loadTrailTiles>[0], ground: ReturnType<Scene['addLayer']>,
) {
  const columns = 96
  const rows = 9
  const tiles = Array.from({ length: columns * rows }, (_, i) => {
    const x = i % columns
    const y = Math.floor(i / columns)
    const bridge = x >= 23 && x < 41
    if (y === 7) return bridge ? trailTile.bridge : trailTile.path
    if (y === 8) return bridge ? -1 : trailTile.soil
    if (y >= 5 && x % 16 === 9) return trailTile.stone
    return -1
  })
  const sheet = await loadTrailTiles(screen)
  try {
    return ground.addTilemap(sheet, { columns, rows, tiles, solidTiles: [trailTile.stone] }, { x: 0, y: 0 })
  } finally {
    sheet.dispose()
  }
}
```

In `demo/lantern-workshop/shot.ts`, insert the import above `buildShot`.

<!-- workshop: before demo/lantern-workshop/shot.ts | export async function buildShot -->
```ts
import { addTiledTrail } from './trail'

```

Replace the line `ground.addImage(art.path, { x: 0, y: 0 })` with this conditional. Leave the other scenery in place.

<!-- workshop: line demo/lantern-workshop/shot.ts | ground.addImage(art.path -->
```ts
  const tiled = new URLSearchParams(location.search).has('tiles')
  if (tiled) await addTiledTrail(screen, ground)
  else ground.addImage(art.path, { x: 0, y: 0 })
```

**Workshop checkpoint.** Open `lantern-workshop.html?tiles` at second 18. The repeated crossing tiles move with the camera while the lower row gives way to sea under the bridge. Reload without the flag to see the composed trail and its support posts. The tiled mode comes back for the shadow exercise in chapter 9.

## Common mistakes

- **Frame zero keeps filling open space.** Use −1 for empty cells. Confirm the total array length is exactly columns × rows.
- **Editing the original array leaves the world looking the same.** Spritr copies map data on creation. Remove the old map and add one with the new data, or reload the example.
- **Walking beyond the end reveals empty space.** Set camera bounds in story or game code if the route should always fill the screen. Map edges are finite and open. Collision and route design belong to the game.
