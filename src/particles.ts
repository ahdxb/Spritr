import type { Asset, Draw, Paint } from './drawing'

export interface ParticleOptions {
  capacity?: number
  frame?: number
  rate?: number
  lifetime: number
  velocityX?: number
  velocityY?: number
  spreadX?: number
  spreadY?: number
  seed?: number
}

const maxParticles = 4096
const stride = 6
const wrap = 2 ** 32
const clockWindow = 256
const microsPerSecond = 1_000_000

function sample(value: number) {
  value = Math.imul(value ^ value >>> 16, 0x21f0aaad)
  value = Math.imul(value ^ value >>> 15, 0x735a2d97)
  return ((value ^ value >>> 15) >>> 0) / wrap * 2 - 1
}

export function particles({
  capacity = 128, frame = 0, rate = 0, lifetime, velocityX = 0, velocityY = 0,
  spreadX = 0, spreadY = 0, seed = 0,
}: ParticleOptions, frames: number) {
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > maxParticles)
    throw RangeError('Invalid particle capacity.')
  if (!Number.isInteger(rate) || rate < 0 || rate > maxParticles)
    throw RangeError('Invalid particle emission rate.')
  if (!Number.isInteger(frame) || frame < 0 || frame >= frames)
    throw RangeError('Invalid particle frame.')
  if (!Number.isFinite(lifetime) || lifetime <= 0 || lifetime > 60 ||
      ![velocityX, velocityY, spreadX, spreadY].every(Number.isFinite) || spreadX < 0 || spreadY < 0 ||
      !Number.isInteger(seed) || seed < 0 || seed >= wrap)
    throw RangeError('Invalid particle motion or seed.')

  let data = new Float64Array(capacity * stride)
  let first = 0, count = 0, emitted = seed
  let seconds = 0, phase = 0, correction = 0, tick = 0, epoch = 0
  let stepRate = 0, steps = 0, stepOrigin = 0, stepRemainder = 0
  const windowTicks = clockWindow * rate
  const maxEpoch = Math.floor(Number.MAX_SAFE_INTEGER / microsPerSecond) - 2 * windowTicks
  const lifetimeTicks = lifetime * rate
  const wholeLifetimeTicks = Math.round(lifetimeTicks)
  const lifetimeMicros = Math.round(lifetime * microsPerSecond)
  const wholeTickLifetime = rate > 0 && lifetime === wholeLifetimeTicks / rate
  const wholeMicroLifetime = lifetime === lifetimeMicros / microsPerSecond
  let emitting = false
  const paint: Paint = {}
  function check() {
    if (!data.length) throw Error('Emitter removed.')
  }

  function continuousAge(wholeTicks: number) {
    return stepRate ? (wholeTicks * stepRate + stepRemainder) / (rate * stepRate) : (wholeTicks + phase) / rate
  }
  function ageAt(at: number) {
    return Number.isNaN(data[at + 5]) ? continuousAge(tick - data[at + 4]) : data[at + 4]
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

  function spawn(total: number, advance: number, x: number, y: number, continuous = false) {
    let added = Math.min(total, capacity)
    if (continuous) {
      // Use the same age calculation for newly emitted and existing particles.
      added = Math.min(added, Math.ceil(lifetimeTicks - phase) + 1)
      while (added && expiredBirth(tick - added + 1)) added--
    }
    emitted = (emitted + advance) >>> 0
    if (!added) return
    const dropped = Math.max(0, count + added - capacity)
    first = (first + dropped) % capacity
    count -= dropped
    for (let i = 0; i < added; i++) {
      const at = ((first + count + i) % capacity) * stride
      const id = emitted - added + i
      data[at] = x
      data[at + 1] = y
      data[at + 2] = velocityX + sample(id * 2) * spreadX
      data[at + 3] = velocityY + sample(id * 2 + 1) * spreadY
      // A continuous birth records its integer tick. A burst stores elapsed
      // seconds and a compensation term. NaN distinguishes the two entries.
      data[at + 4] = continuous ? tick - added + i + 1 : 0
      data[at + 5] = continuous ? NaN : 0
    }
    count += added
  }

  return {
    get count() { return count },
    get emitting() { return emitting },
    start() { check(); emitting = rate > 0 },
    stop() {
      check()
      for (let i = 0; i < count; i++) {
        const at = ((first + i) % capacity) * stride
        if (!Number.isNaN(data[at + 5])) continue
        data[at + 4] = ageAt(at)
        data[at + 5] = 0
      }
      emitting = false
      seconds = phase = correction = tick = epoch = 0
      stepRate = steps = stepOrigin = stepRemainder = 0
    },
    clear() { check(); first = count = 0 },
    dispose() { emitting = false; first = count = 0; data = new Float64Array(0) },
    burst(amount: number, x: number, y: number) {
      check()
      if (!Number.isSafeInteger(amount) || amount < 0) throw RangeError('Invalid burst count.')
      // Bursts have a single birth time, even on an emitter that also has a rate.
      spawn(amount, amount % wrap, x, y)
    },
    update(dt: number, x: number, y: number) {
      if (!dt) return
      if (dt >= lifetime) first = count = 0
      let windows = 0, shift = 0, completed = 0
      if (emitting) {
        windows = Math.floor(dt / clockWindow)
        const remainder = dt % clockWindow
        const atTick = seconds === secondsAt(tick) && !correction
        if (windows) advanceEpoch(windows * windowTicks)
        const sum = seconds + remainder
        const sumError = Math.abs(seconds) >= remainder ? (seconds - sum) + remainder : (remainder - sum) + seconds
        const residual = sumError - correction
        seconds = sum + residual
        correction = (seconds - sum) - residual
        const denominator = Math.round(1 / dt)
        let latest: number
        if (denominator <= 1_000_000 && dt === 1 / denominator &&
            (stepRate === denominator || atTick)) {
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
          phase = Math.max(0, ((seconds - secondsAt(latest)) - correction) * rate)
        }
        completed = latest - tick
        shift = Math.floor(latest / windowTicks) * windowTicks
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
      }
      for (let i = 0; i < count; i++) {
        const at = ((first + i) % capacity) * stride
        if (Number.isNaN(data[at + 5])) {
          data[at + 4] -= shift
          continue
        }
        const delta = dt - data[at + 5]
        const next = data[at + 4] + delta
        data[at + 5] = (next - data[at + 4]) - delta
        data[at + 4] = next
      }
      while (count) {
        const at = first * stride
        const expired = Number.isNaN(data[at + 5]) ? expiredBirth(data[at + 4]) : data[at + 4] >= lifetime
        if (!expired) break
        first = (first + 1) % capacity
        count--
      }
      if (emitting) spawn(windows * windowTicks + completed, (windows % wrap) * windowTicks + completed, x, y, true)
    },
    draw(d: Draw, sheet: Asset<'sheet'>, offsetX: number, offsetY: number, opacity: number) {
      for (let i = 0; i < count; i++) {
        const at = ((first + i) % capacity) * stride, age = ageAt(at)
        paint.opacity = opacity * Math.max(0, 1 - age / lifetime)
        d.sprite(sheet, frame, data[at] + data[at + 2] * age - offsetX,
          data[at + 1] + data[at + 3] * age - offsetY, paint)
      }
    },
  }
}
