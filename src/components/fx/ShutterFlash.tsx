import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

/** Mínimo entre destellos: evita parpadeo rápido, riesgoso para personas fotosensibles. */
const COOLDOWN_MS = 900

/** Destello de cámara cada vez que cambia `trigger`. */
export function ShutterFlash({ trigger }: { trigger: string }) {
  const reduced = useReducedMotion()
  const previous = useRef(trigger)
  const last = useRef(0)
  const [shot, setShot] = useState(0)

  useEffect(() => {
    if (previous.current === trigger) return
    previous.current = trigger
    const now = performance.now()
    if (reduced || now - last.current < COOLDOWN_MS) return
    last.current = now
    setShot((n) => n + 1)
  }, [trigger, reduced])

  if (shot === 0) return null
  return (
    <motion.div
      key={shot}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-30"
      style={{
        background: 'radial-gradient(circle at 50% 38%, #F4F4F5 0%, rgba(244,244,245,.55) 38%, rgba(244,244,245,.08) 100%)',
      }}
      initial={{ opacity: 0.75 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.42, ease: 'easeOut' }}
    />
  )
}
