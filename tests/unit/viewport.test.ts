import { describe, expect, test } from 'vitest'
import { fit, physicalSize } from '../../src/viewport'
import { Spritr } from '../../src'

const size = { virtualWidth: 320, virtualHeight: 180 }
describe('integer fit', () => {
  test.each([
    [0, 0, 0], [319, 180, 0], [320, 179, 0], [320, 180, 1],
    [639, 360, 1], [640, 359, 1], [641, 361, 2], [1080, 1920, 3], [1920, 1080, 6],
  ])('%i by %i → %i', (w, h, scale) => {
    const result = fit(w, h, size)
    expect(result.scale).toBe(scale)
    expect(w - scale * 320 - result.x * 2).toBe(w % 2)
    expect(h - scale * 180 - result.y * 2).toBe(h % 2)
  })
  test('custom resolution', () => {
    expect(fit(17, 12, { virtualWidth: 5, virtualHeight: 3 })).toEqual({
      width: 17, height: 12, x: 1, y: 1, scale: 3, tooLarge: false,
    })
  })
  test('distinguishes GPU limits from a canvas that is too small', () => {
    expect(fit(640, 640, size, 640)).toMatchObject({ scale: 2, tooLarge: false })
    expect(fit(641, 360, size, 640)).toMatchObject({ scale: 0, tooLarge: true })
    expect(fit(640, 641, size, 640)).toMatchObject({ scale: 0, tooLarge: true })
    expect(fit(319, 180, size, 640)).toMatchObject({ scale: 0, tooLarge: false })
  })
})
test('prefer physical measurements and round only after applying DPR', () => {
  const entry = { contentRect: { width: 20.75, height: 10.2 } } as ResizeObserverEntry
  expect(physicalSize(entry, 2)).toEqual({ width: 42, height: 20 })
  expect(physicalSize({ ...entry, devicePixelContentBoxSize: [{ inlineSize: 41, blockSize: 21 }] }, 2))
    .toEqual({ width: 41, height: 21 })
})
test.each([0, -1, 1.2, Infinity, NaN])('reject invalid resolution %s before accessing GPU', async value => {
  await expect(Spritr.create({} as HTMLCanvasElement, { ...size, colorDepth: 1, palette: "default", virtualHeight: value })).rejects.toThrow('virtualHeight')
})
test('use emulated display density when the box reports host pixels', () => {
  expect(physicalSize({
    contentRect: { width: 390, height: 844 },
    devicePixelContentBoxSize: [{ inlineSize: 390, blockSize: 844 }],
  } as unknown as ResizeObserverEntry, 3)).toEqual({ width: 1170, height: 2532 })
})
