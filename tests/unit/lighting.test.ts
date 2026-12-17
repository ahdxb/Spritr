import { expect, test } from 'vitest'
import { drawing } from '../../src/drawing'
import { lightSampler, resolveLighting, shadowGrid } from '../../src/lighting'
import { createScene } from '../../src/scene'

const gray = (n: number) => 0x1000000 | n * 0x10101
const image = (width: number, height: number) => ({
  width, height, data: new Uint8ClampedArray(width * height * 4).fill(255),
}) as ImageData

function world() {
  const screen = drawing(12, 8, [0, 0x555555, 0xaaaaaa, 0xffffff])
  const backdrop = screen.register('image', image(12, 8))
  const wall = screen.register('sheet', image(2, 2))
  const font = screen.register('font', image(1, 1), { frameWidth: 1, frameHeight: 1 }, 'S')
  let frame: Uint32Array
  const scene = createScene(screen, fn => { frame = screen.compose(fn).slice() })
  scene.addLayer({ space: 'screen' }).addText(font, 'S', { x: 4, y: 3 })
  scene.addLayer({ scrollX: 0, scrollY: 0 }).addImage(backdrop, { x: 0, y: 0 })
  const layer = scene.addLayer()
  const tilemap = layer.addTilemap(wall, { columns: 1, rows: 1, tiles: [0], solidTiles: [0] }, { x: 4, y: 2 })
  return {
    scene, tilemap, layer, wall, screen,
    at(x: number, y: number) { return frame[y * 12 + x] },
    draw() { scene.draw(); return frame },
  }
}

test('hard shadows on both sides of a wall corner and past the edge of the map', () => {
  const { scene, draw, at, tilemap } = world()
  scene.setLighting({ ambient: 0, mode: 'continuous', lights: [{ x: 1, y: 1, radius: 20 }] })
  draw()
  expect(at(4, 2)).toBeGreaterThan(gray(0)) // target lies on the wall
  expect(at(8, 3)).toBe(gray(0)) // wall blocks the ray
  expect(at(11, 2)).toBeGreaterThan(gray(0)) // ray clears the upper corner
  expect(at(6, 7)).toBeGreaterThan(gray(0)) // ray clears the lower corner
  expect(at(10, 2)).toBe(gray(0)) // ray grazes the exact upper corner
  expect(at(4, 3)).toBe(3) // screen text is drawn after shading
  tilemap.visible = false
  draw()
  expect(at(8, 3)).toBeGreaterThan(gray(0))
})

test.each(['nearest', 'floor'] as const)('shadow, wall and light share the camera snap with %s', rounding => {
  const { scene, tilemap, screen, draw, at } = world()
  screen.settings.pixelRounding = rounding
  scene.setLighting({ ambient: 0, mode: 'continuous', lights: [{ x: 1, y: 1, radius: 20 }] })
  draw()
  const before = at(8, 3)
  scene.camera.x = 1.4
  draw()
  const offset = rounding === 'nearest' ? 1 : 2
  expect(at(8 - offset, 3)).toBe(before)
  tilemap.x = 11
  draw()
  expect(at(8 - offset, 3)).toBeGreaterThan(before)
})

test('falloff, additive cap, matching policy and exact lighting-off output', () => {
  const { scene, draw, at } = world()
  const original = draw()
  const light = { x: 2, y: 0, radius: 4, strength: .8, shadows: false }
  scene.setLighting({ ambient: .1, lights: [light, light], mode: 'continuous' })
  draw()
  expect(at(2, 0)).toBe(3)
  expect(at(4, 0)).toBe(gray(230))
  expect(at(7, 0)).toBe(gray(26))
  scene.setLighting({ ambient: .1, lights: [light, light] })
  expect(draw().every(pixel => pixel < 4)).toBe(true)
  expect(at(4, 0)).toBe(3)
  expect(at(7, 0)).toBe(0)
  expect(() => scene.setLighting({ lights: [{ ...light, radius: 1025 }] })).toThrow(RangeError)
  expect(at(7, 0)).toBe(0)
  scene.setLighting()
  expect(draw()).toEqual(original)
})

test('disabled lighting restores the original interleaved layer order', () => {
  const store = drawing(1, 1, [0, 0xffffff])
  const white = store.register('image', image(1, 1))
  const black = store.register('image', {
    width: 1, height: 1, data: new Uint8ClampedArray([0, 0, 0, 255]),
  } as ImageData)
  let pixel = 0
  const scene = createScene(store, fn => { pixel = store.compose(fn)[0] })
  scene.addLayer({ space: 'screen' }).addImage(white, { x: 0, y: 0 })
  scene.addLayer().addImage(black, { x: 0, y: 0 })
  scene.draw()
  expect(pixel).toBe(0)
  scene.setLighting({ ambient: 1 })
  scene.draw()
  expect(pixel).toBe(1)
  scene.setLighting()
  scene.draw()
  expect(pixel).toBe(0)
})

