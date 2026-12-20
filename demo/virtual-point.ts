import type { Screen } from '../src'

/** Use a borderless, unpadded canvas with positive, axis-aligned CSS scaling. */
export function virtualPoint(
  canvas: HTMLCanvasElement,
  viewport: Screen['viewport'],
  virtualWidth: number,
  virtualHeight: number,
  clientX: number,
  clientY: number
) {
  const box = canvas.getBoundingClientRect()
  if (!viewport.scale || !box.width || !box.height) return null
  const x = (((clientX - box.left) * viewport.width) / box.width - viewport.x) / viewport.scale
  const y = (((clientY - box.top) * viewport.height) / box.height - viewport.y) / viewport.scale
  if (x >= 0 && y >= 0 && x < virtualWidth && y < virtualHeight) return { x: Math.floor(x), y: Math.floor(y) }
  return null
}
