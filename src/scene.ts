import type { Asset, Draw, Flip, Paint, drawing } from './drawing'

interface Position extends Paint { x: number; y: number; visible?: boolean }
interface Animation { frames: readonly number[]; fps?: number; loop?: boolean }
interface Item { remove(): void; update(dt: number): void; draw(d: Draw): void }

function playback(count: number, initial: number) {
  const animations = new Map<string, Animation>()
  let current: Animation | undefined
  let elapsed = 0, correction = 0, playing = false, frame = initial
  function validate(n: number) {
    if (!Number.isInteger(n) || n < 0 || n >= count) throw RangeError('Invalid frame index.')
  }
  validate(frame)
  return {
    get frame() { return frame },
    set frame(n) { validate(n); current = undefined; playing = false; frame = n },
    get playing() { return playing },
    addAnimation(name: string, { frames, fps = 1, loop = false }: Animation) {
      if (!frames.length || !Number.isFinite(fps) || fps <= 0 || animations.has(name))
        throw Error('Invalid or duplicate animation.')
      for (const n of frames) validate(n)
      animations.set(name, { frames: [...frames], fps, loop })
    },
    play(name: string, restart = false) {
      const next = animations.get(name)
      if (!next) throw Error('Unknown animation.')
      if (next === current && !restart) return
      current = next
      elapsed = correction = 0
      playing = true
      frame = next.frames[0]
    },
    pause() { playing = false },
    resume() { if (current && (current.loop || elapsed < current.frames.length)) playing = true },
    stop() {
      if (current) frame = current.frames[0]
      current = undefined
      playing = false
    },
    update(dt: number) {
      if (!playing || !current || !dt) return
      const { frames, fps = 1, loop } = current
      // Accumulate frame units with Kahan compensation, retaining the total
      // across loops. A single n/fps tick can multiply back to just below n.
      const ticks = dt * fps
      const nearest = Math.round(ticks)
      const delta = (dt === nearest / fps ? nearest : ticks) - correction
      const next = elapsed + delta
      correction = (next - elapsed) - delta
      // Compensation preserves the sum, but each dt * fps can itself round
      // down. Allow for this only when combining ticks, not on a single step.
      const tolerance = elapsed > 0 ? next * Number.EPSILON : 0
      elapsed = next
      const index = Math.floor(elapsed + tolerance)
      if (!loop && index >= frames.length) {
        elapsed = frames.length
        playing = false
      }
      frame = frames[loop ? index % frames.length : Math.min(index, frames.length - 1)]
    },
  }
}

export function createScene(store: ReturnType<typeof drawing>, present: (fn: (d: Draw) => void) => void) {
  const camera = { x: 0, y: 0 }
  const layers = new Set<Item>()
  let disposed = false
  function check() {
    store.check()
    if (disposed) throw Error('Scene disposed.')
  }
  function addLayer({ space = 'world' }: { space?: 'world' | 'screen' } = {}) {
    check()
    const items = new Set<Item>()
    function add<K extends string, T extends { update(dt: number): void }>(
      kind: K, asset: Asset<K>, p: Position, init: (count: number) => T,
      paint: (d: Draw, handle: Asset<K>, x: number, y: number, state: T & Paint) => void,
    ) {
      check()
      if (!layers.has(layer)) throw Error('Layer removed.')
      const { handle, count } = store.retain(asset, kind)
      let state: T
      try { state = init(count) } catch (error) { handle.dispose(); throw error }
      const node = Object.assign(state, {
        x: p.x, y: p.y, opacity: p.opacity ?? 1, visible: p.visible ?? true,
        remove() { items.delete(item); handle.dispose() },
        bringToFront() { if (items.delete(item)) items.add(item) },
      })
      const item = {
        update: node.update,
        remove: node.remove,
        draw(d: Draw) {
          const offset = space === 'world' ? camera : { x: 0, y: 0 }
          if (node.visible) paint(d, handle, node.x-offset.x, node.y-offset.y, node)
        },
      }
      items.add(item)
      const exposed: Omit<typeof node, 'update'> = node
      return exposed
    }
    const flips = (p: Flip) => ({ flipX: !!p.flipX, flipY: !!p.flipY })
    const layer = {
      visible: true,
      remove() { layers.delete(layer); items.forEach(i => i.remove()) },
      bringToFront() { if (layers.delete(layer)) layers.add(layer) },
      update(dt: number) { items.forEach(i => i.update(dt)) },
      draw(d: Draw) { if (layer.visible) items.forEach(i => i.draw(d)) },
      addImage(asset: Asset<'image'>, p: Position & Flip) {
        return add('image', asset, p, () => ({ ...flips(p), update() {} }),
          (d,h,x,y,n) => d.image(h,x,y,n))
      },
      addText(asset: Asset<'font'>, text: string, p: Position) {
        return add('font', asset, p, () => ({ text, update() {} }),
          (d,h,x,y,n) => d.text(h,n.text,x,y,n))
      },
      addSprite(asset: Asset<'sheet'>, p: Position & Flip & { frame?: number }) {
        return add('sheet', asset, p, count => Object.assign(playback(count,p.frame ?? 0), flips(p)),
          (d,h,x,y,n) => d.sprite(h,n.frame,x,y,n))
      },
    }
    layers.add(layer)
    const exposed: Omit<typeof layer, 'update' | 'draw'> = layer
    return exposed
  }
  return {
    camera, addLayer,
    update(dt: number) {
      check()
      if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid elapsed time.')
      layers.forEach(l => l.update(dt))
    },
    draw() { check(); present(d => layers.forEach(l => l.draw(d))) },
    dispose() { disposed = true; layers.forEach(l => l.remove()) },
  }
}
export type Scene = ReturnType<typeof createScene>
export type Layer = ReturnType<Scene['addLayer']>
export type Sprite = ReturnType<Layer['addSprite']>
