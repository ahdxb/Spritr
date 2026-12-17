import { displayDefaults, type Display } from '../src'

const labels: Record<string, string> = {
  scanlines: 'Scanline intensity', glow: 'Glow', saturation: 'Saturation',
  sharpness: 'Sharpness', brightness: 'Brightness', grid: 'Grid intensity', contrast: 'Contrast',
}

export function displayPanel(apply: (options: Display) => void) {
  const select = document.querySelector<HTMLSelectElement>('#preset')!
  const tuning = document.querySelector<HTMLElement>('#tuning')!
  const actions = document.querySelector<HTMLElement>('#actions')!
  const compare = document.querySelector<HTMLButtonElement>('#compare')!
  const reset = document.querySelector<HTMLButtonElement>('#reset')!
  const note = document.querySelector<HTMLElement>('#display-note')!
  const saved = new Map<string, Record<string, number>>()
  let scale = 0

  function updateNote() {
    note.textContent = select.value === 'pixelPerfect' ? 'Choose a style to tune the display.'
      : scale === 1 ? 'At 1×, scanlines and the grid are off.'
      : 'Pause to compare the same frame.'
  }

  function render() {
    const preset = select.value as Display['preset']
    const values = saved.get(preset) ?? { ...displayDefaults[preset] }
    saved.set(preset, values)
    const original = preset === 'pixelPerfect'
    actions.hidden = original
    updateNote()
    function show(bypass: boolean) {
      compare.setAttribute('aria-pressed', String(bypass))
      compare.textContent = bypass ? 'Restore ' + select.selectedOptions[0].text : 'Show Pixel Perfect'
      apply(bypass ? { preset: 'pixelPerfect' } : { preset, ...values })
    }
    compare.onclick = () => show(compare.getAttribute('aria-pressed') !== 'true')
    reset.onclick = () => {
      saved.delete(preset)
      render()
    }
    tuning.replaceChildren()
    for (const [key, value] of Object.entries(values)) {
      const label = document.createElement('label')
      const number = document.createElement('span')
      const input = document.createElement('input')
      input.type = 'range'
      input.value = String(Math.round(value * 100))
      number.textContent = input.value + '%'
      input.setAttribute('aria-label', labels[key])
      input.oninput = () => {
        number.textContent = input.value + '%'
        values[key] = input.valueAsNumber / 100
        show(false)
      }
      label.append(labels[key], number, input)
      tuning.append(label)
    }
    show(false)
  }
  select.disabled = false
  select.onchange = render
  return (next: number) => {
    if (scale === next) return
    scale = next
    updateNote()
  }
}
