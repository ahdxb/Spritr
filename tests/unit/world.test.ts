import { expect, test } from 'vitest'
import { drawing } from '../../src/drawing'
import { createScene } from '../../src/scene'

function raster(width: number, colors: (number | null)[]) {
  return {
    width, height: colors.length / width,
    data: new Uint8ClampedArray(colors.flatMap(c => c === null ? [0, 0, 0, 0] : [c >> 16, c >> 8 & 255, c & 255, 255])),
  } as ImageData
}

test.each(['nearest', 'floor'] as const)('tilemap matches sprites and keeps fixed text with %s', mode => {
  const screen = drawing(6, 4, [0, 1, 2, 3])
  screen.settings.pixelRounding = mode
  const sheet = screen.register('sheet', raster(6, [1, 2, null, 3, 2, 3, 3, 2, 3, 1, 2, 3]), {
    frameWidth: 2, frameHeight: 2,
  })
  const font = screen.register('font', raster(1, [3]), { frameWidth: 1, frameHeight: 1 }, 'S')
  let frame: number[] = []
  const scene = createScene(screen, fn => { frame = [...screen.compose(fn)] })
  const distant = scene.addLayer({ scrollX: .5, scrollY: .25 })
  distant.addSprite(sheet, { frame: 2, x: 0, y: 2 })
  const terrain = scene.addLayer()
  const tiles = [0, 1, -1, 2, 1, 0, 2, 1]
  const map = terrain.addTilemap(sheet, { columns: 4, rows: 2, tiles }, { x: 0, y: 0, opacity: .75 })
  scene.addLayer({ space: 'screen', scrollX: 22 }).addText(font, 'S', { x: 0, y: 0 })
  for (const cameraX of [-8, -.51, -.5, -.49, 0, 1.49, 1.5, 1.51, 2, 8]) {
    const cameraY = -.6
    Object.assign(scene.camera, { x: cameraX, y: cameraY })
    scene.draw()
    const expected = screen.compose(d => {
      d.sprite(sheet, 2, -cameraX * .5, 2 - cameraY * .25)
      tiles.forEach((id, i) => {
        if (id !== -1) d.sprite(sheet, id, i % 4 * 2 - cameraX, Math.floor(i / 4) * 2 - cameraY, { opacity: .75 })
      })
      d.text(font, 'S', 0, 0)
    })
    expect(frame).toEqual([...expected])
    expect(frame[0]).toBe(3)
  }
  expect(map.tilesDrawn).toBe(0)
})

test('only overlapping cells are drawn as the finite grid grows', () => {
  const screen = drawing(16, 12, [0, 1])
  const scene = createScene(screen, fn => { screen.compose(fn) })
  const layer = scene.addLayer()
  const sheet = screen.register('sheet', raster(4, Array(16).fill(1)), { frameWidth: 4, frameHeight: 4 })
  for (const size of [16, 128, 1024]) {
    const map = layer.addTilemap(sheet, { columns: size, rows: size, tiles: new Uint8Array(size ** 2) }, { x: 0, y: 0 })
    scene.camera.x = scene.camera.y = 5.4
    scene.draw()
    expect(map.tilesDrawn).toBe(20)
    map.remove()
  }
})

test('tilemaps validate, copy data, retain assets and honour visibility and removal', () => {
  const screen = drawing(1, 1, [0, 1])
  const sheet = screen.register('sheet', raster(1, [1]))
  let pixel = 0
  const scene = createScene(screen, fn => { pixel = screen.compose(fn)[0] })
  const layer = scene.addLayer()
  expect(() => scene.addLayer({ scrollX: Infinity })).toThrow('scroll')
  for (const tiles of [[], [1], [-2], [.5]]) {
    expect(() => layer.addTilemap(sheet, { columns: 1, rows: 1, tiles }, { x: 0, y: 0 })).toThrow()
  }
  const tiles = [0]
  const map = layer.addTilemap(sheet, { columns: 1, rows: 1, tiles }, { x: 0, y: 0 })
  tiles[0] = -1
  sheet.dispose()
  scene.draw()
  expect(pixel).toBe(1)
  map.visible = false
  scene.draw()
  expect(pixel).toBe(0)
  map.visible = true
  layer.remove()
  scene.draw()
  expect(pixel).toBe(0)
})
