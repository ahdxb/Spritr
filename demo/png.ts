import { encode } from 'fast-png'

// Each caller owns the returned URL and releases it after loading the artwork.
export function indexedArt(width: number, height: number, palette: readonly number[]) {
  const data = new Uint8Array(width * height * 4)
  function dot(x: number, y: number, ink: number, alpha = 255) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || x >= width || y < 0 || y >= height) return
    const i = (x + y * width) * 4
    const rgb = palette[ink]
    data[i] = rgb >> 16
    data[i + 1] = rgb >> 8
    data[i + 2] = rgb
    data[i + 3] = alpha
  }
  function url() {
    const png = Uint8Array.from(encode({ width, height, data }))
    return URL.createObjectURL(new Blob([png], { type: 'image/png' }))
  }
  return { dot, data, width, url }
}
