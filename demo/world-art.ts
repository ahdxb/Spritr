import { encode } from 'fast-png'
import type { Spritr } from '../src'

export const palette = [
  0x090c17, 0x132036, 0x192c46, 0x24415a,
  0x30536b, 0x487472, 0x6b9684, 0xa3bd94,
  0x372f43, 0x624550, 0x91695e, 0xc7976d,
  0xd89a53, 0xf0bd62, 0xffdc92, 0xfff3d1,
]

type Pixel = (x: number, y: number, ink: number, alpha?: number) => void
type Cell = (pixel: Pixel) => void

function atlas(w: number, h: number, cells: Cell[]) {
  const data = new Uint8Array(w * h * cells.length * 4)
  cells.forEach((cell, i) => cell((x, y, ink, alpha = 255) => {
    const rgb = palette[ink]
    const at = (y * w * cells.length + i * w + x) * 4
    data.set([rgb >> 16, rgb >> 8 & 255, rgb & 255, alpha], at)
  }))
  return URL.createObjectURL(new Blob([Uint8Array.from(encode({ width: w * cells.length, height: h, data }))], {
    type: 'image/png',
  }))
}

function fill(pixel: Pixel, ink: (x: number, y: number) => number) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) pixel(x, y, ink(x, y))
}

export const tile = { terrain: 0, ground: 1, wall: 2, sky: 3, stars: 4 }

const tiles: Cell[] = [
  p => fill(p, (x, y) => y < 2 ? 7 : y < 5 + x % 4 ? 5 : (x * 13 + y * 7) % 19 < 2 ? 9 : 8),
  p => fill(p, (x, y) => (x * 9 + y * 7) % 23 === 0 ? 9 : 8),
  p => fill(p, (x, y) => y % 5 === 0 || (x + Math.floor(y / 5) * 4) % 8 === 0 ? 8 :
    y % 5 === 1 ? 11 : (x + y * 2) % 6 === 0 ? 10 : 9),
  p => fill(p, () => 1),
  p => {
    fill(p, () => 1)
    p(2, 3, 6)
    p(11, 8, 5)
    p(4, 13, 4)
  },
]

// Adjacent tiles share a ridge height. Transparent pixels reveal the slower layer behind.
function ridge(heights: number[], face: number, shade: number) {
  return heights.map((left, i) => {
    const right = heights[(i + 1) % heights.length]
    return [0, 16].map(offset => tiles.push(pixel => {
      for (let x = 0; x < 16; x++) {
        const top = Math.round(left + (right - left) * x / 16) - offset
        // Taper the bright face into the valley and down from the peak.
        for (let y = Math.max(0, top); y < 16; y++)
          pixel(x, y, right < left && y - top < Math.min(x, 16 - x) * 2 ? face : shade)
      }
    }) - 1)
  })
}

export const farRidge = ridge([21, 13, 16, 3, 12, 19, 15, 22, 9, 14, 5, 16, 23, 18, 10, 14], 3, 2)
export const nearRidge = ridge([15, 20, 9, 17, 12, 21, 15, 5, 18, 22, 15, 19, 8, 14], 1, 0)

const effects: Cell[] = [
  p => { p(3, 2, 15); p(2, 3, 13); p(3, 3, 15); p(4, 3, 13); p(3, 4, 14) },
  p => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const d = (x - 3.5) ** 2 + (y - 3.5) ** 2
      if (d < 15) p(x, y, 8, d < 5 ? 150 : 85)
    }
  },
  p => {
    for (let y = 2; y <= 6; y++) for (let x = 1; x <= 5; x++) p(x, y, x === 1 || x === 5 ? 12 : 14)
    for (let x = 1; x <= 5; x++) { p(x, 1, 10); p(x, 7, 10) }
    p(3, 0, 13)
    p(3, 4, 15)
  },
]

const glyphs = {
  S: ['111', '100', '111', '001', '111'],
  C: ['111', '100', '100', '100', '111'],
  O: ['111', '101', '101', '101', '111'],
  R: ['110', '101', '110', '101', '101'],
  E: ['111', '100', '110', '100', '111'],
  ' ': ['000', '000', '000', '000', '000'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
}

export async function loadWorldArt(screen: Awaited<ReturnType<typeof Spritr.create>>) {
  const fontImage = atlas(4, 6, Object.values(glyphs).map(rows => pixel =>
    rows.forEach((row, y) => Array.from(row).forEach((value, x) => { if (value === '1') pixel(x, y, 15) }))))
  const fontUrl = URL.createObjectURL(new Blob([JSON.stringify({
    image: fontImage, frameWidth: 4, frameHeight: 6, characters: Object.keys(glyphs).join(''),
  })], { type: 'application/json' }))
  const tilesUrl = atlas(16, 16, tiles), effectsUrl = atlas(8, 8, effects)
  const urls = [fontImage, fontUrl, tilesUrl, effectsUrl]
  try {
    const [sheet, sprites, font] = await Promise.all([
      screen.loadSpriteSheet(tilesUrl, { frameWidth: 16, frameHeight: 16 }),
      screen.loadSpriteSheet(effectsUrl, { frameWidth: 8, frameHeight: 8 }),
      screen.loadBitmapFont(fontUrl),
    ])
    return { sheet, sprites, font }
  } finally {
    urls.forEach(url => URL.revokeObjectURL(url))
  }
}
