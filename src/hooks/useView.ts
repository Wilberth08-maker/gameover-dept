import { useCallback, useEffect, useState } from 'react'
import { DROPS } from '../data/drops'
import { sharedCode } from '../lib/shareLink'

export const VIEWS = ['studio', 'barber', 'drops', 'saved'] as const
export type View = (typeof VIEWS)[number]

function fromHash(): View {
  const hash = window.location.hash.slice(1).split('/')[0]
  return VIEWS.find((view) => view === hash) ?? 'studio'
}

/** Pieza abierta en `#drops/CAM-017`. */
const itemFromHash = () => window.location.hash.split('/')[1] || null

/** Una pieza abierta siempre tiene su lista detrás en el historial. */
const hasListBehind = () => Boolean((window.history.state as { over?: boolean } | null)?.over)

// Enlace compartido: /p/CAM-017 o /?item=CAM-017 abren esa prenda. Si ya no está en el catálogo, se ve el rack
const shared = sharedCode(window.location)
/** Código de un enlace cuya prenda ya no está en el catálogo. */
export const RETIRED = shared && /^[A-Z]{3}-\d{3}$/.test(shared) && !DROPS.some((drop) => drop.code === shared) ? shared : null
if (shared) window.history.replaceState(null, '', DROPS.some((drop) => drop.code === shared) ? `/#drops/${shared}` : '/#drops')

// Quien entra directo a #drops/CAM-017 regresa al rack con "atrás", no sale de la web
if (itemFromHash() && !hasListBehind()) {
  const { hash } = window.location
  window.history.replaceState(null, '', `#${fromHash()}`)
  window.history.pushState({ over: true }, '', hash)
}

/** La vista vive en el hash: el botón "atrás" de Android navega en vez de cerrar la web. */
export function useView() {
  const [view, setView] = useState<View>(fromHash)
  const [item, setItem] = useState(itemFromHash)

  const sync = useCallback(() => {
    setView(fromHash())
    setItem(itemFromHash())
  }, [])

  useEffect(() => {
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [sync])

  const go = useCallback(
    (next: View, code?: string) => {
      if (!code) {
        window.location.hash = next
        return
      }
      if (fromHash() !== next) window.history.pushState(null, '', `#${next}`)
      window.history.pushState({ over: true }, '', `#${next}/${code}`)
      sync()
    },
    [sync],
  )

  /** Cambia de pieza sin sumar al historial: "atrás" sigue regresando al rack con un solo toque. */
  const swap = useCallback(
    (code: string) => {
      window.history.replaceState(window.history.state, '', `#${fromHash()}/${code}`)
      sync()
    },
    [sync],
  )

  /** Cierra la pieza abierta igual que el botón "atrás". */
  const closeItem = useCallback(() => {
    if (hasListBehind()) window.history.back()
    else window.location.hash = fromHash()
  }, [])

  return { view, item, go, swap, closeItem }
}
