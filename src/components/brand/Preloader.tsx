import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { GoLogo } from './GoLogo'

const MIN_MS = 1100
const MAX_MS = 3000
/** Tope para esperar también a la escena: después se muestra PRESS START y termina de cargar detrás. */
const SCENE_MS = 7000

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Espera las fuentes reales y, en la portada, la escena (`ready`), con un tope para no retener a nadie con mala señal.
 * Armar la escena congela la página unos segundos la primera vez: así ocurre aquí y no a media película.
 */
export function Preloader({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const scene = useRef<() => void>(() => undefined)
  const isReady = useRef(ready)
  useEffect(() => {
    isReady.current = ready
    if (ready) scene.current()
  }, [ready])

  useEffect(() => {
    let active = true
    const fonts = Promise.all([
      document.fonts.load('400 1em Anton'),
      document.fonts.load('400 1em "JetBrains Mono Variable"'),
    ]).catch(() => undefined)

    const built = new Promise<void>((resolve) => {
      scene.current = resolve
      if (isReady.current) resolve()
    })

    void Promise.all([
      Promise.race([Promise.all([fonts, wait(MIN_MS)]), wait(MAX_MS)]),
      Promise.race([built, wait(SCENE_MS)]),
    ]).then(() => {
      if (active) onDone()
    })
    return () => {
      active = false
    }
  }, [onDone])

  return (
    <motion.div
      role="status"
      aria-label="Cargando GAME OVER DEPT."
      className="fixed inset-0 z-50 grid place-items-center bg-obsidian"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="flex w-56 flex-col items-center gap-8">
        <GoLogo variant="chrome" draw className="w-full" />
        <div className="h-px w-full overflow-hidden bg-line">
          {/* En CSS: la mueve la tarjeta gráfica y no se detiene mientras se arma la escena */}
          <div className="load-bar h-full w-1/3 bg-bone" />
        </div>
      </div>
    </motion.div>
  )
}