test('only lit layers require full scroll for solid tiles', () => {
  const { scene, wall } = world()
  const map = { columns: 1, rows: 1, tiles: [0], solidTiles: [0] }
  for (const layer of [scene.addLayer({ space: 'screen' }), scene.addLayer({ space: 'screen', lit: true }),
    scene.addLayer({ space: 'screen', lit: false }), scene.addLayer({ scrollX: .5, lit: false })]) {
    expect(layer.lit).toBe(false)
    expect(() => layer.addTilemap(wall, map, { x: 0, y: 0 })).not.toThrow()
  }
  expect(() => scene.addLayer({ scrollX: .5 }).addTilemap(wall, map, { x: 0, y: 0 })).toThrow()
})

test('shading a lit source preserves the clear colour with or without an unlit layer', () => {
  const store = drawing(3, 1, [0xffffff, 0])
  const dot = store.register('image', image(1, 1))
  let frame: number[] = []
  const scene = createScene(store, fn => { frame = [...store.compose(fn)] })
  scene.addLayer().addImage(dot, { x: 1, y: 0, opacity: .5 })
  scene.setLighting({ mode: 'continuous', ambient: 0 })
  scene.draw()
  expect(frame).toEqual([0, gray(127), 0])
  const empty = scene.addLayer({ lit: false })
  scene.draw()
  expect(frame).toEqual([0, gray(127), 0])
  empty.visible = false
  scene.draw()
  expect(frame).toEqual([0, gray(127), 0])
})

test('unlit scenery keeps its colour beneath translucent lit pixels and respects layer order', () => {
  const store = drawing(3, 1, [0, 0xffffff])
  const sky = store.register('image', image(3, 1))
  const dot = store.register('image', image(1, 1))
  let pixels: number[] = []
  const scene = createScene(store, fn => { pixels = [...store.compose(fn)] })
  const distant = scene.addLayer({ lit: false, scrollX: .5 })
  distant.addImage(sky, { x: 1, y: 0 })
  scene.camera.x = 2
  const world = scene.addLayer()
  world.addImage(dot, { x: 3, y: 0, opacity: .5 })
  world.addImage(dot, { x: 4, y: 0 })
  scene.setLighting({ mode: 'continuous', ambient: 0 })
  scene.draw()
  expect(pixels).toEqual([1, gray(127), gray(0)])
  scene.setLighting({ mode: 'palette', ambient: 0 })
  store.settings.quantizeBlending = true
  scene.draw()
  expect(pixels).toEqual([1, 0, 0])
  distant.bringToFront()
  scene.draw()
  expect(pixels).toEqual([1, 1, 1])
})

test('only lit visible walls cast shadows, including walls added after the receiver', () => {
  const { scene, wall, tilemap, draw, at } = world()
  const scenery = scene.addLayer({ lit: false })
  scenery.addTilemap(wall, { columns: 1, rows: 1, tiles: [0], solidTiles: [0] }, { x: 4, y: 2 })
  scene.setLighting({ ambient: 0, mode: 'continuous', lights: [{ x: 1, y: 1, radius: 20 }] })
  draw()
  expect(at(4, 2)).toBe(3)
  expect(at(8, 3)).toBe(gray(0))
  tilemap.visible = false
  draw()
  expect(at(8, 3)).toBeGreaterThan(gray(0))
})

test('sparse and grid shadow paths agree at corners, edges and endpoint cells', () => {
  const columns = 11, rows = 7
  const cells = new Int32Array(columns * rows).fill(-1)
  for (const at of [0, 10, 12, 26, 37, 41, 48, 66, 76]) cells[at] = 0
  const solid = new Set([0])
  expect(shadowGrid({ columns, rows, cells: new Int32Array(cells.length).fill(-1) }, solid)).toBeUndefined()
  const grid = shadowGrid({ columns, rows, cells }, solid)!
  const sparse = { ...grid, x: -3, y: 1, w: 2, h: 3 }
  const dense = { ...sparse, sparse: undefined }
  for (const lightX of [-4, 0, 1, 7, 15, 19]) {
    for (const lightY of [-1, 1, 8, 22]) {
      const light = resolveLighting({ lights: [{ x: lightX, y: lightY, radius: 40 }] })
      const sparseSample = lightSampler(21, 23, light, [sparse], n => n)
      const denseSample = lightSampler(21, 23, light, [dense], n => n)
      for (let y = 0; y < 23; y++) for (let x = 0; x < 21; x++)
        expect(sparseSample(x, y)).toBe(denseSample(x, y))
    }
  }
})
