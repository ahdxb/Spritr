import { colours } from '../story-art'
import type { Exercise } from './controls'
import { loadPng } from './png'

export const run: Exercise = async (screen, ui) => {
  const star = await loadPng(screen, colours, 3, 3, [
    [1, 0, 13], [0, 1, 13], [1, 1, 15], [2, 1, 13], [1, 2, 13],
  ])
  let x = 126.5
  let visible = true
  function draw() {
    screen.drawFrame(frame => {
      if (visible) frame.image(star, x, 70)
    })
  }
  ui.range('Star x', 124, 132, .25, x, n => { x = n; draw() })
  ui.select('Rounding', [['nearest', 'Nearest'], ['floor', 'Floor']], mode => {
    screen.settings.pixelRounding = mode
    draw()
  })
  const toggle = ui.button('Clear screen', () => {
    visible = !visible
    toggle.textContent = visible ? 'Clear screen' : 'Show star'
    draw()
  })
  draw()
}
