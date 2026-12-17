import { loadStory } from '../story-art'
import { duration, connectStoryPlayer } from '../story-player'
import { stage } from '../story-stage'
import type { Exercise } from './controls'

export const run: Exercise = async (screen, ui) => {
  const draw = stage(screen, await loadStory(screen))
  const seek = ui.range('Story time in seconds', 0, duration, .01, 0)
  const toggle = ui.button('Play')
  const clock = ui.output()
  return connectStoryPlayer(draw, seek, toggle, clock)
}
