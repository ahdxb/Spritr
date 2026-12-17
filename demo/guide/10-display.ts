import { displayDefaults, type Display } from '../../src'
import { loadStory } from '../story-art'
import { stage } from '../story-stage'
import type { Exercise } from './controls'

export const run: Exercise = async (screen, ui) => {
  const draw = stage(screen, await loadStory(screen))
  draw(46)
  let preset: Display['preset'] = 'pixelPerfect'
  function present() {
    screen.setDisplay(preset === 'arcadeCRT' ? { preset, glow: glow.valueAsNumber } : { preset })
  }
  ui.select('Display preset', [
    ['pixelPerfect', 'Pixel Perfect'], ['arcadeCRT', 'Arcade CRT'],
    ['rgbMonitor', 'RGB Monitor'], ['greenPhosphor', 'Green Phosphor'],
    ['retroHandheld', 'Retro Handheld'], ['colorHandheld', 'Colour Handheld'],
  ], choice => {
    preset = choice
    glow.disabled = preset !== 'arcadeCRT'
    present()
  })
  const glow = ui.range('Arcade CRT glow', 0, 1, .05, displayDefaults.arcadeCRT.glow, present)
  glow.disabled = true
}
