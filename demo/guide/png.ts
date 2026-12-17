import { encode } from 'fast-png'
import type { Screen } from './controls'

// Each dot is [x, y, palette index, optional PNG alpha byte].
type Dot = readonly [number, number, number, number?]

export async function loadPng(screen: Screen, palette: number[], width: number, height: number, dots: readonly Dot[]) {
  const data = new Uint8Array(width * height * 4)
  for (const [x, y, ink, alpha = 255] of dots) {
    const rgb = palette[ink]
    data.set([rgb >> 16, rgb >> 8 & 255, rgb & 255, alpha], (y * width + x) * 4)
  }
  const png = Uint8Array.from(encode({ width, height, data }))
  const url = URL.createObjectURL(new Blob([png], { type: 'image/png' }))
  try {
    return await screen.loadImage(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}
