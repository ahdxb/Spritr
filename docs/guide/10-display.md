# 10. Retro display effects

[Previous](09-lighting.md) · [Contents](index.md) · [Next: Performance and resource management](11-performance.md)

[Setup](index.md#run-the-exercises) · [Run the exercise](http://127.0.0.1:5190/docs/guide/play.html?chapter=10) · [Complete TypeScript](../../demo/guide/10-display.ts)

Hold the short at second 46 with the beacon lit. The display treatment can change whether that light feels like a crisp pinpoint, an arcade glow or a muted handheld image. Review the bright beam, dark sea and small caption glyphs together before choosing.

![Crops of the lit beacon in Pixel Perfect, Arcade CRT and Colour Handheld. The arcade crop has a line pattern and the handheld crop has a grid and muted colours.](illustrations/10-display.png)

*Three presentations of the same frame captured at 3×. From left to right, Pixel Perfect, Arcade CRT and Colour Handheld.*

## Re-present the finished frame

The exercise uses the actual film stage to draw exactly once. Spritr applies the display style to the stored result immediately. The stage and camera remain at the same time, so changes in colour and edge appearance are easier to judge.

The reference below uses the imports and the `screen` passed to `run(screen, ui)` in [demo/guide/10-display.ts](../../demo/guide/10-display.ts). The exercise applies one of the following choices each time you use the controls.

```ts
import { loadStory } from '../story-art'
import { stage } from '../story-stage'

const draw = stage(screen, await loadStory(screen))
draw(46)
screen.setDisplay({ preset: 'arcadeCRT', glow: 0.4 })
screen.setDisplay({ preset: 'colorHandheld' })
screen.setDisplay({ preset: 'pixelPerfect' })
```

The selector offers all six presets. See the [display controls](../API.md#display-effects) for supported keys and default values. Each call takes a preset and the applicable options in the 0–1 range. Spritr scales and styles the completed game frame. The virtual caption receives the style along with the world, while HTML controls and the bars outside the picture keep their appearance. At 1× Spritr drops grid and scanline patterns. The other style adjustments still apply.

**Try it.** Switch between **Arcade CRT**, **Colour Handheld** and **Pixel Perfect**. At 1×, compare the loss of the display grid with the colour treatment that remains. In the actual exercise, select **Arcade CRT**, then set the **Arcade CRT glow** slider to 0.2. The slider sets the `glow` argument in `demo/guide/10-display.ts`. Select Pixel Perfect to restore the frame, then return to Arcade CRT to compare again.

## Add a display comparison to your workshop

In `lantern-workshop.html`, insert these controls before the closing `</fieldset>`. They sit alongside the time slider.

<!-- workshop: before lantern-workshop.html | </fieldset> -->
```html
    <div class="row">
      <label><input id="crt" type="checkbox"> Arcade CRT</label>
      <label for="glow">CRT glow</label>
      <input id="glow" type="range" min="0" max="1" step="0.05" value="0.60" disabled>
    </div>
```

In `demo/lantern-workshop/main.ts`, add this after `const shot = await buildShot(screen)`. Style changes immediately re-present the preview frame. The time remains where you left it.

<!-- workshop: after demo/lantern-workshop/main.ts | const shot = await buildShot(screen) -->
```ts
    const crt = document.querySelector<HTMLInputElement>('#crt')!
    const glow = document.querySelector<HTMLInputElement>('#glow')!
    function present() {
      glow.disabled = !crt.checked
      screen.setDisplay(crt.checked
        ? { preset: 'arcadeCRT', glow: glow.valueAsNumber }
        : { preset: 'pixelPerfect' })
    }
    crt.onchange = present
    glow.oninput = present
```

**Workshop checkpoint.** Hold the workshop at second 23 and switch on **Arcade CRT**. Lower the glow and compare the keeper’s outline against the bridge. Switch it off before judging any alignment on the virtual grid.

## Common mistakes

- **The style rejects a setting.** Use the keys for that preset. A `grid` belongs to the handheld styles and `scanlines` to the CRT or monitor styles. Each call starts from the selected preset’s defaults.
- **The game looks blurry in Pixel Perfect.** Give the canvas a stable CSS size and pixelated image rendering. Use Pixel Perfect for a 1× versus integer-enlarged pixel comparison.
- **A monochrome preset makes a signal hard to see.** Give the signal stronger brightness contrast or timing that reads without relying on hue. Use a colour preset if hue carries the narrative.
