import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useReducedMotion } from 'framer-motion'

/**
 * Entrada de una sección desde el lado donde está en el Dock (1 derecha, -1 izquierda).
 * La mueve la tarjeta gráfica y nunca cambia de tamaño: escalar obligaba a redibujar concreto y pintura en cada cuadro.
 */
export function Slide({ active, side, children }: { active: boolean; side: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const from = useRef(side)
  from.current = side

  useLayoutEffect(() => {
    if (!active || !from.current || reduced) return
    const move = box.current!.animate(
      [
        { transform: `translate3d(${from.current * 72}px, 0, 0)`, opacity: 0 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ],
      { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' },
    )
    return () => move.cancel()
  }, [active, reduced])

  return (
    <div ref={box} className={active ? 'flex flex-1 flex-col' : 'hidden'}>
      {children}
    </div>
  )
}
