import { encode } from 'fast-png'
import type { Spritr } from '../src'

// Night, sea, ice, fire. Transparent pixels leave the next plane visible.
export const colours = [
  0x090e24, 0x141d3c, 0x23325a, 0x334d76, 0x496e91, 0x599ca9, 0x90ceca, 0xc7e6d7,
  0x442740, 0x80334c, 0xd54b48, 0xfa8553, 0xffb95a, 0xffdf8c, 0xfff3c7, 0xfffcf0,
]
type Screen = Awaited<ReturnType<typeof Spritr.create>>

function art(width: number, height: number) {
  const data = new Uint8Array(width * height * 4)
  function dot(x: number, y: number, ink: number, alpha = 255) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || x >= width || y < 0 || y >= height) return
    const i = (x + y * width) * 4, c = colours[ink]
    data[i] = c >> 16
    data[i+1] = c >> 8
    data[i+2] = c
    data[i+3] = alpha
  }
  function box(x: number, y: number, w: number, h: number, ink: number, alpha = 255) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x+i, y+j, ink, alpha)
  }
  function disc(x: number, y: number, r: number, ink: number, alpha = 255) {
    for (let j = -r; j <= r; j++) {
      const span = Math.floor(Math.sqrt(r*r-j*j))
      box(x-span, y+j, span*2+1, 1, ink, alpha)
    }
  }
  return { dot, box, disc, data, width, url() {
    return URL.createObjectURL(new Blob([Uint8Array.from(encode({ width, height, data }))], { type: 'image/png' }))
  } }
}
type Art = ReturnType<typeof art>

function random(seed: number) {
  return (limit: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor(seed / 4294967296 * limit)
  }
}

function sky() {
  const a = art(256, 144), rand = random(113)
  const bands = [0, 1, 2, 3, 4, 5, 6]
  for (let y = 0; y < 144; y++) for (let x = 0; x < 256; x++) {
    const level = y + Math.sin(x / 42)*4 + rand(5)
    a.dot(x, y, bands[Math.max(0, Math.min(6, Math.floor(level / 16)))])
  }
  for (let i = 0; i < 115; i++) a.dot(rand(256), rand(70), [3, 4, 6, 7][rand(4)])
  for (const [radius, ink] of [[33, 3], [25, 4], [19, 5], [15, 6]]) a.disc(203, 34, radius, ink)
  a.disc(203, 34, 13, 7)
  a.disc(204, 33, 12, 14)
  a.disc(198, 37, 3, 7)
  a.disc(202, 40, 2, 7)
  a.disc(211, 31, 2, 7)
  for (let i = 0; i < 27; i++) {
    const x = rand(256), y = 41 + rand(40)
    for (let k = 0; k < 6; k++) a.box(x+rand(30), y-rand(4), 5+rand(29), 1+rand(2), y < 58 ? 4 : 5)
  }
  // A narrow band of sea under the mountains.
  a.box(0, 105, 256, 39, 2)
  for (let i = 0; i < 300; i++) {
    const x = rand(256), y = 105+rand(39)
    a.box(x, y, 1+rand(8), 1, Math.abs(x-201) < rand(23) ? 6 : 3)
  }
  return a
}

function mountains(near: boolean) {
  const a = art(near ? 736 : 576, 106), rand = random(near ? 43 : 78)
  for (let peak = 0; peak < (near ? 700 : 553); peak += 33+rand(51)) {
    const top = (near ? 68 : 44) + rand(23)
    for (let i = -72; i <= 72; i++) {
      const x = peak+i
      const y = Math.floor(top + Math.abs(i)*.76 + Math.sin(i*.32)*1.6 + rand(2))
      for (let j = y; j < 106; j++) {
        const slope = i + (j-top)*.36 + 2*Math.sin(j*.46)
        const snow = j < top+7+Math.sin(i*.6)*2+rand(3) && !near
        const ink = slope > 0 ? (snow ? 7 : near ? 2 : 4) : (snow ? 4 : near ? 1 : 3)
        a.dot(x, j, j > 98 && !near ? 5 : ink)
      }
    }
  }
  if (near) {
    for (let x = 0; x < 660; x += 2+rand(5)) pine(a, x, 106, 6+rand(20), 1, 2)
    for (let i = 0; i < 46; i++) {
      const x = 622+rand(112), y = 99+rand(7)
      a.box(x,y,4,3,1)
      a.dot(x+1,y+1,rand(2) ? 12 : 14)
    }
  }
  return a
}

function pine(a: Art, x: number, ground: number, h: number, dark: number, edge: number) {
  a.box(x-1, ground-h, 2, h, dark)
  for (let j = 2; j < h*.89; j++) {
    const span = Math.floor((j*.23+1) * (.45+.55*((j*6/h)%1)))
    a.box(x-span, ground-h+j, span*2+1, 1, dark)
    if (j%3) a.dot(x+span, ground-h+j, edge)
    if (span > 3 && j%4 === 0) a.box(x-span-1, ground-h+j+1, 3, 1, dark)
  }
}

