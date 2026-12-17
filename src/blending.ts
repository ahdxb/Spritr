export interface Settings {
  alphaBits?: 1 | 2 | 4 | 8
  pixelRounding?: 'nearest' | 'floor'
  quantizeBlending?: boolean
}

export function policies({ alphaBits = 8, pixelRounding = 'nearest', quantizeBlending = false }: Settings) {
  if (![1,2,4,8].includes(alphaBits)) throw RangeError('Invalid alphaBits.')
  const settings = {
    get alphaBits() { return alphaBits },
    get pixelRounding() { return pixelRounding },
    set pixelRounding(value) {
      if (value !== 'nearest' && value !== 'floor') throw RangeError('Invalid pixelRounding.')
      pixelRounding = value
    },
    get quantizeBlending() { return quantizeBlending },
    set quantizeBlending(value) {
      if (typeof value !== 'boolean') throw TypeError('Expected boolean quantizeBlending.')
      quantizeBlending = value
    },
  }
  settings.pixelRounding = pixelRounding
  settings.quantizeBlending = quantizeBlending
  return settings
}

// Frame words are palette indices or literal RGB with bit 24 set.
const literal = 1 << 24
export function mixer(palette: number[], indices: Map<number, number>, bits: number) {
  const levels = 2 ** bits - 1
  const cache = new Map<number, number>()
  function nearest(rgb: number) {
    const hit = indices.get(rgb) ?? cache.get(rgb)
    if (hit !== undefined) return hit
    let best = Infinity, index = 0
    for (let i = 0; i < palette.length; i++) {
      const c = palette[i]
      const distance = ((rgb >> 16)-(c >> 16)) ** 2 +
        ((rgb >> 8 & 255)-(c >> 8 & 255)) ** 2 + ((rgb & 255)-(c & 255)) ** 2
      if (distance < best) { best = distance; index = i }
    }
    if (cache.size >= 65536) cache.clear()
    cache.set(rgb, index)
    return index
  }
  function mix(dst: number, index: number, alpha: number, quantize: boolean) {
    const weight = Math.round(alpha * levels / 255)
    if (!weight) return dst
    if (weight === levels) return index
    const bg = dst & literal ? dst : palette[dst]
    const fg = palette[index]
    const channel = (shift: number) => Math.round(
      ((fg >> shift & 255)*weight + (bg >> shift & 255)*(levels-weight))/levels)
    const rgb = channel(16) << 16 | channel(8) << 8 | channel(0)
    return quantize ? nearest(rgb) : literal | rgb
  }
  return { mix, clear: () => cache.clear() }
}
