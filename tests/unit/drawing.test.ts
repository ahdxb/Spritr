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
  s.settings.pixelRounding = 'floor'
  expect([...s.compose(d=>d.sprite(sheet,3,-0.1,0))]).toEqual([0,0,0,2,0,0])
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
  expect(s.register('image',partial).kind).toBe('image')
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

import { policies } from '../../src/blending'
import { createScene } from '../../src/scene'

for (const alphaBits of [1,2,4,8] as const) {
  test('combined alpha and endpoints at ' + alphaBits, () => {
    const s = drawing(4,1,[0,0xffffff],policies({alphaBits}))
    const src = image(1,0xffffff)
    const white = s.register('image', src)
    src.data[3] = 128
    const half = s.register('image',src)
    const draw = (d: Draw) => {
      d.image(white,0,0,{opacity:0})
      d.image(white,1,0)
      d.image(half,2,0,{opacity:0.5})
      d.image(white,3,0,{opacity:0.5})
    }
    const word = (c:number) => 0x1000000 | c*0x10101
    expect([...s.compose(draw)]).toEqual([0,1,alphaBits===1?0:word(alphaBits===2?85:alphaBits===4?68:64),
      alphaBits===1?1:word(alphaBits===2?170:alphaBits===4?136:128)])
    s.settings.quantizeBlending = true
    expect([...s.compose(draw)]).toEqual([0,1,0,1])
  })
}
test('match after each overlap, first wins ties',()=>{
  const s = drawing(1,1,[0,0xfefefe])
  const a = s.register('image',image(1,0xfefefe))
  s.settings.quantizeBlending = true
  const paint = (d: Draw) => d.image(a,0,0,{opacity:127/255})
  expect(s.compose(d=>{paint(d);paint(d)})[0]).toBe(0)
  expect(()=>s.compose(d=>d.image(a,0,0,{opacity:2}))).toThrow()
})
test('retained ownership, order, visibility and playback',()=>{
  const s = drawing(1,1,[0,1,2])
  const sheet = s.register('sheet',image(2,1,2),{frameWidth:1,frameHeight:1})
  let pixel = 0
  const scene = createScene(s, fn => { pixel = s.compose(fn)[0] })
  const layer = scene.addLayer()
  const a = layer.addSprite(sheet,{x:0,y:0})
  const b = layer.addSprite(sheet,{x:0,y:0,frame:1})
  sheet.dispose()
  const check = (n:number) => { scene.draw(); expect(pixel).toBe(n) }
  check(2); a.bringToFront(); check(1); a.visible=false; check(2)
  b.remove(); a.visible=true; check(1)
  a.addAnimation('run',{frames:[0,1],fps:2,loop:true})
  a.play('run'); scene.update(.25); a.play('run'); scene.update(.25); check(2); check(2)
  a.pause(); scene.update(.5); check(2); a.resume(); scene.update(1.5); check(1)
  a.addAnimation('once',{frames:[1,0]})
  a.play('once'); scene.update(3); check(1); expect(a.playing).toBe(false)
  a.play('once',true); check(2); a.stop(); expect(a.playing).toBe(false)
  layer.remove(); check(0); scene.dispose(); expect(()=>scene.draw()).toThrow()
})

test('looping playback resumes after multiple cycles, completed one-shots stay stopped', () => {
  const store = drawing(1,1,[0,1,2])
  const sheet = store.register('sheet',image(3,0,1,2),{frameWidth:1,frameHeight:1})
  const scene = createScene(store, fn => { store.compose(fn) })
  const sprite = scene.addLayer().addSprite(sheet,{x:0,y:0})
  for (const loop of [true,false]) {
    sprite.addAnimation(String(loop),{frames:[0,1,2],fps:10,loop})
    sprite.play(String(loop))
    scene.update(.75)
    sprite.pause()
    scene.update(.4)
    expect(sprite.frame).toBe(loop ? 1 : 2)
    sprite.resume()
    expect(sprite.playing).toBe(loop)
    scene.update(.05)
    expect(sprite.frame).toBe(2)
  }
})

for (const [fps,hz] of [[10,60],[30,60],[60,60],[15,144],[30,144],[60,144]]) test.each([true,false])(`${fps} fps playback at ${hz} Hz, loop %s`, loop=>{
  const s = drawing(1,1,[0,1,2])
  const sheet = s.register('sheet',image(3,0,1,2),{frameWidth:1,frameHeight:1})
  const make = () => {
    const scene = createScene(s, fn => { s.compose(fn) })
    const sprite = scene.addLayer().addSprite(sheet,{x:0,y:0})
    sprite.addAnimation('run',{frames:[0,1,2],fps,loop})
    sprite.play('run')
    return {scene,sprite}
  }
  const {scene,sprite} = make()
  for (let tick=1;tick<=3*hz;tick++) {
    scene.update(1/hz)
    const single = make()
    single.scene.update(tick/hz)
    const index = Math.floor(tick*fps/hz)
    const expected = loop ? index%3 : Math.min(2,index)
    expect(sprite.frame, 'tick '+tick).toBe(expected)
    expect(sprite.playing).toBe(loop || index<3)
    expect(single.sprite.frame).toBe(sprite.frame)
    expect(single.sprite.playing).toBe(sprite.playing)
    single.scene.dispose()
  }
  sprite.play('run',true)
  scene.update(1/fps - Number.EPSILON)
  expect(sprite.frame).toBe(0)
  scene.update(Number.EPSILON)
  expect(sprite.frame).toBe(1)
  sprite.play('run',true)
  scene.update(3/fps - Number.EPSILON)
  expect(sprite.frame).toBe(2)
  expect(sprite.playing).toBe(true)
  scene.update(Number.EPSILON)
  expect(sprite.frame).toBe(loop?0:2)
  expect(sprite.playing).toBe(loop)
})
