export const duration = 60

export function connectStoryPlayer(
  draw: (seconds: number) => void,
  seek: HTMLInputElement,
  toggle: HTMLButtonElement,
  clock: HTMLOutputElement,
) {
  let frame = 0
  let time = 0, origin = 0, playing = false

  function show(t: number) {
    time = Math.min(duration, Math.max(0, t))
    draw(time)
    seek.value = String(time)
    clock.value = time === duration ? '1:00' : '0:' + String(Math.floor(time)).padStart(2, '0')
    if (time === duration) toggle.textContent = 'Replay'
  }
  function tick(now: number) {
    show((now - origin) / 1000)
    if (time < duration) frame = requestAnimationFrame(tick)
    else playing = false
  }
  function pause() {
    cancelAnimationFrame(frame)
    playing = false
    toggle.textContent = 'Resume'
  }
  function play() {
    if (time === duration) show(0)
    origin = performance.now() - time * 1000
    playing = true
    toggle.textContent = 'Pause'
    frame = requestAnimationFrame(tick)
  }
  function visibilityChanged() {
    if (document.hidden && playing) pause()
  }

  seek.max = String(duration)
  show(0)
  toggle.textContent = 'Play'
  toggle.onclick = () => playing ? pause() : play()
  seek.oninput = () => { pause(); show(Number(seek.value)) }
  document.addEventListener('visibilitychange', visibilityChanged)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden) play()

  return () => {
    cancelAnimationFrame(frame)
    toggle.onclick = null
    seek.oninput = null
    document.removeEventListener('visibilitychange', visibilityChanged)
  }
}
