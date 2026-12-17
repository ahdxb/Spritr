import { loadStory } from '../story-art'
import type { Exercise } from './controls'

export const run: Exercise = async (screen, ui) => {
  const art = await loadStory(screen)
  const scene = screen.createScene()
  const scenery = scene.addLayer()
  scenery.addImage(art.stars, { x: 0, y: 0 })
  scenery.addImage(art.far, { x: 0, y: 0 })
  scenery.addImage(art.near, { x: 0, y: 0 })
  scenery.addImage(art.path, { x: 0, y: 0 })
  const cast = scene.addLayer()
  cast.addSprite(art.hero, { x: 80, y: 88 })
  const caption = scene.addLayer({ space: 'screen' })
  caption.addText(art.text, 'I RAN FOR THE BEACON.', { x: 12, y: 15 })
  for (const asset of Object.values(art)) asset.dispose()

  const remove = ui.button('Remove keeper', () => {
    cast.remove()
    remove.disabled = true
    scene.draw()
  })
  const release = ui.button('Release scene', () => {
    scene.dispose()
    remove.disabled = release.disabled = true
    readout.value = 'Scene released. The last frame is still on screen.'
  })
  const readout = ui.output()
  scene.draw()
  readout.value = 'Scene drawn after releasing the original asset handles.'
}
