import { test, expect, vi } from 'vitest'
import { drawing, measureText, wrapText } from '../../src/drawing'
import { createScene, setTile } from '../../src/scene'
import { virtualPoint } from '../../demo/virtual-point'
import { fit } from '../../src/viewport'

const store = () => drawing(40, 32, [0, 1])
const white = (width: number, height: number) => ({
  width,
  height,
  data: new Uint8ClampedArray(
    Array(width * height)
      .fill([0, 0, 1, 255])
      .flat()
  ),
})
const cell = { frameWidth: 1, frameHeight: 1 }
const grid = { columns: 1, rows: 1, tiles: [0] }

test('invalid placements never retain assets', () => {
  const s = store()
  const layer = createScene(s, draw => s.compose(draw)).addLayer()
  const image = s.register('image', white(1, 1))
  const sheet = s.register('sheet', white(1, 1))
  const font = s.register('font', white(1, 1), cell, 'A')
  const retain = vi.spyOn(s, 'retain')
  for (const bad of [undefined, {}, { x: 1 }, { x: NaN, y: 2 }, { x: 1, y: Infinity }]) {
    const p = bad as never
    expect(() => layer.addImage(image, p)).toThrow(/finite/)
    expect(() => layer.addText(font, 'A', p)).toThrow(/addText/)
    expect(() => layer.addSprite(sheet, p)).toThrow(/finite/)
    expect(() => layer.addEmitter(sheet, p)).toThrow(/finite/)
    expect(() => layer.addTilemap(sheet, grid, p)).toThrow(/finite/)
  }
  expect(retain).not.toHaveBeenCalled()
  layer.addText(font, 'A', { x: 0.2, y: -0.3 })
  expect(retain).toHaveBeenCalledOnce()
})

test('optional font metrics apply to both paths, including spaces and empty lines', () => {
  const s = store()
  const atlas = white(3, 1)
  atlas.data[11] = 0
  const font = s.register('font', atlas, { ...cell, advances: [3, 1, 2], lineHeight: 4 }, 'Wi ')
  const text = 'W i\niW\n'
  expect(measureText(font, text)).toEqual({ width: 6, height: 12 })
  expect(() => measureText(font, 'x')).toThrow(/glyph/)
  const direct = s.compose(d => d.text(font, text, 0.5, 0)).slice()
  expect([...direct.keys()].filter(i => direct[i])).toEqual([1, 6, 161, 162])
  const scene = createScene(s, draw => expect(s.compose(draw)).toEqual(direct))
  scene.addLayer().addText(font, text, { x: 0.5, y: 0 })
  font.dispose()
  expect(() => measureText(font, text)).toThrow(/disposed/)
  scene.draw()
  for (const options of [{ advances: [1] }, { advances: [1, -1, 2] }, { lineHeight: 0 }])
    expect(() => s.register('font', atlas, { ...cell, ...options }, 'Wi ')).toThrow(/font/)
})

test.each(['nearest', 'floor'] as const)('anchored cells share a foot position under %s', mode => {
  const s = store()
  s.settings.pixelRounding = mode
  for (const size of [16, 24]) {
    const sheet = s.register('sheet', white(size, size))
    const paint = { anchorX: size / 2, anchorY: size, flipX: true }
    const expected = s.compose(d => d.sprite(sheet, 0, 20.5 - size / 2, 30 - size)).slice()
    expect(s.compose(d => d.sprite(sheet, 0, 20.5, 30, paint))).toEqual(expected)
    const scene = createScene(s, draw => expect(s.compose(draw)).toEqual(expected))
    scene.camera.x = 0.25
    scene.addLayer().addSprite(sheet, { x: 20.75, y: 30, ...paint })
    scene.draw()
  }
})

test('edits refresh sparse and dense blockers, preserve copied data and reject invalid changes', () => {
  const s = store()
  const scene = createScene(s, draw => {
    frame = s.compose(draw)
  })
  let frame: Uint32Array
  const layer = scene.addLayer()
  layer.addImage(s.register('image', white(40, 32)), { x: 0, y: 0 })
  const cells = Array(17).fill(-1)
  const map = layer.addTilemap(
    s.register('sheet', white(1, 1)),
    { columns: 1, rows: 17, tiles: cells, solidTiles: [0] },
    { x: 5, y: 0 }
  )
  scene.setLighting({ ambient: 0, mode: 'continuous', lights: [{ x: 1, y: 0, radius: 40 }] })
  scene.camera.x = 0.6
  function shadow() {
    scene.draw()
    return frame[9] === 0x1000000
  }
  expect(shadow()).toBe(false)
  for (let i = 0; i < 17; i++) setTile(map, 0, i, 0)
  expect(shadow()).toBe(true)
  expect(map.tilesDrawn).toBe(17)
  for (const [col, row, id] of [
    [1, 0, 0],
    [0, -1, 0],
    [0, 17, 0],
    [0, 0.5, 0],
    [0, 0, -2],
    [0, 0, 1],
  ])
    expect(() => setTile(map, col, row, id)).toThrow()
  expect(shadow()).toBe(true)
  setTile(map, 0, 0, -1)
  expect(shadow()).toBe(false)
  for (let i = 1; i < 17; i++) setTile(map, 0, i, -1)
  expect(shadow()).toBe(false)
  expect(map.tilesDrawn).toBe(0)
  expect(cells.every(n => n === -1)).toBe(true)
  map.remove()
  expect(() => setTile(map, 0, 0, 0)).toThrow(/removed/)
})

