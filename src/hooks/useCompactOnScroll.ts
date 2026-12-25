import { useEffect, useState } from 'react'

/** Recorrido mínimo en un mismo sentido: ignora el temblor del dedo. */
const THRESHOLD = 24

/** true al bajar por la página; false al subir, al llegar arriba o al cambiar `resetKey`. */
export function useCompactOnScroll(resetKey: string) {
  const [compact, setCompact] = useState(false)

  useEffect(() => {
    setCompact(false)
    let anchor = window.scrollY

    const onScroll = () => {
      // iOS rebota con valores negativos o mayores al máximo
      const max = document.documentElement.scrollHeight - window.innerHeight
      const y = Math.min(Math.max(window.scrollY, 0), Math.max(max, 0))
      if (y < THRESHOLD) {
        anchor = y
        setCompact(false)
      } else if (y - anchor > THRESHOLD) {
        anchor = y
        setCompact(true)
      } else if (anchor - y > THRESHOLD) {
        anchor = y
        setCompact(false)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [resetKey])

  return compact
}
