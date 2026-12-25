import { useCallback, useEffect, useState } from 'react'

export const VIEWS = ['studio', 'barber', 'drops', 'saved'] as const
export type View = (typeof VIEWS)[number]

function fromHash(): View {
  const hash = window.location.hash.slice(1)
  return VIEWS.find((view) => view === hash) ?? 'studio'
}

/** La vista vive en el hash: el botón "atrás" de Android navega en vez de cerrar la web. */
export function useView() {
  const [view, setView] = useState<View>(fromHash)

  useEffect(() => {
    const sync = () => setView(fromHash())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const go = useCallback((next: View) => {
    window.location.hash = next
  }, [])

  return { view, go }
}
