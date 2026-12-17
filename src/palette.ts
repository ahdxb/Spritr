// Extract a packed channel, then expand to the nearest byte for both palette creation and matching.
export function expandChannel(value: number, mask: number) {
  return Math.round((value & mask) * 255 / mask)
}

/** Indexed colour depth in bits per pixel. */
export type Depth = 1 | 2 | 4 | 8 | 16
/** Select a built-in palette or provide exactly `2 ** colorDepth` packed RGB colours. */
export interface Mode {
  colorDepth: Depth
  palette: 'default' | readonly number[]
}

/** Return a fresh array of 0xRRGGBB colours for the chosen depth. */
export function defaultPalette(depth: Depth): number[] {
  switch (depth) {
    case 1: return [0, 0xffffff]
    case 2: return [0, 0x555555, 0xaaaaaa, 0xffffff]
    case 4: return [
      0x211d40, 0x383260, 0x433969, 0x57427c, 0x80518a, 0x875282, 0xa84261, 0xb65e87,
      0xb78592, 0xe4757d, 0xfc795e, 0xff976f, 0xffb15d, 0xffbb75, 0xffbf77, 0xffefb0,
    ]
    case 8:
    case 16: {
      const [r,g,b] = depth === 8 ? [7,7,3] : [31,63,31]
      return Array.from({ length: 2 ** depth }, (_, i) =>
        expandChannel(i / ((b+1)*(g+1)), r) << 16 | expandChannel(i / (b+1), g) << 8 | expandChannel(i, b))
    }
    default: throw RangeError('Invalid colorDepth.')
  }
}

export function resolvePalette({ colorDepth, palette }: Mode) {
  if (![1,2,4,8,16].includes(colorDepth)) throw RangeError('Invalid colorDepth.')
  if (palette === 'default') return defaultPalette(colorDepth)
  if (!Array.isArray(palette) || palette.length !== 2 ** colorDepth)
    throw RangeError('Expected a palette with ' + 2 ** colorDepth + ' entries or "default".')
  return Array.from(palette, color => {
    if (!Number.isInteger(color) || color < 0 || color > 0xffffff) throw RangeError('Invalid RGB palette entry.')
    return color
  })
}