function forest() {
  const a = art(976, 112), rand = random(57)
  for (let x = 0; x < 820; x += 4+rand(7)) {
    if (x > 314 && x < 504 || x > 105 && x < 205) continue
    pine(a,x,112,21+rand(42),1,3)
  }
  for (const x of [13, 51, 235, 291, 520, 598, 644, 716, 791])
    pine(a, x, 112, 62+rand(39), 0, 2)
  return a
}

function trail() {
  const a = art(1216,144), rand = random(213)
  for (let x = 0; x < 1107; x++) {
    const bridge = x >= 405 && x <= 651 || x > 1020
    if (bridge) {
      a.box(x,112,1,6,8)
      a.box(x,112,1,1,x%8 ? 6 : 2)
      if (x%24 === 0) {
        a.box(x,101,4,43,0)
        a.box(x,101,4,2,7)
        a.box(x,118,1,19,3)
        a.box(x,105,Math.min(24,1107-x),1,8)
        if (x+15 < 1107) for (let i=0; i<12; i++) a.dot(x+3+i,128-i,0)
      }
    } else {
      a.box(x,112,1,32,1)
      a.box(x,112,1,4+rand(4),4)
      a.box(x,112,1,2+rand(2),7)
      for (let i=0; i<4; i++) a.box(x,119+rand(24),rand(6),1,2)
      if (!rand(4)) a.box(x,109-rand(3),1,5,5)
      if (!rand(14)) a.dot(x,108,12)
    }
  }
  // Keeper's cottage and a pair of stone waymarkers.
  a.box(2,82,42,30,8)
  a.box(8,61,6,21,3)
  for (let j=0;j<23;j++) {
    a.box(22-j,61+j,2*j+1,1,9)
    a.box(22-j,61+j,3,1,2)
    a.box(21+j,61+j,4,1,6)
  }
  a.box(28,90,11,22,0)
  for (const x of [7,16]) {
    a.box(x,90,7,10,11)
    a.box(x+1,91,5,7,13)
    a.box(x,94,7,1,8)
  }
  for (const x of [207,390,694,939]) {
    a.box(x,91,3,21,8)
    a.box(x-4,93,15,5,9)
    a.box(x-4,92,15,1,7)
    for (let i=0;i<3;i++) a.box(x+11+i,93+i,1,5-2*i,11)
  }
  // The beacon stands behind the path, its glass centred at (1089, 61).
  for (let j=0;j<42;j++) {
    const w = 6+Math.floor(j/8)
    a.box(1089-w,70+j,2*w+1,1,2)
    a.box(1089-w,70+j,w,1, j%9===0 ? 3 : 4)
    if (j%14<4) a.box(1089-w,70+j,2*w+1,1,9)
  }
  a.box(1086,97,6,15,0)
  a.box(1078,68,23,4,0)
  a.box(1081,53,17,15,1)
  a.box(1083,55,13,12,3)
  a.box(1089,55,1,12,1)
  a.box(1089,39,1,13,0)
  a.box(1090,39,9,4,10)
  for (let j=0;j<10;j++) {
    a.box(1088-j,44+j,2*j+3,1,8)
    a.box(1088-j,44+j,j+1,1,10)
  }
  return a
}

function traveller() {
  const a = art(24*6,24)
  const hood = [
    '     99999    ',
    '   99aaaaa9   ',
    '  9aaaaaaba9  ',
    ' 9aaaaaaaabb9 ',
    ' 9aaa98888889 ',
    ' 9aa9800ddddd ',
    ' 899800ddd0dd ',
    '  89800dddddd ',
    '   8800cccc  ',
  ]
  for (let f=0;f<6;f++) {
    const x=f*24, bob = f%2
    for (const dir of [-1,1]) {
      const foot = x+11+dir*[2,1,3,4,2,1][f]
      a.box(foot,18,3,5,0)
      a.box(foot,22,4,2,8)
    }
    for (let j=0;j<10;j++) {
      const w=3+Math.floor(j*.4)
      a.box(x+11-w,10+j+bob,2*w,1,9)
      a.box(x+11,10+j+bob,w,1,10)
    }
    a.box(x+15,12+bob,6,3,9)
    a.box(x+20,12+bob,2,2,13)
    hood.forEach((row,j)=>[...row].forEach((c,i)=>{
      if(c!==' ') a.dot(x+5+i,j+1+bob,parseInt(c,16))
    }))
    a.box(x+6,10+bob,11,2,12)
    for(let i=0;i<8;i++) a.box(x+i,11+bob+Math.sin(i*.7+f)*1.5,1,2,11)
  }
  return a
}

