# 11. Performance and resource management

[Previous](10-display.md) · [Contents](index.md) · [Next: Building Lantern Pass from scratch](12-lantern-pass.md)

[Setup](index.md#run-the-exercises) · [Run the exercise](http://127.0.0.1:5190/docs/guide/play.html?chapter=11) · [Complete TypeScript](../../demo/guide/11-resources.ts)

Load the cottage, landscape and keeper once. Give the cast its own layer so a shot can end and release everything it owns together. A retained node holds a reference to its asset. Spritr also keeps the most recently presented virtual frame for redisplay.

![Two frames of the path and caption. The first contains the keeper and the second shows the same path after the cast layer has been removed.](illustrations/11-resources.png)

*The scene draws on the left after its original asset handles are released. The right frame shows the keeper removed and remains visible after releasing the scene.*

## Manage three lifetimes

The example loads `art` once using the [story loader](../../demo/story-art.ts). It adds scenery, a cast layer and a caption, drops the original handles and draws with the scene’s references. Here is the smaller form with just the keeper.

This reduced reference starts with the display created and `loadStory` imported from `../story-art`, as in [demo/guide/11-resources.ts](../../demo/guide/11-resources.ts). The first draw and the two teardown operations happen on separate events in the browser exercise.

```ts
const art = await loadStory(screen)
const scene = screen.createScene()
const cast = scene.addLayer()
cast.addSprite(art.hero, { x: 80, y: 88 })
for (const asset of Object.values(art)) asset.dispose()
scene.draw()

cast.remove()
scene.draw()
scene.dispose()
// At page teardown, after stopping the animation loop:
screen.dispose()
```

Remove items or layers when their work is finished. Dispose the scene for a complete shot teardown. Dispose the display after cancelling animation and releasing player listeners. The example player calls `screen.dispose()` on page exit. Spritr frees the GPU resources, canvas ownership and resize observation with the display. Scene disposal leaves the last uploaded frame available while the display is active.

## Find the expensive part of a shot

- Keep PNG encoding and loading outside the render loop. Reuse the same sheet across sprites. If a game loads only a subset of the artwork, give it a loader for that subset. The tutorial uses a shared story bundle for convenience.
- Reuse scene objects and mutate their coordinates, opacity and frame. In the film, the 100 firefly sprites are allocated once and updated from story time. Emitters similarly have a fixed-capacity pool.
- Use the map’s `tilesDrawn` and an emitter’s `count` to understand live work. Compare lighting off and on at the same timestamp and scene layout. Test at the intended virtual resolution and presentation size. A CPU measurement of `scene.draw()` includes composition and command submission, with GPU work still asynchronous.
- At 60 Hz the whole frame budget is about 16.7 ms. It includes browser work and the rest of your game. The [lighting measurements](../TEST-HISTORY.md#lighting-cost) record CPU comparisons on one Mac at 256×144. Measure on target devices before setting a scene budget.

**Try it.** Remove the keeper, then release the scene. Resize the window. The same last frame returns at the new integer scale because the display still owns it. Reload the chapter to recreate the scene and its cast.

## Give the workshop one clear lifetime

In `demo/lantern-workshop/shot.ts`, release the original handles under `// Ownership`, after every item has taken its reference. The workshop allocates all stage objects up front. In a retained scene those objects can still draw after the originals are released.

<!-- workshop: after demo/lantern-workshop/shot.ts | // Ownership -->
```ts
  for (const asset of Object.values(art)) asset.dispose()
```

Replace `return { draw }` in the same file with a return value that can release the scene explicitly.

<!-- workshop: line demo/lantern-workshop/shot.ts | return { draw } -->
```ts
  return { draw, dispose: () => scene.dispose() }
```

In `demo/lantern-workshop/main.ts`, insert this just before `// Ready`. The startup code from chapter 1 calls `disconnect()` before releasing the screen. The current preview uses input events. In chapter 12 its cleanup will also cancel an animation request.

<!-- workshop: before demo/lantern-workshop/main.ts | // Ready -->
```ts
    disconnect = () => {
      time.oninput = null
      crt.onchange = null
      glow.oninput = null
      shot.dispose()
    }
```

**Workshop checkpoint.** Reload and scrub across 10, 23 and 42 seconds. The scene still draws even though the loader’s references are already gone. Follow a link away from the workshop and return. The display has one owner for the new page, while a page restored by the browser’s back-forward cache keeps its existing owner.

## Common mistakes

- **The next draw fails after releasing an asset.** Direct drawing needs a live handle each time. Add retained objects before dropping the caller’s handles when using a retained scene.
- **Hiding a plume leaves its update work active.** Hidden emitters still advance. Stop or remove them according to whether you want existing particles to age out or release immediately.
- **The animation loop throws after leaving the page.** Stop scheduling frames before disposing the screen. Give listeners and clocks the same lifetime as the scene that uses them.
