import { useCallback, useEffect, useState } from 'react'
import type { Order } from '../lib/whatsapp'

/** Si el teléfono recargó la página con el ticket abierto (p. ej. al volver de WhatsApp), quedaba un "atrás" que no hacía nada. */
let leftover = Boolean((window.history.state as { ticket?: boolean } | null)?.ticket)

/** El ticket abierto. Suma una entrada al historial: "atrás" en Android lo cierra sin salir de la vista. */
export function useOrder() {
  const [order, setOrder] = useState<Order | null>(null)

  const open = useCallback((next: Order) => {
    window.history.pushState({ ...window.history.state, ticket: true }, '')
    setOrder(next)
  }, [])
  const close = useCallback(() => window.history.back(), [])

  useEffect(() => {
    if (!leftover) return
    leftover = false
    window.history.back()
  }, [])

  useEffect(() => {
    if (!order) return
    const onPop = () => setOrder(null)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [order])

  return { order, open, close }
}
