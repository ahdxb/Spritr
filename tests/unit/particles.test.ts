import { expect, test } from 'vitest'
import { drawing } from '../../src/drawing'
import { policies } from '../../src/blending'
import { createScene } from '../../src/scene'
import { particles } from '../../src/particles'

function runEffect(alphaBits: 1 | 2 | 4 | 8 = 8, strict = false) {
  const store = drawing(32, 8, [0, 0x555555, 0xaaaaaa, 0xffffff],
    policies({ alphaBits, quantizeBlending: strict }))
  const sprite = store.register('sheet', {
    width: 1, height: 1, data: new Uint8ClampedArray([255, 255, 255, 255]),
  } as ImageData)
  let frame: number[] = []
  const scene = createScene(store, fn => { frame = [...store.compose(fn)] })
  const emitter = scene.addLayer().addEmitter(sprite, {
    x: 12, y: 2, rate: 8, capacity: 16, lifetime: 1, velocityX: 5, spreadX: 12, spreadY: 3, seed: 55,
  })
  sprite.dispose()
  return { scene, emitter, draw() { scene.draw(); return frame } }
}

test('seeded bursts move and fade only on update, then expire', () => {
  const a = runEffect(), b = runEffect()
  for (const { emitter } of [a, b]) emitter.burst(12)
  const initial = a.draw()
  expect(initial.filter(Boolean)).toEqual([3])
  expect(a.draw()).toEqual(initial)
  expect(b.draw()).toEqual(initial)
  a.scene.update(.5)
  b.scene.update(.5)
  const moved = a.draw()
  expect(moved).toEqual(b.draw())
  expect(moved.filter(Boolean).length).toBeGreaterThan(3)
  expect(a.draw()).toEqual(moved)
  a.scene.update(.5)
  expect(a.emitter.count).toBe(0)
  expect(a.draw().every(c => !c)).toBe(true)
})

test('continuous start, stop, clear, saturation and cleanup', () => {
  const { scene, emitter, draw } = runEffect()
  scene.update(1)
  expect(emitter.count).toBe(0)
  emitter.start()
  emitter.start()
  scene.update(.5)
  expect(emitter.count).toBe(4)
  emitter.stop()
  scene.update(.25)
  expect(emitter.count).toBe(4)
  emitter.start()
  scene.update(.125)
  expect(emitter.count).toBe(5)
  emitter.clear()
  expect(draw().every(c => !c)).toBe(true)
  expect(emitter.emitting).toBe(true)
  emitter.burst(100)
  expect(emitter.count).toBe(16)
  scene.update(Number.MAX_VALUE)
  expect(emitter.count).toBe(8)
  expect(draw().some(Boolean)).toBe(true)
  emitter.remove()
  expect(emitter.count).toBe(0)
  expect(emitter.emitting).toBe(false)
  expect(draw().every(c => !c)).toBe(true)
  expect(() => emitter.burst(1)).toThrow('removed')
})

test('moving the emitter spawns in place and leaves previous particles behind', () => {
  const store = drawing(8, 1, [0, 0xffffff])
  const pixels = new Uint8ClampedArray([255, 255, 255, 255])
  const sheet = store.register('sheet', { width: 1, height: 1, data: pixels } as ImageData)
  let frame: number[] = []
  const scene = createScene(store, fn => { frame = [...store.compose(fn)] })
  const emitter = scene.addLayer().addEmitter(sheet, { x: 2, y: 0, lifetime: 1, rate: 2 })
  emitter.burst(1)
  emitter.x = 6
  emitter.burst(1)
  scene.camera.x = 1
  scene.draw()
  expect(frame).toEqual([0, 1, 0, 0, 0, 1, 0, 0])
})

test.each([1, 2, 4, 8] as const)('overlapping smoke follows %i-bit alpha and the blending policy', alphaBits => {
  const screen = drawing(1, 1, [0, 0x555555, 0xaaaaaa, 0xffffff], policies({ alphaBits }))
  const pixels = new Uint8ClampedArray([255, 255, 255, 144])
  const sheet = screen.register('sheet', { width: 1, height: 1, data: pixels } as ImageData)
  let pixel = 0
  const scene = createScene(screen, fn => { pixel = screen.compose(fn)[0] })
  const emitter = scene.addLayer().addEmitter(sheet, { x: 0, y: 0, lifetime: 1 })
  emitter.burst(2)
  scene.update(.25)
  for (const strict of [false, true]) {
    screen.settings.quantizeBlending = strict
    const expected = screen.compose(draw => {
      draw.sprite(sheet, 0, 0, 0, { opacity: .75 })
      draw.sprite(sheet, 0, 0, 0, { opacity: .75 })
    })[0]
    scene.draw()
    expect(pixel).toBe(expected)
    expect(pixel <= 3).toBe(strict || alphaBits === 1)
  }
})

test('emitter limits are checked before allocating', () => {
  for (const settings of [{ capacity: 4097 }, { frame: -1 }, { lifetime: 0 }, { seed: -1 }, { rate: 1.5 }, { spreadX: -2 }]) {
    expect(() => particles({ lifetime: 1, ...settings }, 1)).toThrow(RangeError)
  }
})

