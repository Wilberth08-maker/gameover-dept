import { useCallback, useEffect, useState } from 'react'

const isInside = () => Boolean((window.history.state as { room?: boolean } | null)?.room)

// Al abrir o recargar la página siempre se empieza frente al espejo, con su apertura
if (isInside()) window.history.replaceState(null, '')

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
    window.history.pushState({ room: true }, '')
    setInside(true)
  }, [])

  const leave = useCallback(() => {
    if (isInside()) window.history.back()
  }, [])

  return { inside, enter, leave }
}
