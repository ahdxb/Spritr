import type { Asset, Draw, Paint } from './drawing'

/** Emission settings. Velocity and spread use virtual pixels per second and default to zero. */
export interface ParticleOptions {
  /** Maximum live particles, from 1 to 4,096. Defaults to 128. */
  capacity?: number
  frame?: number
  /** Whole particles per second from 0 to 4,096. Defaults to burst only. */
  rate?: number
  /** Seconds until expiry, greater than zero and at most 60. */
  lifetime: number
  velocityX?: number
  velocityY?: number
  spreadX?: number
  spreadY?: number
  /** Unsigned 32-bit seed for repeatable velocity variation. Defaults to zero. */
  seed?: number
}

const maxParticles = 4096
// Ring buffer layout. Continuous particles store a birth tick and NaN.
// A burst stores elapsed seconds and the rounding error for its next update.
const field = { x: 0, y: 1, vx: 2, vy: 3, time: 4, error: 5 }
const stride = 6
const wrap = 2 ** 32
const clockWindow = 256
const microsPerSecond = 1_000_000

function sample(value: number) {
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad)
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97)
  return (((value ^ (value >>> 15)) >>> 0) / wrap) * 2 - 1
}

export function particles(
  {
    capacity = 128,
    frame = 0,
    rate = 0,
    lifetime,
    velocityX = 0,
    velocityY = 0,
    spreadX = 0,
    spreadY = 0,
    seed = 0,
  }: ParticleOptions,
  frames: number
) {
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > maxParticles)
    throw RangeError('Invalid particle capacity.')
  if (!Number.isInteger(rate) || rate < 0 || rate > maxParticles)
    throw RangeError('Invalid particle emission rate.')
  if (!Number.isInteger(frame) || frame < 0 || frame >= frames) throw RangeError('Invalid particle frame.')
  if (
    !Number.isFinite(lifetime) ||
    lifetime <= 0 ||
    lifetime > 60 ||
    ![velocityX, velocityY, spreadX, spreadY].every(Number.isFinite) ||
    spreadX < 0 ||
    spreadY < 0 ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed >= wrap
  )
    throw RangeError('Invalid particle motion or seed.')

  let data = new Float64Array(capacity * stride)
  let first = 0,
    count = 0,
    emitted = seed
  const clock = emissionClock(rate, lifetime)
  let emitting = false
  const paint: Paint = {}
  function check() {
    if (!data.length) throw Error('Emitter removed.')
  }

  function isContinuous(at: number) {
    return Number.isNaN(data[at + field.error])
  }
  function ageAt(at: number) {
    return isContinuous(at) ? clock.age(data[at + field.time]) : data[at + field.time]
  }

  function spawn(total: number, advance: number, x: number, y: number, continuous = false) {
    let added = Math.min(total, capacity)
    if (continuous) {
      // Use the same age calculation for newly emitted and existing particles.
      added = Math.min(added, clock.liveLimit)
      while (added && clock.expiredBirth(clock.tick - added + 1)) added--
    }
    emitted = (emitted + advance) >>> 0
    if (!added) return
    const dropped = Math.max(0, count + added - capacity)
    first = (first + dropped) % capacity
    count -= dropped
    for (let i = 0; i < added; i++) {
      const at = ((first + count + i) % capacity) * stride
      const id = emitted - added + i
      data[at + field.x] = x
      data[at + field.y] = y
      data[at + field.vx] = velocityX + sample(id * 2) * spreadX
      data[at + field.vy] = velocityY + sample(id * 2 + 1) * spreadY
      data[at + field.time] = continuous ? clock.tick - added + i + 1 : 0
      data[at + field.error] = continuous ? NaN : 0
    }
    count += added
  }

  return {
    get count() {
      return count
    },
    get emitting() {
      return emitting
    },
    start() {
      check()
      emitting = rate > 0
    },
    stop() {
      check()
      for (let i = 0; i < count; i++) {
        const at = ((first + i) % capacity) * stride
        if (!isContinuous(at)) continue
        data[at + field.time] = ageAt(at)
        data[at + field.error] = 0
      }
      emitting = false
      clock.reset()
    },
    clear() {
      check()
      first = count = 0
    },
    dispose() {
      emitting = false
      first = count = 0
      data = new Float64Array(0)
    },
    burst(amount: number, x: number, y: number) {
      check()
      if (!Number.isSafeInteger(amount) || amount < 0) throw RangeError('Invalid burst count.')
      // Bursts have a single birth time, even on an emitter that also has a rate.
      spawn(amount, amount % wrap, x, y)
    },
    update(dt: number, x: number, y: number) {
      if (!dt) return
      if (dt >= lifetime) first = count = 0
      const shift = emitting ? clock.advance(dt) : 0
      for (let i = 0; i < count; i++) {
        const at = ((first + i) % capacity) * stride
        if (isContinuous(at)) {
          data[at + field.time] -= shift
          continue
        }
        const delta = dt - data[at + field.error]
        const next = data[at + field.time] + delta
        data[at + field.error] = next - data[at + field.time] - delta
        data[at + field.time] = next
      }
      while (count) {
        const at = first * stride
        const expired = isContinuous(at)
          ? clock.expiredBirth(data[at + field.time])
          : data[at + field.time] >= lifetime
        if (!expired) break
        first = (first + 1) % capacity
        count--
      }
      if (emitting) spawn(clock.births, clock.sequenceAdvance, x, y, true)
    },
    draw(d: Draw, sheet: Asset<'sheet'>, offsetX: number, offsetY: number, opacity: number) {
      for (let i = 0; i < count; i++) {
        const at = ((first + i) % capacity) * stride,
          age = ageAt(at)
        paint.opacity = opacity * Math.max(0, 1 - age / lifetime)
        d.sprite(
          sheet,
          frame,
          data[at + field.x] + data[at + field.vx] * age - offsetX,
          data[at + field.y] + data[at + field.vy] * age - offsetY,
          paint
        )
      }
    },
  }
}

