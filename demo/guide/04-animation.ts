import { loadStory } from '../story-art'
import type { Exercise } from './controls'

export const run: Exercise = async (screen, ui) => {
  const art = await loadStory(screen)
  const scene = screen.createScene()
  const world = scene.addLayer()
  world.addImage(art.stars, { x: 0, y: 0 })
  world.addImage(art.far, { x: 0, y: 0 })
  world.addImage(art.near, { x: 0, y: 0 })
  world.addImage(art.path, { x: 0, y: 0 })
  const keeper = world.addSprite(art.hero, { x: 80, y: 88 })
  keeper.addAnimation('walk', { frames: [1, 2, 3, 4, 5], fps: 10, loop: true })
  keeper.addAnimation('slow', { frames: [1, 2, 3, 4, 5], fps: 5, loop: true })
  for (const asset of Object.values(art)) asset.dispose()

  let mode = 'walk'
  let time = 0
  function draw() {
    keeper.play(mode, true)
    scene.update(time)
    keeper.x = 80 + 30 * time
    scene.draw()
    readout.value = 'Frame ' + keeper.frame
  }

  ui.range('Walk time (seconds)', 0, 2, .05, time, seconds => { time = seconds; draw() })
  ui.select('Walk cycle', [['walk', '10 frames/s'], ['slow', '5 frames/s']], cycle => { mode = cycle; draw() })
  const readout = ui.output()
  draw()
}
