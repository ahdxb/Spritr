import { expect, test } from 'vitest'
import { displayDefaults, displayUniforms, type Display } from '../../src/display'

test('display settings are bounded and specific to a preset', () => {
  for (const preset of Object.keys(displayDefaults) as Display['preset'][]) {
    const defaults = displayDefaults[preset]
    const explicit = Object.fromEntries(Object.keys(defaults).map(key => [key, undefined]))
    expect(displayUniforms({preset})).toEqual(displayUniforms({preset,...defaults} as Display))
    expect(displayUniforms({preset})).toEqual(displayUniforms({preset,...explicit}))
  }
  for (const glow of [NaN, Infinity, -0.1, 1.01, '1', null]) {
    expect(() => displayUniforms({preset:'arcadeCRT', glow} as Display)).toThrow(RangeError)
  }
  for (const options of [{preset:'toString'}, {preset:'pixelPerfect', grid:0}, {preset:'rgbMonitor', glow:1}]) {
    expect(() => displayUniforms(options as Display)).toThrow(RangeError)
  }
  expect([...displayUniforms({preset:'greenPhosphor', glow:0, brightness:1})]).toEqual([3,0,1,0])
  const otherPresetControl = { preset: 'pixelPerfect', glow: 0.5 } as const
  // @ts-expect-error A variable with another preset's control is invalid as well.
  expect(() => displayUniforms(otherPresetControl)).toThrow(RangeError)
  expect(displayUniforms({ preset: 'pixelPerfect', glow: undefined })).toEqual(displayUniforms({ preset: 'pixelPerfect' }))
  expect(() => displayUniforms({ preset: 'pixelPerfect', typo: undefined } as Display)).toThrow(RangeError)
  const inherited = Object.assign(Object.create({ glow: Infinity }), { preset: 'arcadeCRT' })
  expect(displayUniforms(inherited)).toEqual(displayUniforms({ preset: 'arcadeCRT' }))
})
