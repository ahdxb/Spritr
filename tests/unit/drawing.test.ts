import { test, expect } from 'vitest'
import { drawing, snap, type Draw } from '../../src/drawing'
import { defaultPalette, resolvePalette, type Mode } from '../../src/palette'

function image(width: number, ...colors: (number|null)[]) {
  const data = new Uint8ClampedArray(colors.flatMap(c => c === null ? [1,2,3,0] : [c>>16,(c>>8)&255,c&255,255]))
  return { data, width, height: colors.length/width } as ImageData
}
for (const colorDepth of [1,2,4,8,16] as const) {
  test.each([true,false])(`${colorDepth} bits, custom %s`, custom => {
    const count = 2 ** colorDepth
    const palette = resolvePalette({colorDepth,palette: custom ? Array.from({length:count},(_,i)=>count-i) : 'default'})
    expect(palette.length).toBe(count)
    expect(palette[0]).toBe(custom ? count : colorDepth === 4 ? 0x211d40 : 0)
    expect(palette.at(-1)).toBe(custom ? 1 : colorDepth === 4 ? 0xffefb0 : 0xffffff)
    const screen = drawing(count,1,palette)
    const asset = screen.register('image',image(count,...palette))
    const buffer = screen.compose(d=>d.image(asset,0,0))
    expect(buffer.every((index,i)=>index===i)).toBe(true)
  })
}
test('grid channel order and rounding',()=>{
  expect(defaultPalette(2)).toEqual([0,0x555555,0xaaaaaa,0xffffff])
  expect(defaultPalette(8)[37]).toBe(0x242455)
  expect(defaultPalette(16)[2081]).toBe(0x080408)
})
test('invalid mode, missing palette, size and RGB',()=>{
  for (const mode of [{colorDepth:3,palette:'default'},{colorDepth:1},
    ...[[1],[-1,0],[0,0x1000000],[1.2,0]].map(palette=>({colorDepth:1,palette}))])
    expect(()=>resolvePalette(mode as Mode)).toThrow()
})
test('snap ties toward positive infinity and floor negatives',()=>{
  expect([-1.5,-0.6,0.5,1.49].map(v=>snap(v,'nearest'))).toEqual([-1,-1,1,1])
  expect(snap(-0.1,'floor')).toBe(-1)
  expect(()=>snap(NaN,'floor')).toThrow()
})
const grid = {frameWidth:2,frameHeight:2}
test('row-major frames, both flips, clipping, transparency, opaque zero and reset',()=>{
  const s = drawing(3,2,[0,1,2,3])
  const bg = s.register('image',image(3,3,3,3,3,3,3))
  const sheet = s.register('sheet',image(4,0,0,0,0,0,0,0,0,0,0,1,null,0,0,0,2),grid)
  expect([...s.compose(d=>{
    d.image(bg,0,0)
    d.sprite(sheet,3,0.5,0,{flipX:true,flipY:true})
  })]).toEqual([3,2,0,3,3,1])
  expect([...s.compose(d=>d.sprite(sheet,3,-0.1,0),'floor')]).toEqual([0,0,0,2,0,0])
  expect(()=>s.compose(d=>d.sprite(sheet,4,0,0))).toThrow('frame')
})
test('glyph advance, newlines and missing characters',()=>{
  const s = drawing(3,2,[0,1,2])
  const font = s.register('font',image(2,1,2),{frameWidth:1,frameHeight:1},'AB')
  expect([...s.compose(d=>d.text(font,'AB\nB',0.6,0))]).toEqual([0,1,2,0,2,0])
  expect(()=>s.compose(d=>d.text(font,'C',0,0))).toThrow('glyph')
  font.dispose()
  expect(()=>s.compose(d=>d.text(font,'A',0,0))).toThrow('disposed')
})
test('reject invalid pixels and grids',()=>{
  const s = drawing(1,1,[0,1])
  expect(()=>s.register('image',image(1,2))).toThrow('outside')
  const partial = image(1,1)
  partial.data[3]=127
  expect(()=>s.register('image',partial)).toThrow('alpha')
  expect(()=>s.register('sheet',image(1,1),grid)).toThrow('grid')
  expect(()=>s.register('font',image(2,1,1,1,1),grid,'AA')).toThrow('characters')
})
test('ownership, escaped commands and idempotent disposal',()=>{
  const s = drawing(1,1,[0,1])
  const asset = s.register('image',image(1,1))
  let draw: Draw
  s.compose(d=>{ draw=d })
  expect(()=>draw.image(asset,0,0)).toThrow('ended')
  expect(()=>drawing(1,1,[0,1]).compose(d=>d.image(asset,0,0))).toThrow('Invalid')
  asset.dispose()
  asset.dispose()
  expect(()=>s.compose(d=>d.image(asset,0,0))).toThrow('disposed')
  s.dispose()
  s.dispose()
  expect(()=>s.register('image',image(1,1))).toThrow('disposed')
  expect(()=>s.compose(()=>{})).toThrow('disposed')
})
