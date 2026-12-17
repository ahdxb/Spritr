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
  world.addSprite(art.hero, { x: 91, y: 88 })
  const halo = world.addImage(art.halo, { x: 81, y: 69, opacity: .85 })
  world.addSprite(art.sparks, { x: 110, y: 98, frame: 2 })
  for (const asset of Object.values(art)) asset.dispose()

  ui.range('Halo opacity', 0, 1, .05, halo.opacity, opacity => {
    halo.opacity = opacity
    scene.draw()
  })
  ui.select('Blending', [['free', 'Unrestricted'], ['strict', 'Palette matched']], value => {
    screen.settings.quantizeBlending = value === 'strict'
    scene.draw()
  })
  scene.draw()
}