test.each([8, 10, 60, 144])('fractional updates emit at the one-second boundary at %i per second', rate => {
  const options = { rate, lifetime: 1, capacity: 256 }
  const stepped = particles(options, 1), single = particles(options, 1)
  stepped.start()
  single.start()
  for (let tick = 0; tick < 60; tick++) stepped.update(1 / 60, 0, 0)
  single.update(1, 0, 0)
  expect(stepped.count).toBe(rate)
  expect(stepped.count).toBe(single.count)
})

test('fractional aging expires at the lifetime and preserves particles just below it', () => {
  const { scene, emitter } = runEffect()
  emitter.burst(1)
  for (let i = 0; i < 59; i++) scene.update(1 / 60)
  expect(emitter.count).toBe(1)
  scene.update(1 / 60)
  expect(emitter.count).toBe(0)
  emitter.burst(1)
  scene.update(1 - Number.EPSILON)
  expect(emitter.count).toBe(1)
  scene.update(Number.EPSILON)
  expect(emitter.count).toBe(0)
})

test.each([1, 10])('sustained 60 Hz emission at rate %i agrees with a single update', rate => {
  const options = { rate, lifetime: 10, capacity: 4096 }
  const stepped = particles(options, 1), single = particles(options, 1)
  stepped.start()
  single.start()
  for (const seconds of [10, 250, 1]) {
    for (let tick = 0; tick < seconds * 60; tick++) stepped.update(1 / 60, 0, 0)
    single.update(seconds, 0, 0)
    expect(stepped.count).toBe(10 * rate)
    expect(stepped.count).toBe(single.count)
  }
})

test.each([24, 30, 50, 60, 120, 144])('birth and expiry follow every boundary at %i updates per second', hz => {
  for (const rate of [1, 3, 5, 7, 10, 12, 24, 30, 60, 90, 144]) {
    for (const hundredths of [10, 20, 25, 30, 50, 100, 150, 200]) {
      const options = { rate, lifetime: hundredths / 100, capacity: 576 }
      const group = particles(options, 1), timestamps = particles(options, 1), single = particles(options, 1)
      group.start()
      timestamps.start()
      for (let frame = 1; frame <= hz * 4; frame++) {
        group.update(1 / hz, 0, 0)
        timestamps.update(frame / hz - (frame - 1) / hz, 0, 0)
        single.clear()
        single.stop()
        single.start()
        single.update(frame / hz, 0, 0)
        const born = Math.floor(rate * frame / hz)
        const expired = Math.max(0, Math.floor((frame * 100 - hundredths * hz) * rate / (100 * hz)))
        const expected = born - expired
        const counts = [group.count, timestamps.count, single.count]
        if (counts.some(count => count !== expected)) {
          const message = `rate ${rate}, lifetime ${hundredths}/100, frame ${frame}`
          expect(counts, message).toEqual([expected, expected, expected])
        }
      }
    }
  }
})

test('emits on all 3,600 consecutive 60 Hz boundaries', () => {
  const group = particles({ rate: 60, lifetime: 60, capacity: 3600 }, 1)
  group.start()
  for (let frame = 1; frame <= 3600; frame++) {
    group.update(1 / 60, 0, 0)
    expect(group.count).toBe(frame)
  }
})

test('a fractional lifetime agrees across a single update and 24 equal steps', () => {
  for (const updates of [1, 24]) {
    const group = particles({ rate: 10, lifetime: .1 }, 1)
    group.start()
    for (let i = 0; i < updates; i++) group.update(1 / updates, 0, 0)
    expect(group.count).toBe(1)
  }
})

test.each([10, 60, 144])('delays both birth and expiry until the full interval at rate %i', rate => {
  const interval = 1 / rate
  const bits = new BigUint64Array(new Float64Array([interval]).buffer)
  bits[0]--
  const before = new Float64Array(bits.buffer)[0]
  const group = particles({ rate, lifetime: interval }, 1)
  group.start()
  group.update(before, 0, 0)
  expect(group.count).toBe(0)
  group.update(interval - before, 0, 0)
  expect(group.count).toBe(1)
  group.update(before, 0, 0)
  expect(group.count).toBe(1)
  group.update(interval - before, 0, 0)
  expect(group.count).toBe(1)
})

test('a decimal expiry is applied exactly on its deadline', () => {
  const group = particles({ rate: 1, lifetime: .2 }, 1)
  group.start()
  group.update(1.2 - Number.EPSILON, 0, 0)
  expect(group.count).toBe(1)
  group.update(Number.EPSILON, 0, 0)
  expect(group.count).toBe(0)
  group.clear()
  group.stop()
  group.start()
  group.update(1.2, 0, 0)
  expect(group.count).toBe(0)
})

test('timestamp differences keep their deadlines across a clock rebase', () => {
  const group = particles({ rate: 3, lifetime: .1 }, 1)
  group.start()
  for (let frame = 1; frame <= 24 * 257; frame++) {
    group.update(frame / 24 - (frame - 1) / 24, 0, 0)
    const born = Math.floor(frame * 3 / 24)
    const expired = Math.max(0, Math.floor((frame * 10 - 24) * 3 / 240))
    if (group.count !== born - expired)
      expect(group.count, `frame ${frame}`).toBe(born - expired)
  }
})