function boat() {
  const a = art(46,41)
  for (let y=0;y<7;y++) a.box(2+y,32+y,42-2*y,1,y===1 ? 11 : 8)
  a.box(23,1,1,32,0)
  a.box(24,2,9,3,10)
  for(let i=0;i<23;i++) {
    a.box(21-i*.78,6+i,1+i*.78,1,i%8===0 ? 6 : 7)
    a.box(25,10+i,1+i*.65,1,4)
  }
  a.box(10,25,5,7,3)
  a.box(10,21,5,5,13)
  a.box(9,20,6,3,9)
  a.dot(10,23,0)
  a.box(6,24,2,5,3)
  a.box(7,28,4,2,3)
  a.box(5,23,3,2,13)
  a.box(2,39,40,1,6)
  return a
}

function glow() {
  const a = art(65,65)
  for (let y=-32;y<=32;y++) for(let x=-32;x<=32;x++)
    a.dot(32+x,32+y,12,Math.round(170*Math.max(0,1-Math.hypot(x,y)/32)**2))
  return a
}

function icons() {
  const a = art(8*5,8)
  a.box(3,0,1,7,13)
  a.box(0,3,7,1,13)
  a.disc(3,3,1,15)
  a.dot(11,3,15)
  a.box(18,0,3,2,0)
  a.box(17,2,5,6,8)
  a.box(18,3,3,4,13)
  a.box(19,4,1,2,15)
  a.box(26,3,4,1,6)
  a.disc(35,3,3,6,80)
  return a
}

// Five-bit rows, with one extra pixel for the caption shadow.
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ .'
const rows = [
  [14,17,17,31,17,17,17], [30,17,17,30,17,17,30], [15,16,16,16,16,16,15],
  [30,17,17,17,17,17,30], [31,16,16,30,16,16,31], [31,16,16,30,16,16,16],
  [15,16,16,23,17,17,15], [17,17,17,31,17,17,17], [14,4,4,4,4,4,14],
  [7,2,2,2,2,18,12], [17,18,20,24,20,18,17], [16,16,16,16,16,16,31],
  [17,27,21,21,17,17,17], [17,25,25,21,19,19,17], [14,17,17,17,17,17,14],
  [30,17,17,30,16,16,16], [14,17,17,17,21,18,13], [30,17,17,30,20,18,17],
  [15,16,16,14,1,1,30], [31,4,4,4,4,4,4], [17,17,17,17,17,17,14],
  [17,17,17,17,17,10,4], [17,17,17,21,21,21,10], [17,17,10,4,10,17,17],
  [17,17,10,4,4,4,4], [31,1,2,4,8,16,31], [], [0,0,0,0,0,0,8],
]

function lettering() {
  const a = art(letters.length*6,8)
  rows.forEach((glyph,i) => glyph.forEach((row,y) => {
    for (let x=0;x<5;x++) if (row & (16>>x)) {
      a.dot(i*6+x,y+1,0)
      a.dot(i*6+x,y,14)
    }
  }))
  return a
}

export async function loadStory(screen: Screen) {
  const urls: string[] = []
  function url(a: Art) {
    const link = a.url()
    urls.push(link)
    return link
  }
  const image = (a: Art) => screen.loadImage(url(a))
  const font = URL.createObjectURL(new Blob([JSON.stringify({
    image: url(lettering()), characters: letters, frameWidth: 6, frameHeight: 8,
  })], { type: 'application/json' }))
  urls.push(font)
  const beam = art(130,55)
  for (let x=0;x<130;x++) {
    const half = 2+Math.floor(x*.19)
    beam.box(x,27-half,1,2*half+1,13,Math.round((130-x)*.95))
  }
  try {
    const [stars, far, near, wood, path, ship, halo, ray, hero, sparks, text] = await Promise.all([
      image(sky()), image(mountains(false)), image(mountains(true)), image(forest()), image(trail()),
      image(boat()), image(glow()), image(beam),
      screen.loadSpriteSheet(url(traveller()), { frameWidth: 24, frameHeight: 24 }),
      screen.loadSpriteSheet(url(icons()), { frameWidth: 8, frameHeight: 8 }),
      screen.loadBitmapFont(font),
    ])
    return { stars, far, near, wood, path, ship, halo, ray, hero, sparks, text }
  } finally {
    urls.forEach(link => URL.revokeObjectURL(link))
  }
}

export const trailTile = { path: 0, soil: 1, stone: 2, bridge: 3 } as const

/** The workshop cuts reusable cells from the full story trail. */
export async function loadTrailTiles(screen: Screen) {
  const source = trail()
  const size = 16
  const patches = [[64, 112], [80, 128], [1082, 80], [428, 112]]
  const atlas = art(size * patches.length, size)
  patches.forEach(([x, y], frame) => {
    for (let row = 0; row < size; row++) {
      const from = ((y + row) * source.width + x) * 4
      const to = (row * atlas.width + frame * size) * 4
      atlas.data.set(source.data.subarray(from, from + size * 4), to)
    }
  })
  const url = atlas.url()
  try {
    return await screen.loadSpriteSheet(url, { frameWidth: size, frameHeight: size })
  } finally {
    URL.revokeObjectURL(url)
  }
}
