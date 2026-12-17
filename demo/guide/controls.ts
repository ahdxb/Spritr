import { Spritr } from '../../src'
import { colours } from '../story-art'

export type Screen = Awaited<ReturnType<typeof Spritr.create>>
export type Exercise = (screen: Screen, ui: Controls) => Promise<void | (() => void)>

export function openScreen(canvas: HTMLCanvasElement, palette = colours, alphaBits: 1 | 2 | 4 | 8 = 8) {
  return Spritr.create(canvas, { virtualWidth: 256, virtualHeight: 144, colorDepth: 4, palette, alphaBits })
}

export class Controls {
  constructor(readonly host: HTMLElement) {}

  private field(name: string, input: HTMLElement) {
    const field = document.createElement('div')
    field.className = 'control'
    const label = document.createElement('label')
    input.id = 'control-' + this.host.childElementCount
    label.htmlFor = input.id
    label.textContent = name
    field.append(label, input)
    this.host.append(field)
  }

  range(name: string, min: number, max: number, step: number, value: number, change?: (n: number) => void) {
    const input = document.createElement('input')
    input.type = 'range'
    Object.assign(input, { min, max, step, value })
    this.field(name, input)
    if (change) input.oninput = () => change(input.valueAsNumber)
    return input
  }

  select<T extends string>(name: string, options: ReadonlyArray<readonly [T, string]>, change: (value: T) => void) {
    const select = document.createElement('select')
    for (const [value, label] of options) select.add(new Option(label, value))
    this.field(name, select)
    select.onchange = () => change(select.value as T)
    return select
  }

  button(text: string, click?: () => void) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = text
    if (click) button.onclick = click
    this.host.append(button)
    return button
  }

  output() {
    const output = document.createElement('output')
    this.host.append(output)
    return output
  }
}
