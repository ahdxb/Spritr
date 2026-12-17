import { loadStory } from '../story-art'
import type { Exercise } from './controls'
import { addScenery } from './story-scenery'

export const run: Exercise = async (screen, ui) => {
  const art = await loadStory(screen)
  const scene = screen.createScene()
  addScenery(scene, art)
  const ground = scene.addLayer()
  ground.addImage(art.path, { x: 0, y: 0 })
  ground.addSprite(art.hero, { x: 93, y: 88 })
  ground.addSprite(art.sparks, { x: 110, y: 101, frame: 2 })
  const air = scene.addLayer()
  const smoke = air.addEmitter(art.sparks, {
    x: 7, y: 57, frame: 4, capacity: 128, rate: 36, lifetime: 2.6,
    velocityX: 10, velocityY: -18, spreadX: 8, spreadY: 6, seed: 581,
  })
  const sparks = air.addEmitter(art.sparks, {
    x: 109, y: 91, capacity: 96, lifetime: .65,
    velocityY: -18, spreadX: 45, spreadY: 40, seed: 37,
  })
  for (const asset of Object.values(art)) asset.dispose()

  function draw() {
    scene.draw()
    count.value = smoke.count + ' smoke · ' + sparks.count + ' sparks'
  }
  function step() {
    for (let i = 0; i < 30; i++) scene.update(1 / 60)
    draw()
  }
  ui.button('Advance 0.5 s', step)
  ui.button('Catch star', () => { sparks.burst(32); draw() })
  const emit = ui.button('Stop smoke', () => {
    if (smoke.emitting) smoke.stop()
    else smoke.start()
    emit.textContent = smoke.emitting ? 'Stop smoke' : 'Start smoke'
  })
  ui.button('Clear particles', () => { smoke.clear(); sparks.clear(); draw() })
  const count = ui.output()
  smoke.start()
  step()
  step()
}
