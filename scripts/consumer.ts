// Compiled beside the extracted browser module by release.mjs.
import { Spritr, type Screen, type Scene } from './spritr.js'

const screen: Screen = await Spritr.create(document.createElement('canvas'), {
  virtualWidth: 320,
  virtualHeight: 180,
  colorDepth: 4,
  palette: 'default',
})
// v2.0.0's inferred screen was also assignable to generic object records.
screen satisfies Record<string, unknown>
const image = await screen.loadImage('bay.png')
screen.drawFrame(draw => draw.image(image, 0, 0))
const scene: Scene = screen.createScene()
const layer = scene.addLayer({ scrollX: 0.5 })
layer.addImage(image, { x: 1, y: 2 })
// @ts-expect-error A sprite requires a sheet, even when the image is a valid PNG.
layer.addSprite(image, { x: 1, y: 2 })
scene.update(1 / 60)
scene.draw()
screen.dispose()
