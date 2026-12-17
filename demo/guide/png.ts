import { indexedArt } from '../png'
import type { Screen } from '../../src'

// Each dot is [x, y, palette index, optional PNG alpha byte].
type Dot = readonly [number, number, number, number?]

export async function loadPng(
  screen: Screen,
  palette: number[],
  width: number,
  height: number,
  dots: readonly Dot[]
) {
  const image = indexedArt(width, height, palette)
  for (const dot of dots) image.dot(...dot)
  const url = image.url()
  try {
    return await screen.loadImage(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}
