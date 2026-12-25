import { useCallback, useEffect, useState } from 'react'

/**
 * Identifica esta carga de la página. El historial sobrevive a una recarga: sin esto, "atrás" caía
 * directo dentro del estudio, sin espejo ni apertura.
 */
const VISIT = performance.timeOrigin

const isInside = () => (window.history.state as { room?: number } | null)?.room === VISIT

/** Estar dentro del espejo es una entrada del historial: "atrás" en Android sale al espejo, no de la web. */
export function useMirrorRoom() {
  const [inside, setInside] = useState(isInside)

  useEffect(() => {
    const sync = () => setInside(isInside())
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  const enter = useCallback(() => {
    if (isInside()) return
    window.history.pushState({ room: VISIT }, '')
    setInside(true)
  }, [])

  const leave = useCallback(() => {
    if (isInside()) window.history.back()
  }, [])

  return { inside, enter, leave }
}
