import { loadStory, loadTrailTiles } from '../story-art'
import type { Exercise } from './controls'
import { addScenery } from './story-scenery'
import { trailMap } from './trail-map'

export const run: Exercise = async (screen, ui) => {
  const [art, sheet] = await Promise.all([loadStory(screen), loadTrailTiles(screen)])
  const scene = screen.createScene()
  addScenery(scene, art)
  const ground = scene.addLayer()
  const path = ground.addTilemap(sheet, trailMap, { x: 0, y: 0 })
  ground.addSprite(art.hero, { x: 85, y: 88 })
  for (const asset of Object.values(art)) asset.dispose()
  sheet.dispose()

  function draw(x: number) {
    scene.camera.x = x
    scene.draw()
    count.value = path.tilesDrawn + ' terrain cells drawn'
  }
  ui.range('Camera x', 0, 1500, .1, 0, draw)
  const count = ui.output()
  draw(0)
}
