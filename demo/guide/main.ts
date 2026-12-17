import { Controls, openScreen, type Exercise } from './controls'
import './guide.css'

type Chapter = readonly [string, string, () => Promise<{ run: Exercise }>]

const chapters: readonly Chapter[] = [
  ['Understanding the virtual console', 'Clear to the night colour, then compare the star at x = 126.5 under the two rounding rules.', () => import('./01-console')],
  ['Creating your first scene', 'Slide the keeper right along the trail. The mountains and opening caption hold their positions.', () => import('./02-first-scene')],
  ['Preparing artwork and palettes', 'Compare the gold and sea-green lantern glass. The strip across the sky shows all 16 source colours in index order.', () => import('./03-artwork')],
  ['Sprites and animation', 'Scrub Walk time and compare the two frame rates. The keeper travels at 30 virtual pixels per second in both modes.', () => import('./04-animation')],
  ['Layers, cameras and parallax', 'Move the camera to 30. The sky stays put, the ridges move 10 and 15 pixels, and the trail moves 30.', () => import('./05-parallax')],
  ['Building worlds with tilemaps', 'Follow the rows of reused tiles. At the right edge, outside cells are empty and the submitted cell count falls.', () => import('./06-tilemaps')],
  ['Transparency and colour blending', 'Compare the halo edge over the ridge in each blend mode. Use the opacity slider to find where the palette steps become obvious.', () => import('./07-blending')],
  ['Particles, smoke and atmospheric effects', 'Catch a star, then step time to see the burst spread. Stop the smoke and keep stepping until the last puff fades.', () => import('./08-particles')],
  ['Lighting and shadows', 'Move the lantern across the masonry. Its shadow changes sides while the mountains and caption retain their colours.', () => import('./09-lighting')],
  ['Retro display effects', 'Compare the lit beacon in several styles, then select Pixel Perfect to restore the frame at 46 seconds.', () => import('./10-display')],
  ['Performance and resource management', 'Remove the keeper and release the scene. Resize the canvas to see the stored frame presented again.', () => import('./11-resources')],
  ['Building Lantern Pass from scratch', 'Seek to 29, 38 and 46 seconds to compare the extinguished star, gathering fireflies and lit beacon. Seek to 1:00 and replay.', () => import('./12-short')],
]

const requested = Number(new URLSearchParams(location.search).get('chapter'))
const chapter = Number.isInteger(requested) && requested >= 1 && requested <= chapters.length ? requested : 1
const [title, instructions, load] = chapters[chapter - 1]
const heading = document.querySelector('h1')!
const status = document.querySelector<HTMLElement>('#status')!
const canvas = document.querySelector('canvas')!
const picker = document.querySelector<HTMLSelectElement>('#chapter')!
document.title = title + ' · Spritr Developer Guide'
heading.textContent = title
canvas.setAttribute('aria-label', 'Lantern Pass exercise for ' + title.toLowerCase())
document.querySelector('#instructions')!.textContent = instructions
for (const [i, [name]] of chapters.entries()) picker.add(new Option(name, String(i + 1)))
picker.value = String(chapter)

async function start() {
  const { run } = await load()
  const screen = await openScreen(canvas)
  let disconnect: (() => void) | void
  function dispose() {
    disconnect?.()
    screen.dispose()
  }
  addEventListener('pagehide', event => { if (!event.persisted) dispose() })
  try {
    disconnect = await run(screen, new Controls(document.querySelector('#controls')!))
    document.querySelector('fieldset')!.disabled = false
    status.hidden = true
  } catch (error) {
    dispose()
    throw error
  }
}

start().catch(error => { status.textContent = error instanceof Error ? error.message : String(error) })