test('client mapping handles scaled fractional boxes, letterboxes and suspension', () => {
  const canvas = {
    getBoundingClientRect: () => ({ left: 5.5, top: 10, width: 400, height: 200 }),
  } as HTMLCanvasElement
  const point = (x: number, y: number, width = 500) =>
    virtualPoint(canvas, fit(width, 250, { virtualWidth: 100, virtualHeight: 100 }), 100, 100, x, y)
  expect(point(125.5, 30)).toEqual({ x: 0, y: 0 })
  expect(point(285.49, 189.99)).toEqual({ x: 99, y: 99 })
  expect(point(285.5, 190)).toBeNull()
  expect(point(125, 30)).toBeNull()
  expect(point(125.5, 30, 50)).toBeNull()
})

test('rectangular turns use the displayed anchor and flip axes on both paths', () => {
  const s = drawing(3, 3, [0, 1, 2, 3, 4, 5, 6, 7])
  const data = new Uint8ClampedArray([1, 2, 3, 4, 5, 6].flatMap(n => [0, 0, n, 255]))
  const sheet = s.register('sheet', { width: 3, height: 2, data })
  const frames = [
    [1, 2, 3, 4, 5, 6, 0, 0, 0],
    [4, 1, 0, 5, 2, 0, 6, 3, 0],
    [6, 5, 4, 3, 2, 1, 0, 0, 0],
    [3, 6, 0, 2, 5, 0, 1, 4, 0],
  ]
  for (const quarterTurns of [0, 1, 2, 3] as const) {
    const paint = { quarterTurns, anchorX: 1, anchorY: 1 }
    expect([...s.compose(d => d.sprite(sheet, 0, 1, 1, paint))]).toEqual(frames[quarterTurns])
    const scene = createScene(s, draw => expect([...s.compose(draw)]).toEqual(frames[quarterTurns]))
    scene.addLayer().addSprite(sheet, { ...paint, x: 1, y: 1 })
    scene.draw()
  }
  expect([...s.compose(d => d.sprite(sheet, 0, -1, 0, { quarterTurns: 1, flipX: true }))]).toEqual([
    4, 0, 0, 5, 0, 0, 6, 0, 0,
  ])
  expect(() => s.compose(d => d.sprite(sheet, 0, 0, 0, { quarterTurns: 4 as never }))).toThrow(/quarterTurns/)
})

test('wrapping respects proportional widths, exact fits and explicit lines', () => {
  const s = store()
  const font = s.register('font', white(3, 1), { ...cell, advances: [3, 1, 2] }, 'Wi ')
  expect(wrapText(font, 'W i i W', 6)).toBe('W i\ni W')
  expect(wrapText(font, 'W i', 5.5)).toBe('W\ni')
  expect(wrapText(font, 'i WWW i', 5)).toBe('i\nWWW\ni')
  expect(wrapText(font, '\nW i\n\ni\n', 5)).toBe('\nW\ni\n\ni\n')
  expect(wrapText(font, ' i  i   W ', 8)).toBe(' i  i\nW ')
  expect(wrapText(font, '', 5)).toBe('')
  expect(wrapText(font, '   ', 1)).toBe('   ')
})

test('wrapping counts fixed-width code points and rejects invalid inputs', () => {
  const s = store()
  const font = s.register('font', white(2, 1), cell, '🌙 ')
  expect(wrapText(font, '🌙 🌙 🌙', 3)).toBe('🌙 🌙\n🌙')
  for (const width of [0, -1, NaN, Infinity]) expect(() => wrapText(font, '', width)).toThrow(/maxWidth/)
  expect(() => wrapText(font, '🌙 x', 1)).toThrow(/glyph/)
  font.dispose()
  expect(() => wrapText(font, '', 3)).toThrow(/disposed/)
})
