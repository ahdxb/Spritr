import type { Scene } from '../../src'
import type { loadStory } from '../story-art'

export function addScenery(scene: Scene, art: Awaited<ReturnType<typeof loadStory>>) {
  scene.addLayer({ scrollX: 0, lit: false }).addImage(art.stars, { x: 0, y: 0 })
  scene.addLayer({ scrollX: 1 / 3, lit: false }).addImage(art.far, { x: 0, y: 0 })
  scene.addLayer({ scrollX: 1 / 2, lit: false }).addImage(art.near, { x: 0, y: 0 })
  scene.addLayer({ scrollX: 0.75, lit: false }).addImage(art.wood, { x: 0, y: 0 })
}
