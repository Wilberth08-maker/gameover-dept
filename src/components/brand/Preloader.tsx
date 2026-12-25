import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { GoLogo } from './GoLogo'

const MIN_MS = 1100
const MAX_MS = 3000

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Espera las fuentes reales, con un tope para no retener a nadie con mala señal. */
export function Preloader({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    let active = true
    const fonts = Promise.all([
      document.fonts.load('400 1em Anton'),
      document.fonts.load('400 1em "JetBrains Mono Variable"'),
    ]).catch(() => undefined)

    void Promise.race([Promise.all([fonts, wait(MIN_MS)]), wait(MAX_MS)]).then(() => {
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
          <motion.div
            className="h-full w-1/3 bg-bone"
            animate={{ x: ['-100%', '300%'] }}
            transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      </div>
    </motion.div>
  )
}
