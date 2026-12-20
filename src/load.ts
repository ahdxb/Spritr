import { decode as decodePng, type DecodedPng } from 'fast-png'

export async function fetchAsset(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw Error(`Cannot load ${url} (HTTP ${response.status})`)
  return response
}

export async function decode(url: string, source = url) {
  const response = await fetchAsset(url)
  const bytes = await response.arrayBuffer()
  try {
    return { ...decodeBytes(new Uint8Array(bytes)), source }
  } catch (cause) {
    throw Error('Cannot decode ' + source, { cause })
  }
}

export function decodeBytes(bytes: Uint8Array) {
  return rgba(decodePng(bytes, { checkCrc: true }))
}

// Canvas readback loses low RGB bits through premultiplication. Expand PNG
// samples directly, including packed grayscale/index rows and tRNS colour keys.
function rgba({ width, height, channels, depth, data, palette, transparency }: DecodedPng) {
  const image = { width, height, data: new Uint8ClampedArray(width * height * 4) }
  const max = 2 ** depth - 1
  const stride = Math.ceil(width * depth / 8)
  const byte = (sample: number) => Math.round(sample * 255 / max)
  for (let i = 0; i < width * height; i++) {
    const src = i * channels
    const dst = i * 4
    let first = data[src]
    if (depth < 8) {
      const bit = (i % width) * depth
      const packed = data[Math.floor(i / width) * stride + Math.floor(bit / 8)]
      first = (packed >> (8 - depth - bit % 8)) & max
    }
    if (channels === 1 && palette) {
      const [r,g,b,a = 255] = palette[first]
      image.data.set([r,g,b,a], dst)
      continue
    }
    const gray = channels <= 2
    const green = gray ? first : data[src+1]
    const blue = gray ? first : data[src+2]
    const keyed = transparency && first === transparency[0] &&
      (gray || (green === transparency[1] && blue === transparency[2]))
    image.data[dst] = byte(first)
    image.data[dst+1] = byte(green)
    image.data[dst+2] = byte(blue)
    image.data[dst+3] = keyed ? 0 : channels % 2 ? 255 : byte(data[src+channels-1])
  }
  return image
}
