const lab = new URLSearchParams(location.search).has('lab')
document.querySelector<HTMLElement>(lab ? '#lab' : '#playback')!.hidden = false
if (lab) {
  const mode = document.querySelector<HTMLAnchorElement>('#mode')!
  mode.href = './world.html'
  mode.textContent = 'Watch story'
  void import('./world')
} else {
  document.querySelector('canvas')!.setAttribute('aria-label', 'Lantern Pass. A young keeper carries a fallen star across the mountains to guide a fishing boat home.')
  void import('./story')
}
