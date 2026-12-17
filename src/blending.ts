import { expandChannel } from './palette'

/** Shared drawing rules for a screen. Alpha depth is fixed at creation. */
export interface Settings {
  /** Opacity precision in bits. Defaults to 8. */
  alphaBits?: 1 | 2 | 4 | 8
  /** Snap projected coordinates to the nearest virtual pixel by default. */
  pixelRounding?: 'nearest' | 'floor'
  /** Match each blend to the nearest palette entry. Defaults to false. */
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

// Squared distance separates on the RGB565 grid. Compare expanded bytes
// (including their rounding), advancing only on strict improvement.
function channelTable(max: number) {
  let level = 0
  const byte = (i: number) => expandChannel(i, max)
  return Uint8Array.from({ length: 256 }, (_, value) => {
    if (level < max && byte(level + 1) - value < value - byte(level)) level++
    return level
  })
}

function is565(palette: number[]) {
  return palette.every((c, i) => c ===
    (expandChannel(i >> 11, 31) << 16 | expandChannel(i >> 5, 63) << 8 | expandChannel(i, 31)))
}

type Tree = { min: number; max: number } & (
  { start: number; end: number } | { low: Tree; high: Tree }
)

// Partition first-occurrence indices in place. Halving the widest byte
// range bounds path depth by 24, even for highly clustered palettes.
function customSearch(palette: number[], indices: Map<number, number>) {
  const order = Uint16Array.from(indices.values())
  function build(start: number, end: number): Tree {
    let r0 = 255, g0 = 255, b0 = 255, r1 = 0, g1 = 0, b1 = 0
    for (let i = start; i < end; i++) {
      const c = palette[order[i]], r = c >> 16, g = c >> 8 & 255, b = c & 255
      r0 = Math.min(r0,r); r1 = Math.max(r1,r)
      g0 = Math.min(g0,g); g1 = Math.max(g1,g)
      b0 = Math.min(b0,b); b1 = Math.max(b1,b)
    }
    const min = r0 << 16 | g0 << 8 | b0
    const max = r1 << 16 | g1 << 8 | b1
    if (end - start <= 16) return { min, max, start, end }
    const width = Math.max(r1-r0, g1-g0, b1-b0)
    const shift = width === r1-r0 ? 16 : width === g1-g0 ? 8 : 0
    const split = (shift === 16 ? r0 : shift === 8 ? g0 : b0) + (width >> 1)
    let mid = start
    for (let i = start; i < end; i++) {
      const index = order[i]
      if ((palette[index] >> shift & 255) <= split) {
        order[i] = order[mid]
        order[mid++] = index
      }
    }
    return { min, max, low: build(start, mid), high: build(mid, end) }
  }
  const root = build(0, order.length)
  return (rgb: number) => {
    let best = Infinity, index = 0
    const r = rgb >> 16, g = rgb >> 8 & 255, b = rgb & 255
    // Distance to the closest point in the subtree's RGB box is a lower
    // bound for every entry, including on axes other than the current split.
    function bound({ min, max }: Tree) {
      return Math.max(0, (min >> 16)-r, r-(max >> 16)) ** 2 +
        Math.max(0, (min >> 8 & 255)-g, g-(max >> 8 & 255)) ** 2 +
        Math.max(0, (min & 255)-b, b-(max & 255)) ** 2
    }
    function visit(node: Tree) {
      if ('low' in node) {
        const low = bound(node.low), high = bound(node.high)
        // Recheck the second box against the improved distance. Equality
        // must survive because a later visit can find an earlier index.
        if (low <= high) {
          if (low <= best) visit(node.low)
          if (high <= best) visit(node.high)
        } else {
          if (high <= best) visit(node.high)
          if (low <= best) visit(node.low)
        }
        return
      }
      for (let i = node.start; i < node.end; i++) {
        const j = order[i], c = palette[j]
        const distance = (r-(c >> 16)) ** 2 + (g-(c >> 8 & 255)) ** 2 + (b-(c & 255)) ** 2
        if (distance < best || (distance === best && j < index)) {
          best = distance
          index = j
        }
      }
    }
    visit(root)
    return index
  }
}

// Frame words are palette indices or literal RGB with bit 24 set.
const literal = 1 << 24
export function mixer(palette: number[], indices: Map<number, number>, bits: number) {
  const levels = 2 ** bits - 1
  const cache = new Map<number, number>()
  const grid = palette.length === 65536 && is565(palette)
  const rb = grid && channelTable(31), green = grid && channelTable(63)
  let search: ReturnType<typeof customSearch> | undefined
  function nearest(rgb: number) {
    if (rb && green) return rb[rgb >> 16] << 11 | green[rgb >> 8 & 255] << 5 | rb[rgb & 255]
    const hit = indices.get(rgb) ?? cache.get(rgb)
    if (hit !== undefined) return hit
    const index = lookup(rgb)
    if (cache.size >= 65536) cache.clear()
    cache.set(rgb, index)
    return index
  }
  function lookup(rgb: number) {
    if (palette.length === 65536) {
      search ??= customSearch(palette, indices)
      return search(rgb)
    }
    let best = Infinity, index = 0
    for (let i = 0; i < palette.length; i++) {
      const c = palette[i]
      const distance = ((rgb >> 16)-(c >> 16)) ** 2 +
        ((rgb >> 8 & 255)-(c >> 8 & 255)) ** 2 + ((rgb & 255)-(c & 255)) ** 2
      if (distance < best) { best = distance; index = i }
    }
    return index
  }
  function mix(dst: number, index: number, alpha: number, quantize: boolean) {
    const weight = Math.round(alpha * levels / 255)
    if (!weight) return dst
    if (weight === levels) return index
    const bg = dst & literal ? dst : palette[dst]
    const fg = index & literal ? index : palette[index]
    const channel = (shift: number) => Math.round(
      ((fg >> shift & 255)*weight + (bg >> shift & 255)*(levels-weight))/levels)
    const rgb = channel(16) << 16 | channel(8) << 8 | channel(0)
    return quantize ? nearest(rgb) : literal | rgb
  }
  function shade(pixel: number, level: number, quantize: boolean) {
    if (level === 1 && (!quantize || !(pixel & literal))) return pixel
    const color = pixel & literal ? pixel : palette[pixel]
    const rgb = Math.round((color >> 16 & 255) * level) << 16 |
      Math.round((color >> 8 & 255) * level) << 8 | Math.round((color & 255) * level)
    return quantize ? nearest(rgb) : literal | rgb
  }
  return { mix, shade, clear() { cache.clear(); search = undefined } }
}
