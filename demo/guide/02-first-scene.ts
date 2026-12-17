import { loadStory } from '../story-art'
import type { Exercise } from './controls'

export const run: Exercise = async (screen, ui) => {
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

  ui.range('Keeper x', 0, 220, 1, 42, draw)
  draw(42)
}
