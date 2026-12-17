import type { Screen } from '../src'

// Preserve a suspended page when the browser keeps it for back/forward navigation.
export function onPageExit(screen: Screen, disconnect: () => void) {
  function hide(event: PageTransitionEvent) {
    if (!event.persisted) dispose()
  }
  function dispose() {
    window.removeEventListener('pagehide', hide)
    try {
      disconnect()
    } finally {
      screen.dispose()
    }
  }
  window.addEventListener('pagehide', hide)
  return dispose
}
