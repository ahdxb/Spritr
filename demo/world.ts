import { Spritr, type Display } from '../src'
import { loadWorldArt, palette } from './world-art'
import { distant, nearby, sky, terrain } from './world-map'
import './world.css'

const canvas = document.querySelector('canvas')!
const status = document.querySelector<HTMLParagraphElement>('#status')!
const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!
const select = (id: string) => document.querySelector<HTMLSelectElement>('#' + id)!
const slider = document.querySelector<HTMLInputElement>('#camera')!

async function start() {
  const params = new URLSearchParams(location.search)
  const alpha = select('alpha')
  const requested = Number(params.get('alpha'))
  const alphaBits = requested === 1 || requested === 2 || requested === 4 ? requested : 8
  alpha.value = String(alphaBits)
  const screen = await Spritr.create(canvas, { virtualWidth: 256, virtualHeight: 144, colorDepth: 4, palette, alphaBits })
  let frame = 0
  const cleanup = () => { cancelAnimationFrame(frame); screen.dispose() }
  addEventListener('pagehide', event => { if (!event.persisted) cleanup() })
  try {
    const { sheet, sprites, font } = await loadWorldArt(screen)
    const scene = screen.createScene()
    // At 30 virtual pixels per second these layers move at 0, 10 and 15.
    scene.addLayer({ scrollX: 0, scrollY: 0, lit: false }).addTilemap(sheet, sky, { x: 0, y: 0 })
    scene.addLayer({ scrollX: 1 / 3, lit: false }).addTilemap(sheet, distant, { x: 0, y: 70 })
    scene.addLayer({ scrollX: 1 / 2, lit: false }).addTilemap(sheet, nearby, { x: 0, y: 80 })
    const ground = scene.addLayer()
    ground.addTilemap(sheet, terrain, { x: 0, y: 0 })
    const lantern = ground.addSprite(sprites, { x: 0, y: 90, frame: 2 })
    const effects = scene.addLayer()
    const sparks = effects.addEmitter(sprites, {
      x: 0, y: 84, lifetime: .65, capacity: 96, velocityY: -18, spreadX: 45, spreadY: 40, seed: 37,
    })
    const smoke = effects.addEmitter(sprites, {
      x: 0, y: 98, frame: 1, rate: 36, lifetime: 2.6, opacity: .9,
      capacity: 128, velocityX: 10, velocityY: -18, spreadX: 8, spreadY: 6, seed: 581,
    })
    const hud = scene.addLayer({ space: 'screen' }).addText(font, 'SCORE 0', { x: 8, y: 8 })
    sheet.dispose()
    sprites.dispose()
    font.dispose()

    const light = select('light'), blend = select('blend'), rounding = select('round'), display = select('display')
    const pause = button('pause'), smokeButton = button('smoke')
    const lightModes = ['continuous', 'palette'] as const
    let time = 0, score = 0, paused = false, last: number | undefined

    function render(dt = 0) {
      const x = scene.camera.x + 96 + Math.sin(time * 1.15) * 24
      lantern.x = x - 3
      smoke.x = Math.floor((scene.camera.x + 112) / 256) * 256 + 112
      const mode = lightModes.find(mode => mode === light.value)
      scene.setLighting(mode ? { mode, ambient: .22, lights: [{ x, y: 93, radius: 104, strength: .9 }] } : undefined)
      if (dt) scene.update(dt)
      scene.draw()
    }
    function animate(now: number) {
      const dt = paused || last === undefined ? 0 : Math.min(.05, (now - last) / 1000)
      last = now
      if (dt) {
        time += dt
        scene.camera.x = scene.camera.x + dt * 30
        if (scene.camera.x > Number(slider.max)) scene.camera.x = 0
        slider.value = String(scene.camera.x)
        render(dt)
      }
      frame = requestAnimationFrame(animate)
    }

    slider.oninput = () => { scene.camera.x = Number(slider.value); render() }
    pause.onclick = () => {
      paused = !paused
      pause.textContent = paused ? 'Resume' : 'Pause'
    }
    button('collect').onclick = () => {
      sparks.x = lantern.x
      sparks.burst(32)
      hud.text = 'SCORE ' + ++score
      render()
    }
    smokeButton.onclick = () => {
      if (smoke.emitting) smoke.stop()
      else smoke.start()
      smokeButton.textContent = smoke.emitting ? 'Stop smoke' : 'Start smoke'
    }
    button('clear').onclick = () => { smoke.clear(); sparks.clear(); render() }
    light.onchange = () => render()
    blend.onchange = () => { screen.settings.quantizeBlending = blend.value === 'strict'; render() }
    rounding.onchange = () => { screen.settings.pixelRounding = rounding.value === 'floor' ? 'floor' : 'nearest'; render() }
    display.onchange = () => screen.setDisplay({ preset: display.value as Display['preset'] })
    alpha.onchange = () => {
      params.set('alpha', alpha.value)
      location.search = params.toString()
    }
    smoke.start()
    render()
    document.querySelector<HTMLFieldSetElement>('#lab')!.disabled = false
    status.hidden = true
    frame = requestAnimationFrame(animate)
  } catch (error) {
    cleanup()
    throw error
  }
}

start().catch(error => { status.textContent = error instanceof Error ? error.message : String(error) })
