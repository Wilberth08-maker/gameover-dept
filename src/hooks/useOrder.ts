import { useCallback, useEffect, useState } from 'react'
import type { Order } from '../lib/whatsapp'

/** El ticket abierto. Suma una entrada al historial: "atrás" en Android lo cierra sin salir de la vista. */
export function useOrder() {
  const [order, setOrder] = useState<Order | null>(null)

  const open = useCallback((next: Order) => {
    window.history.pushState({ ...window.history.state, ticket: true }, '')
    setOrder(next)
  }, [])
  const close = useCallback(() => window.history.back(), [])

  useEffect(() => {
    if (!order) return
    const onPop = () => setOrder(null)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [order])

  return { order, open, close }
}
