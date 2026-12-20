import { expect, test } from 'vitest'
import { drawing } from '../../src/drawing'
import { createScene } from '../../src/scene'
import { addPrimitives, primitives, type Primitives } from '../../src'

const palette = [0, 0xff0000, 0x00ff00, 0x0000ff]
const image = {
  width: 4,
  height: 1,
  data: new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 255, 255, 0, 0, 0]),
}

test('outlines blend once, clip without new edges and support single-pixel dimensions', () => {
  const s = drawing(4, 4, palette)
  const alpha = { opacity: 0.5 }
  const red = 0x1800000
  const result = s.compose(draw => {
    const p = primitives(draw)
    p.rect(-1, -1, 4, 4, 1, alpha)
    p.rect(3, 0, 1, 4, 1, alpha)
    p.rect(0, 3, 3, 1, 1, alpha)
    p.fillRect(0, 0, 0, 4, 2)
    p.rect(0, 0, 3, 0, 3)
  })
  expect([...result]).toEqual([0, 0, red, red, 0, 0, red, red, red, red, red, red, red, red, red, red])
})

test('lines include endpoints, stay symmetric, and clip long spans', () => {
  const s = drawing(5, 5, palette)
  for (const [x, y] of [
    [4, 2],
    [2, 4],
    [4, -2],
    [-2, 4],
    [-4, 2],
    [2, -4],
    [-4, -2],
    [-2, -4],
    [0, 0],
  ]) {
    const line = s.compose(d => primitives(d).line(2, 2, 2 + x, 2 + y, 1)).slice()
    expect(line[12]).toBe(1)
    expect(s.compose(d => primitives(d).line(2 + x, 2 + y, 2, 2, 1))).toEqual(line)
  }
  const frame = s.compose(d => {
    const p = primitives(d)
    p.line(-1e9, 0, 1e9, 0, 1)
    p.line(0, 1, 4, 3, 2)
    p.line(4, 4, 4, 4, 3)
  })
  expect([...frame]).toEqual([1, 1, 1, 1, 1, 2, 0, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 3])
})

test.each(['floor', 'nearest'] as const)(
  'retained groups project once with %s and respect ordering and lifetime',
  mode => {
    const s = drawing(5, 4, palette)
    s.settings.pixelRounding = mode
    let frame: number[] = []
    const scene = createScene(s, fn => {
      frame = [...s.compose(fn)]
    })
    const layer = scene.addLayer({ scrollX: 0.5 })
    scene.camera.x = 1.5
    const world = addPrimitives(layer, { x: 1.25, y: 0.25, opacity: 0.5 })
    world.fillRect(0.25, 0.25, 2, 2, 1, { opacity: 0.5 })
    world.line(0.25, 2, 3.25, 2, 2)
    const hud = addPrimitives(scene.addLayer({ space: 'screen' }), { x: 0, y: 0 })
    hud.pixel(1, 1, 3)
    scene.draw()
    const expected = s.compose(d => {
      const p = primitives(d)
      p.fillRect(0.75, 0.5, 2, 2, 1, { opacity: 0.25 })
      p.line(0.75, 2.25, 3.75, 2.25, 2, { opacity: 0.5 })
      p.pixel(1, 1, 3)
    })
    expect(frame).toEqual([...expected])
    scene.draw()
    expect(frame).toEqual([...expected])
    world.visible = false
    scene.draw()
    expect(frame.filter(Boolean)).toEqual([3])
    world.visible = true
    world.clear()
    world.pixel(0.5, 0.75, 2)
    layer.bringToFront()
    scene.draw()
    expect(frame[6]).not.toBe(3)
    layer.remove()
    expect(() => world.clear()).toThrow(/removed/)
    expect(() => addPrimitives(layer, { x: 0, y: 0 })).toThrow(/removed/)
    s.dispose()
    expect(() => hud.pixel(0, 0, 1)).toThrow(/disposed/)
  }
)

test('primitive validation and frame lifetime', () => {
  const s = drawing(2, 2, palette)
  let escaped!: Primitives
  s.compose(d => {
    escaped = primitives(d)
    expect(() => escaped.pixel(0, 0, 4)).toThrow(/palette/)
    expect(() => escaped.line(0, 0, NaN, 0, 0)).toThrow(/finite/)
    expect(() => escaped.rect(0, 0, -1, 1, 1)).toThrow(/dimensions/)
    expect(() => escaped.fillRect(0, 0, 1, 1, 1, { opacity: 2 })).toThrow(/opacity/)
  })
  expect(() => escaped.pixel(0, 0, 1)).toThrow(/ended/)
})

test('sprite substitutions are simultaneous, preserve alpha, and stay local to each sprite', () => {
  const s = drawing(8, 1, palette)
  const sheet = s.register('sheet', image)
  const remap = { 1: 2, 2: 1, 3: 0 }
  const expected = [2, 0x1800000, 0, 0, 1, 0x1008000, 3, 0]
  expect([
    ...s.compose(d => {
      d.sprite(sheet, 0, 0, 0, { remap })
      d.sprite(sheet, 0, 4, 0)
    }),
  ]).toEqual(expected)
  let frame: number[] = []
  const scene = createScene(s, fn => {
    frame = [...s.compose(fn)]
  })
  const layer = scene.addLayer()
  const a = layer.addSprite(sheet, { x: 0, y: 0, remap })
  layer.addSprite(sheet, { x: 4, y: 0 })
  remap[1] = 3
  scene.draw()
  expect(frame).toEqual(expected)
  a.remap = { 1: 3 }
  expect(() => {
    a.remap = { 4: 0 }
  }).toThrow(/remap/)
  expect(() => {
    a.remap = { 1: 1.5 }
  }).toThrow(/remap/)
  scene.draw()
  expect(frame.slice(0, 4)).toEqual([3, 0x1008000, 3, 0])
  a.remap = undefined
  scene.draw()
  expect(frame.slice(0, 4)).toEqual(frame.slice(4))
  expect(() => s.compose(d => d.sprite(sheet, 0, -100, 0, { remap: { 1: -1 } }))).toThrow(/remap/)
})

test('primitive and remapped sprite share shading and strict blending, HUD stays unlit', () => {
  const s = drawing(3, 1, palette)
  const sheet = s.register('sheet', image)
  let frame: number[] = []
  const scene = createScene(s, fn => {
    frame = [...s.compose(fn)]
  })
  scene.setLighting({ mode: 'continuous', ambient: 0.5 })
  const layer = scene.addLayer()
  layer.addSprite(sheet, { x: 0, y: 0, remap: { 1: 2 } })
  addPrimitives(layer, { x: 0, y: 0 }).pixel(1, 0, 2)
  addPrimitives(scene.addLayer({ space: 'screen' }), { x: 0, y: 0 }).pixel(2, 0, 2)
  scene.draw()
  expect(frame).toEqual([0x1008000, 0x1008000, 2])
  scene.setLighting()
  s.settings.quantizeBlending = true
  const direct = s.compose(d => {
    primitives(d).pixel(0, 0, 2, { opacity: 0.6 })
    d.sprite(sheet, 0, 1, 0, { remap: { 1: 2 }, opacity: 0.6 })
  })
  expect([...direct.slice(0, 2)]).toEqual([2, 2])
})
