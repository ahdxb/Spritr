import { Spritr } from '../src'
import { loadBay } from './bay'

const canvas = document.querySelector('canvas')!
const status = document.querySelector('p')!
const output = document.querySelector('output')!
const button = document.querySelector('button')!

async function start() {
  const spritr = await Spritr.create(canvas, { virtualWidth: 320, virtualHeight: 180, colorDepth: 4, palette: "default" })
  try {
    const draw = await loadBay(spritr)
    draw()
  } catch (error) {
    spritr.dispose()
    throw error
  }
  button.onclick = () => {
    const small = canvas.classList.toggle('small')
    button.setAttribute('aria-pressed', String(small))
    button.textContent = small ? 'Restore canvas' : 'Small canvas'
  }
  let last: typeof spritr.viewport | undefined
  function update() {
    if (last !== spritr.viewport) {
      last = spritr.viewport
      const { width, height, scale } = last
      output.value = `320×180 → ${width}×${height} px · ${scale}×`
      status.hidden = scale > 0
      status.textContent = last.tooLarge
        ? 'Canvas too large for this GPU. Reduce the canvas size to resume.'
        : 'Canvas too small. Restore or enlarge to at least 320×180 physical pixels.'
    }
    requestAnimationFrame(update)
  }
  update()
}

start().catch(error => {
  status.textContent = 'Spritr could not start. ' + error.message
  button.hidden = true
})
