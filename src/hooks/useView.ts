import { useCallback, useEffect, useState } from 'react'

export const VIEWS = ['studio', 'barber', 'drops', 'saved'] as const
export type View = (typeof VIEWS)[number]

function fromHash(): View {
  const hash = window.location.hash.slice(1).split('/')[0]
  return VIEWS.find((view) => view === hash) ?? 'studio'
}

/** Pieza abierta en `#drops/CAM-017`. */
const itemFromHash = () => window.location.hash.split('/')[1] ?? null

/** La vista vive en el hash: el botón "atrás" de Android navega en vez de cerrar la web. */
export function useView() {
  const [view, setView] = useState<View>(fromHash)
  const [item, setItem] = useState(itemFromHash)

  useEffect(() => {
    const sync = () => {
      setView(fromHash())
      setItem(itemFromHash())
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const go = useCallback((next: View, code?: string) => {
    window.location.hash = code ? `${next}/${code}` : next
  }, [])

  return { view, item, go }
}
