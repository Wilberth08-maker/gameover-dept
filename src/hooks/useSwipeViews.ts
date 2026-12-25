import { useEffect, useRef } from 'react'
import { VIEWS, type View } from './useView'

/** Un deslizón rápido cambia de vista; un arrastre lento no: así se juega con el reflejo del espejo. */
const MAX_MS = 450
const MIN_PX = 60
/** Cuánto más horizontal que vertical debe ser: bajar por la página no cambia de vista. */
const SLOPE = 1.8
/** Las orillas de la pantalla son del gesto "atrás" del teléfono. */
const EDGE_PX = 24
/** Zonas con su propio gesto. */
const OWN_GESTURE = 'dialog, nav, input, [data-own-gesture]'

/** Lista que se desliza de lado bajo el dedo (un tubo del rack o los filtros), si la hay. */
function sideScroller(target: Element) {
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return el
  }
  return null
}

/**
 * Pasa a la vista de al lado deslizando en cualquier parte de la pantalla.
 * Usa eventos táctiles y no de puntero: el navegador cancela los de puntero en cuanto desplaza un tubo.
 */
export function useSwipeViews(view: View, enabled: boolean, onSelect: (view: View) => void) {
  const select = useRef(onSelect)
  select.current = onSelect

  useEffect(() => {
    if (!enabled) return
    let start: { x: number; y: number; at: number; back: boolean; ahead: boolean } | null = null

    const onStart = (event: TouchEvent) => {
      start = null
      const target = event.target as Element
      const { clientX: x, clientY: y } = event.touches[0]
      if (event.touches.length > 1 || x < EDGE_PX || x > window.innerWidth - EDGE_PX || target.closest(OWN_GESTURE)) return
      const list = sideScroller(target)
      start = {
        x,
        y,
        at: event.timeStamp,
        // Sobre un tubo, solo si ya estaba en esa orilla: si no, el gesto es para ver más ropa
        back: !list || list.scrollLeft <= 2,
        ahead: !list || list.scrollLeft >= list.scrollWidth - list.clientWidth - 2,
      }
    }
    const onEnd = (event: TouchEvent) => {
      const from = start
      start = null
      if (!from || event.touches.length > 0) return
      const dx = event.changedTouches[0].clientX - from.x
      const dy = event.changedTouches[0].clientY - from.y
      if (event.timeStamp - from.at > MAX_MS || Math.abs(dx) < MIN_PX || Math.abs(dx) < Math.abs(dy) * SLOPE) return
      if (dx > 0 ? !from.back : !from.ahead) return
      const next = VIEWS[VIEWS.indexOf(view) + (dx > 0 ? -1 : 1)]
      if (next) select.current(next)
    }
    const onCancel = () => (start = null)

    const passive = { passive: true }
    window.addEventListener('touchstart', onStart, passive)
    window.addEventListener('touchend', onEnd, passive)
    window.addEventListener('touchcancel', onCancel, passive)
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', onCancel)
    }
  }, [view, enabled])
}
