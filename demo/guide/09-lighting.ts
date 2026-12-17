import { loadStory, loadTrailTiles } from '../story-art'
import type { Exercise } from './controls'
import { addScenery } from './story-scenery'
import { trailMap } from './trail-map'

export const run: Exercise = async (screen, ui) => {
  const [art, sheet] = await Promise.all([loadStory(screen), loadTrailTiles(screen)])
  const scene = screen.createScene()
  addScenery(scene, art)
  scene.addLayer().addTilemap(sheet, trailMap, { x: 0, y: 0 })
  const cast = scene.addLayer({ lit: false })
  const keeper = cast.addSprite(art.hero, { x: 0, y: 88 })
  const lamp = cast.addSprite(art.sparks, { x: 0, y: 101, frame: 2 })
  scene.addLayer({ space: 'screen' }).addText(art.text, 'I RAN FOR THE BEACON.', { x: 12, y: 15 })
  for (const asset of Object.values(art)) asset.dispose()
  sheet.dispose()

  let x = 104
  let mode: 'continuous' | 'palette' | 'off' = 'continuous'
  function draw() {
    keeper.x = x - 22
    lamp.x = x - 3
    scene.setLighting(mode === 'off' ? undefined : {
      ambient: .30, mode,
      lights: [{ x, y: 102, radius: 104, strength: .9 }],
    })
    scene.draw()
  }

  ui.range('Lantern x', 60, 228, 1, x, value => { x = value; draw() })
  ui.select('Lighting', [['continuous', 'Continuous'], ['palette', 'Palette matched'], ['off', 'Off']], value => {
    mode = value
    draw()
  })
  draw()
}
