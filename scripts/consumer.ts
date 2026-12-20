// Compiled beside the extracted browser module by release.mjs.
import {
  Spritr,
  primitives,
  addPrimitives,
  measureText,
  wrapText,
  setTile,
  type Screen,
  type Scene,
} from './spritr.js'

const screen: Screen = await Spritr.create(document.createElement('canvas'), {
  virtualWidth: 320,
  virtualHeight: 180,
  colorDepth: 4,
  palette: 'default',
})
// v2.0.0's inferred screen was also assignable to generic object records.
screen satisfies Record<string, unknown>
const image = await screen.loadImage('bay.png')
screen.drawFrame(draw => {
  draw.image(image, 0, 0)
  primitives(draw).rect(0, 0, 320, 180, 15)
})
const scene: Scene = screen.createScene()
const layer = scene.addLayer({ scrollX: 0.5 })
layer.addImage(image, { x: 1, y: 2 })
// @ts-expect-error A sprite requires a sheet, even when the image is a valid PNG.
layer.addSprite(image, { x: 1, y: 2 })
const sheet = await screen.loadSpriteSheet('boats.png', { frameWidth: 24, frameHeight: 24 })
const map = layer.addTilemap(sheet, { columns: 1, rows: 1, tiles: [0] }, { x: 0, y: 0 })
setTile(map, 0, 0, -1)
const font = await screen.loadBitmapFont('font.json')
const { width } = measureText(font, wrapText(font, 'SUNSET BAY', 60))
const boat = layer.addSprite(sheet, { x: width, y: 24, anchorX: 12, anchorY: 24, remap: { 1: 2 } })
boat.remap = { 2: 3 }
addPrimitives(layer, { x: 0, y: 0 }).line(0, 0, 10, 0, 15)
scene.update(1 / 60)
scene.draw()
screen.dispose()