// A tick is one scheduled birth. Keep local seconds bounded and shift live
// birth ticks together when crossing a window. An epoch preserves deadlines.
// Fixed 1/Hz updates use integer ratios, variable updates use compensated time.
function emissionClock(rate: number, lifetime: number) {
  let seconds = 0,
    phase = 0,
    correction = 0,
    tick = 0,
    epoch = 0
  let stepRate = 0,
    steps = 0,
    stepOrigin = 0,
    stepRemainder = 0
  const windowTicks = clockWindow * rate
  const maxEpoch = Math.floor(Number.MAX_SAFE_INTEGER / microsPerSecond) - 2 * windowTicks
  const lifetimeTicks = lifetime * rate
  const wholeLifetimeTicks = Math.round(lifetimeTicks)
  const lifetimeMicros = Math.round(lifetime * microsPerSecond)
  const wholeTickLifetime = rate > 0 && lifetime === wholeLifetimeTicks / rate
  const wholeMicroLifetime = lifetime === lifetimeMicros / microsPerSecond

  let births = 0,
    sequenceAdvance = 0
  function continuousAge(wholeTicks: number) {
    return stepRate
      ? (wholeTicks * stepRate + stepRemainder) / (rate * stepRate)
      : (wholeTicks + phase) / rate
  }
  function reached(deadline: number) {
    return seconds > deadline || (seconds === deadline && correction <= 0)
  }

  function secondsAt(at: number) {
    return (epoch + at) / rate - epoch / rate
  }
  function advanceEpoch(amount: number) {
    epoch = epoch + amount <= maxEpoch ? epoch + amount : 0
  }

  function expiredBirth(birth: number) {
    if (stepRate) return continuousAge(tick - birth) >= lifetime
    // Compare absolute times for variable steps. Computing a decimal age
    // by subtracting the birth time can put its exact expiry one ulp late.
    if (wholeTickLifetime) return tick - birth >= wholeLifetimeTicks
    const birthTick = epoch + birth
    const birthday = birthTick / rate
    const deadline = wholeMicroLifetime
      ? (birthTick * microsPerSecond + lifetimeMicros * rate) / (rate * microsPerSecond)
      : birthday + lifetime
    if (deadline === birthday) return continuousAge(tick - birth) >= lifetime
    return reached(deadline - epoch / rate)
  }

  function advance(dt: number) {
    const windows = Math.floor(dt / clockWindow)
    const remainder = dt % clockWindow
    const atTick = seconds === secondsAt(tick) && !correction
    if (windows) advanceEpoch(windows * windowTicks)
    const sum = seconds + remainder
    const sumError = Math.abs(seconds) >= remainder ? seconds - sum + remainder : remainder - sum + seconds
    const residual = sumError - correction
    seconds = sum + residual
    correction = seconds - sum - residual
    const denominator = Math.round(1 / dt)
    let latest: number
    if (denominator <= 1_000_000 && dt === 1 / denominator && (stepRate === denominator || atTick)) {
      // Exact reciprocal steps from a tick boundary share one rational
      // clock, so neither emission nor expiry depends on rounded 1/Hz sums.
      if (stepRate !== denominator) {
        stepRate = denominator
        steps = 0
        stepOrigin = tick
      }
      const numerator = ++steps * rate
      stepRemainder = numerator % stepRate
      latest = stepOrigin + (numerator - stepRemainder) / stepRate
      phase = stepRemainder / stepRate
    } else {
      stepRate = 0
      const nearest = Math.round(seconds * rate)
      latest = Math.max(tick, reached(secondsAt(nearest)) ? nearest : nearest - 1)
      phase = Math.max(0, (seconds - secondsAt(latest) - correction) * rate)
    }
    const completed = latest - tick
    const shift = Math.floor(latest / windowTicks) * windowTicks
    tick = latest - shift
    seconds -= shift / rate
    // Keep absolute deadlines across local clock rebases while their
    // microsecond numerators still fit in exactly represented integers.
    if (shift) advanceEpoch(shift)
    if (stepRate) {
      stepOrigin -= shift
      if (!stepRemainder && steps >= clockWindow * stepRate) {
        steps = 0
        stepOrigin = tick
      }
    }
    // Skip births too old to draw, but advance the seeded sequence for all of them.
    births = windows * windowTicks + completed
    sequenceAdvance = (windows % wrap) * windowTicks + completed
    return shift
  }

  return {
    advance,
    expiredBirth,
    get tick() {
      return tick
    },
    get births() {
      return births
    },
    get sequenceAdvance() {
      return sequenceAdvance
    },
    get liveLimit() {
      return Math.ceil(lifetimeTicks - phase) + 1
    },
    age(birth: number) {
      return continuousAge(tick - birth)
    },
    reset() {
      seconds = phase = correction = tick = epoch = 0
      stepRate = steps = stepOrigin = stepRemainder = 0
      births = sequenceAdvance = 0
    },
  }
}
