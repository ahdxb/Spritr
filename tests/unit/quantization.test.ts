import { expect, test } from 'vitest'
import { mixer } from '../../src/blending'
import { defaultPalette } from '../../src/palette'

function create(palette: number[]) {
  const indices = new Map<number,number>()
  palette.forEach((c,i)=>{ if (!indices.has(c)) indices.set(c,i) })
  return mixer(palette,indices,8)
}

function reference(palette: number[], rgb: number) {
  let best = Infinity, index = -1
  for (let i=0;i<palette.length;i++) {
    const c = palette[i]
    const d = (Math.floor(rgb/65536)-Math.floor(c/65536))**2 +
      ((rgb>>8&255)-(c>>8&255))**2 + (rgb%256-c%256)**2
    if (d < best) { best = d; index = i }
  }
  return index
}

for (const depth of [1,2,4,8,16] as const) {
  for (const custom of [false,true]) {
    test(depth+' bits, '+(custom?'custom':'default')+' matches exhaustive search',()=>{
      const palette = defaultPalette(depth)
      if (custom) palette.forEach((_,i)=>palette[i]=Math.imul(i,0x9e3779)&0xffffff)
      const {mix,clear} = create(palette)
      for (let i=0;i<1024;i++) {
        const dst = (i*97)%palette.length, src = (palette.length-1-i*31)&(palette.length-1)
        const alpha = 1+i%254
        const literal = mix(dst,src,alpha,false)
        expect(literal >>> 24).toBe(1)
        const expected = reference(palette,literal&0xffffff)
        expect(mix(dst,src,alpha,true)).toBe(expected)
        expect(mix(dst,src,alpha,true)).toBe(expected)
        if (i===512) clear()
      }
    })
  }
}

test('custom split ties, duplicates and opaque indices',()=>{
  const p = Array<number>(65536).fill(128)
  // Root splits at 127. Query 127 visits 126 first, but 128 wins.
  for (let i=0;i<32;i++) p[i+1]=i*8
  p[100]=255
  p[101]=126
  const {mix} = create(p)
  expect(mix(1,100,127,true)).toBe(0)
  expect(mix(1,100,128,true)).toBe(0)
  expect(mix(1,65535,255,true)).toBe(65535)
  expect(mix(65535,1,0,true)).toBe(65535)
})

test('a single edited grid entry disables RGB565 matching',()=>{
  const p = defaultPalette(16)
  p[65535]=0x808080
  expect(create(p).mix(65535,65535,128,true)).toBe(65535)
})

test('two red planes match a scan and prune distant leaves across all axes',()=>{
  const p = Array.from({length:65536},(_,i)=>(i>=32768 ? 0xff0000 : 0) +
    (i%256)*256 + Math.round((i>>8&127)*255/127))
  let reads = 0
  const measured = create(new Proxy(p, {
    get(target,key) {
      if (typeof key === 'string' && key !== 'length') reads++
      return Reflect.get(target,key)
    },
  }))
  // Build once before counting palette reads on different, uncached queries.
  measured.mix(0,65535,121,true)
  reads = 0
  for (let i=0;i<16;i++) measured.mix(i*97,65535,127,true)
  // Count work instead of wall time. A split-only search visits thousands
  // of entries per query on these planes.
  expect(reads).toBeLessThan(16*256)

  const {mix} = create(p)
  let sum = 0
  for (let f=0;f<=12;f++) {
    for (let i=0;i<1024;i++) {
      const dst = i*97%32768
      const actual = mix(dst,65535,122+f,true)
      sum += actual
      if (i%31===0) {
        const rgb = mix(dst,65535,122+f,false)&0xffffff
        expect(actual).toBe(reference(p,rgb))
      }
    }
  }
  expect(sum).toBe(560049920)
})

test('equal box distances in multiple channels keep the earlier index',()=>{
  // Query (127,127,0) is five units from both boxes. Low red is
  // visited first, but the high-red corner has the earliest index.
  const p = Array<number>(65536).fill(0x828300)
  p[1] = 0x7c7b00
  for (let i=0;i<16;i++) p[2+i] = i<<16
  p[18] = 0xffff00
  const {mix} = create(p)
  const rgb = mix(2,18,127,false)&0xffffff
  expect(reference(p,rgb)).toBe(0)
  expect(mix(2,18,127,true)).toBe(0)
})
