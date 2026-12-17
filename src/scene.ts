import type { Asset, FrameDraw, Flip, Paint, drawing } from './drawing'
import { copyMap, type TileGrid, type TilemapData } from './tilemap'
import { particles, type ParticleOptions } from './particles'
import { resolveLighting, shadowGrid, type Lighting, type LightingState, type ShadowGrid } from './lighting'

interface Position extends Paint {
  x: number
  y: number
  visible?: boolean
}
interface Animation {
  frames: readonly number[]
  fps?: number
  loop?: boolean
}
interface Item {
  remove(): void
  update(dt: number): void
  draw(d: FrameDraw): void
  collect?(d: FrameDraw): void
}
/** World layers receive lighting and scroll at the camera speed by default. */
interface LayerOptions {
  lit?: boolean
  space?: 'world' | 'screen'
  /** Multiplier for horizontal camera movement. Zero pins this axis. */
  scrollX?: number
  /** Multiplier for vertical camera movement. Zero pins this axis. */
  scrollY?: number
}

function playback(count: number, initial: number) {
  const animations = new Map<string, Animation>()
  let current: Animation | undefined
  let elapsed = 0,
    correction = 0,
    playing = false,
    frame = initial
  function validate(n: number) {
    if (!Number.isInteger(n) || n < 0 || n >= count) throw RangeError('Invalid frame index.')
  }
  validate(frame)
  return {
    get frame() {
      return frame
    },
    set frame(n) {
      validate(n)
      current = undefined
      playing = false
      frame = n
    },
    get playing() {
      return playing
    },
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
    pause() {
      playing = false
    },
    resume() {
      if (current && (current.loop || elapsed < current.frames.length)) playing = true
    },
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
      correction = next - elapsed - delta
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

export function createScene(
  store: ReturnType<typeof drawing>,
  present: (fn: (d: FrameDraw) => void) => void
): Scene {
  const camera = { x: 0, y: 0 }
  const layers = new Set<Item & { visible: boolean; lit: boolean; space: 'world' | 'screen' }>()
  let lighting: LightingState | undefined
  let disposed = false
  function check() {
    store.check()
    if (disposed) throw Error('Scene disposed.')
  }
  // Release the retained handle on failed initialisation or when the object is removed.
  function retain<K extends string, T extends { dispose?(): void }>(
    kind: K,
    asset: Asset<K>,
    init: (count: number) => T
  ) {
    const { handle, count } = store.retain(asset, kind)
    let state: T
    try {
      state = init(count)
    } catch (error) {
      handle.dispose()
      throw error
    }
    const unregister = state.dispose && store.onDispose(state.dispose)
    function release() {
      handle.dispose()
      if (unregister?.()) state.dispose?.()
    }
    return { handle, state, release }
  }

  function addLayer({ space = 'world', lit = true, scrollX = 1, scrollY = 1 }: LayerOptions = {}) {
    check()
    if (typeof lit !== 'boolean') throw RangeError('Invalid layer lighting.')
    if (![scrollX, scrollY].every(Number.isFinite)) throw RangeError('Invalid layer scroll factor.')
    const worldLit = space === 'world' && lit
    const items = new Set<Item>()
    function add<
      K extends string,
      T extends { update(dt: number, x: number, y: number): void; dispose?(): void },
    >(
      kind: K,
      asset: Asset<K>,
      p: Position,
      {
        init,
        paint,
        collect,
      }: {
        init: (count: number) => T
        paint: (d: FrameDraw, handle: Asset<K>, offsetX: number, offsetY: number, state: T & Placed) => void
        collect?: (d: FrameDraw, handle: Asset<K>, x: number, y: number) => void
      }
    ) {
      check()
      if (!layers.has(layer)) throw Error('Layer removed.')
      const { handle, state, release } = retain(kind, asset, init)
      const node = Object.assign(state, {
        x: p.x,
        y: p.y,
        opacity: p.opacity ?? 1,
        visible: p.visible ?? true,
        remove() {
          if (!items.delete(item)) return
          release()
        },
        bringToFront() {
          if (items.delete(item)) items.add(item)
        },
      })
      const item = {
        update(dt: number) {
          node.update(dt, node.x, node.y)
        },
        remove: node.remove,
        collect:
          collect &&
          ((d: FrameDraw) => {
            if (node.visible) collect(d, handle, node.x - camera.x, node.y - camera.y)
          }),
        draw(d: FrameDraw) {
          if (!node.visible) return
          const offsetX = space === 'world' && scrollX !== 0 ? camera.x * scrollX : 0
          const offsetY = space === 'world' && scrollY !== 0 ? camera.y * scrollY : 0
          paint(d, handle, offsetX, offsetY, node)
        },
      }
      items.add(item)
      const exposed: Omit<typeof node, 'update' | 'dispose'> = node
      return exposed
    }
    const flips = (p: Flip) => ({ flipX: !!p.flipX, flipY: !!p.flipY })
    const layer = {
      space,
      get lit() {
        return worldLit
      },
      collect(d: FrameDraw) {
        if (layer.visible && worldLit) items.forEach(i => i.collect?.(d))
      },
      visible: true,
      remove() {
        layers.delete(layer)
        items.forEach(i => i.remove())
      },
      bringToFront() {
        if (layers.delete(layer)) layers.add(layer)
      },
      update(dt: number) {
        items.forEach(i => i.update(dt))
      },
      draw(d: FrameDraw) {
        if (layer.visible) items.forEach(i => i.draw(d))
      },
      addImage(asset: Asset<'image'>, p: Position & Flip) {
        return add('image', asset, p, {
          init: () => ({ ...flips(p), update() {} }),
          paint: (d, h, dx, dy, n) => d.image(h, n.x - dx, n.y - dy, n),
        })
      },
      addText(asset: Asset<'font'>, text: string, p: Position) {
        return add('font', asset, p, {
          init: () => ({ text, update() {} }),
          paint: (d, h, dx, dy, n) => d.text(h, n.text, n.x - dx, n.y - dy, n),
        })
      },
      addSprite(asset: Asset<'sheet'>, p: Position & Flip & { frame?: number }) {
        return add('sheet', asset, p, {
          init: count => Object.assign(playback(count, p.frame ?? 0), flips(p)),
          paint: (d, h, dx, dy, n) => d.sprite(h, n.frame, n.x - dx, n.y - dy, n),
        })
      },
      addTilemap(asset: Asset<'sheet'>, map: TilemapData, p: Position) {
        let tilesDrawn = 0
        let grid: TileGrid | undefined
        let shadows: ShadowGrid | undefined
        return add('sheet', asset, p, {
          init: count => {
            if (map.solidTiles?.length) {
              if (worldLit && (scrollX !== 1 || scrollY !== 1))
                throw RangeError('Shadow-casting tilemaps require full world scroll.')
              for (const id of map.solidTiles) {
                if (!Number.isInteger(id) || id < 0 || id >= count) throw RangeError('Invalid solid tile ID.')
              }
            }
            grid = copyMap(map, count)
            if (worldLit && map.solidTiles?.length) shadows = shadowGrid(grid, new Set(map.solidTiles))
            return {
              get tilesDrawn() {
                return tilesDrawn
              },
              update() {},
              dispose() {
                grid = undefined
                shadows = undefined
              },
            }
          },
          paint: (d, h, dx, dy, n) => {
            tilesDrawn = d.tilemap(h, grid!, n.x - dx, n.y - dy, n)
          },
          collect: (d, h, x, y) => {
            if (shadows) d.blocker(h, shadows, x, y)
          },
        })
      },
      addEmitter(asset: Asset<'sheet'>, p: Position & ParticleOptions) {
        let group: ReturnType<typeof particles>
        let source: Position = p
        const emitter = add('sheet', asset, p, {
          init: count => {
            group = particles(p, count)
            return {
              get count() {
                return group.count
              },
              get emitting() {
                return group.emitting
              },
              start() {
                check()
                group.start()
              },
              stop() {
                check()
                group.stop()
              },
              clear() {
                check()
                group.clear()
              },
              burst(amount: number) {
                check()
                group.burst(amount, source.x, source.y)
              },
              update: group.update,
              dispose: group.dispose,
            }
          },
          paint: (d, h, dx, dy, n) => group.draw(d, h, dx, dy, n.opacity),
        })
        source = emitter
        return emitter
      },
    }
    layers.add(layer)
    const exposed: Omit<typeof layer, 'update' | 'draw' | 'space' | 'collect'> = layer
    return exposed
  }
  return {
    camera,
    addLayer,
    update(dt: number) {
      check()
      if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid elapsed time.')
      layers.forEach(l => l.update(dt))
    },
    setLighting(options?: Lighting) {
      check()
      lighting = options === undefined ? undefined : resolveLighting(options)
    },
    draw() {
      check()
      present(d => {
        if (!lighting) {
          layers.forEach(l => l.draw(d))
          return
        }
        // Gather walls before drawing so later layers can shadow earlier ones.
        for (const layer of layers) layer.collect?.(d)
        d.light(lighting, camera)
        for (const layer of layers)
          if (layer.space === 'world') {
            d.setLit(layer.lit)
            layer.draw(d)
          }
        d.setLit(false)
        for (const layer of layers) if (layer.space === 'screen') layer.draw(d)
      })
    },
    dispose() {
      disposed = true
      lighting = undefined
      layers.forEach(l => l.remove())
    },
  }
}

/** Ordered layers and a shared camera on one screen. */
export type Scene = {
  /** World offset in virtual pixels. Fractional coordinates survive until projection. */
  camera: { x: number; y: number }
  /** Append a world layer by default. Screen layers ignore the camera and lighting. */
  addLayer: (options?: LayerOptions) => Layer
  /** Advance animations and particles by nonnegative seconds, including hidden objects. */
  update(dt: number): void
  /** Copy the lights for the next draw. Omit options to disable lighting. */
  setLighting(options?: Lighting): void
  /** Present the scene without advancing time. */
  draw(): void
  /** Remove all layers and their objects. The screen remains available. */
  dispose(): void
}

type Ordered = {
  visible: boolean
  /** Detach from the parent and release retained resources. Safe to repeat. */
  remove(): void
  /** Move to the end of the parent's drawing order. */
  bringToFront(): void
}

type Placed = Ordered & { x: number; y: number; opacity: number }

/** A group of retained objects sharing a scroll factor and lighting policy. */
export type Layer = Ordered & {
  /** Always false for screen layers. */
  readonly lit: boolean
  /** Retain a PNG at a position in virtual pixels. */
  addImage(asset: Asset<'image'>, options: Position & Flip): Placed & Required<Flip>
  /** Retain editable text in a bitmap font. */
  addText(asset: Asset<'font'>, text: string, options: Position): Placed & { text: string }
  /** Retain one sheet frame, starting at frame zero by default. */
  addSprite(asset: Asset<'sheet'>, options: Position & Flip & { frame?: number }): Sprite
  /** Copy a finite grid of sheet frame IDs and draw its visible cells. */
  addTilemap(asset: Asset<'sheet'>, map: TilemapData, options: Position): Tilemap
  /** Create a stopped particle group. Moving it affects future births. */
  addEmitter(asset: Asset<'sheet'>, options: Position & ParticleOptions): Emitter
}

/** A retained sheet frame with optional named animations. */
export type Sprite = Placed &
  Required<Flip> & {
    /** Assign a zero-based frame to leave the current animation. */
    frame: number
    readonly playing: boolean
    /** Copy a nonempty frame sequence. Defaults to one frame per second without looping. */
    addAnimation(name: string, animation: Animation): void
    /** Select an animation. Pass true to restart the current selection. */
    play(name: string, restart?: boolean): void
    /** Hold the current animation position. */
    pause(): void
    /** Continue a paused animation. */
    resume(): void
    /** Return to the selected animation's first frame and deselect it. */
    stop(): void
  }

/** A retained tile grid whose origin snaps once for all cells. */
export type Tilemap = Placed & {
  /** Nonempty cells submitted on the last draw of this map. */
  readonly tilesDrawn: number
}

/** A fixed-capacity particle group advanced by scene updates. */
export type Emitter = Placed & {
  readonly count: number
  readonly emitting: boolean
  /** Begin continuous emission at the configured rate after one interval. */
  start(): void
  /** Reset the emission interval while keeping existing particles alive. */
  stop(): void
  /** Remove live particles without changing the emission state. */
  clear(): void
  /** Spawn a nonnegative whole number of particles immediately, replacing the oldest if full. */
  burst(amount: number): void
}
