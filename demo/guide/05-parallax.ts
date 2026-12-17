import { loadStory } from '../story-art'
import type { Exercise } from './controls'

export const run: Exercise = async (screen, ui) => {
  const art = await loadStory(screen)
  const scene = screen.createScene()
  const skyFactor = 0, farFactor = 1 / 3, groundFactor = 1
  const nearFactors = [1 / 2, .6]
  scene.addLayer({ scrollX: skyFactor }).addImage(art.stars, { x: 0, y: 0 })
  scene.addLayer({ scrollX: farFactor }).addImage(art.far, { x: 0, y: 0 })
  const ridges = nearFactors.map(scrollX => {
    const layer = scene.addLayer({ scrollX })
    layer.addImage(art.near, { x: 0, y: 0 })
    return layer
  })
  let near = 0
  const ground = scene.addLayer({ scrollX: groundFactor })
  ground.addImage(art.path, { x: 0, y: 0 })
  const keeper = ground.addSprite(art.hero, { x: 92, y: 88 })
  scene.addLayer({ space: 'screen' }).addText(art.text, 'I RAN FOR THE BEACON.', { x: 12, y: 15 })
  for (const asset of Object.values(art)) asset.dispose()

  function draw(x: number) {
    scene.camera.x = x
    keeper.x = x * groundFactor + 92
    ridges.forEach((ridge, i) => { ridge.visible = i === near })
    scene.draw()
    const factors = [skyFactor, farFactor, nearFactors[near], groundFactor]
    offsets.value = factors.map(factor => (x * factor).toFixed(2)).join(' / ') + ' px before snapping'
  }

  const camera = ui.range('Camera x', 0, 300, .1, 0, draw)
  ui.select('Rounding', [['nearest', 'Nearest'], ['floor', 'Floor']], mode => {
    screen.settings.pixelRounding = mode
    draw(camera.valueAsNumber)
  })
  const nearOptions = nearFactors.map((factor, i) => [String(i), factor.toFixed(2)] as const)
  ui.select('Near ridge factor', nearOptions, choice => {
    near = Number(choice)
    draw(camera.valueAsNumber)
  })
  const offsets = ui.output()
  draw(0)
}
