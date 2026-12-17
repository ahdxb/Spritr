import { Spritr } from '../src'
import { colours, loadStory } from './story-art'
import { stage } from './story-stage'
import { connectStoryPlayer } from './story-player'
import './world.css'

async function start() {
  const canvas = document.querySelector('canvas')!
  const status = document.querySelector<HTMLElement>('#status')!
  const screen = await Spritr.create(canvas, { virtualWidth: 256, virtualHeight: 144, colorDepth: 4, palette: colours })
  let disconnect: (() => void) | undefined
  function dispose() {
    disconnect?.()
    screen.dispose()
  }
  addEventListener('pagehide', event => { if (!event.persisted) dispose() })
  try {
    const draw = stage(screen, await loadStory(screen))
    disconnect = connectStoryPlayer(
      draw,
      document.querySelector<HTMLInputElement>('#time')!,
      document.querySelector<HTMLButtonElement>('#toggle')!,
      document.querySelector('output')!,
    )
    status.hidden = true
    document.querySelector<HTMLFieldSetElement>('#playback')!.disabled = false
  } catch (error) {
    dispose()
    throw error
  }
}

start().catch(error => { document.querySelector('#status')!.textContent = String(error) })
