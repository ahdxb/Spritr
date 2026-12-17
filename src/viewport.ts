/** Positive whole dimensions of the shared virtual pixel grid. */
export interface Resolution {
  virtualWidth: number
  virtualHeight: number
}

export function fit(width: number, height: number, { virtualWidth, virtualHeight }: Resolution, limit = Infinity) {
  const tooLarge = width > limit || height > limit
  const scale = tooLarge ? 0 : Math.floor(Math.min(width / virtualWidth, height / virtualHeight))
  return Object.freeze({
    width, height, scale, tooLarge,
    x: Math.floor((width - scale * virtualWidth) / 2),
    y: Math.floor((height - scale * virtualHeight) / 2),
  })
}

// devicePixelContentBoxSize already includes the display scale. Safari may
// instead give us fractional CSS dimensions in the content box.
export function physicalSize(entry: ResizeObserverEntry, dpr: number) {
  const box = entry.devicePixelContentBoxSize?.[0]
  // Emulated Chrome displays can report the host density instead. Allow
  // one pixel for snapping the two edges of a fractional CSS box.
  function measure(css: number, physical?: number) {
    const rounded = Math.round(css * dpr)
    return physical !== undefined && Math.abs(physical - rounded) <= 1 ? physical : rounded
  }
  return {
    width: measure(entry.contentRect.width, box?.inlineSize),
    height: measure(entry.contentRect.height, box?.blockSize),
  }
}
