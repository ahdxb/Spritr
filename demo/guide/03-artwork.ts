import { colours, loadStory } from '../story-art'
import type { Exercise } from './controls'
import { loadPng } from './png'

const pattern = [
  '  ee  ',
  '  88  ',
  ' 8bb8 ',
  ' 8df8 ',
  ' 8dd8 ',
  ' 8888 ',
]

export const run: Exercise = async (screen, ui) => {
  function makeLantern(glass: number) {
    return loadPng(screen, colours, 6, 6, pattern.flatMap((row, y) =>
      [...row].flatMap((c, x) => c === ' ' ? [] : [[x, y, c === 'd' ? glass : parseInt(c, 16)]])
    ))
  }
  const { stars, path, hero, ...unused } = await loadStory(screen)
  for (const asset of Object.values(unused)) asset.dispose()
  const warm = await makeLantern(13)
  const cool = await makeLantern(6)
  const swatches = await loadPng(screen, colours, 128, 6, colours.flatMap((_, ink) =>
    Array.from({ length: 42 }, (_, i) => [ink * 8 + i % 7, Math.floor(i / 7), ink])
  ))

  function draw(lantern: typeof warm) {
    screen.drawFrame(frame => {
      frame.image(stars, 0, 0)
      frame.image(path, 0, 0)
      frame.sprite(hero, 0, 78, 88)
      frame.image(lantern, 98, 100)
      frame.image(swatches, 12, 15)
    })
  }
  ui.select('Lantern glass', [['warm', 'Gold (13)'], ['cool', 'Sea green (6)']], value =>
    draw(value === 'warm' ? warm : cool))
  draw(warm)
}
