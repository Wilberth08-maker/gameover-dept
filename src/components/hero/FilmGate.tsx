import { motion } from 'framer-motion'
import { Volume2 } from 'lucide-react'

/** El navegador solo permite sonido tras un toque: este toque enciende la película. */
export function FilmGate({ onStart }: { onStart: (withSound: boolean) => void }) {
  return (
    // Fondo sólido: con la escena detrás, el espejo y su línea del CRT se encimaban con el texto
    <motion.div className="fixed inset-0 z-30 bg-obsidian" exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      <button type="button" onClick={() => onStart(true)} className="absolute inset-0 flex flex-col items-center justify-center gap-4">
        <motion.span
          className="font-display text-[clamp(3.25rem,17vw,6rem)] leading-none"
          animate={{ opacity: [1, 0.35, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          PRESS START
        </motion.span>
        <span className="flex items-center gap-2 text-xs font-semibold text-neon">
          <Volume2 size={16} aria-hidden /> TOCA PARA ENCENDER CON SONIDO
        </span>
      </button>
      <button
        type="button"
        onClick={() => onStart(false)}
        className="absolute bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 h-11 -translate-x-1/2 px-5 text-xs whitespace-nowrap text-ash underline decoration-line underline-offset-4"
      >
        Entrar sin sonido
      </button>
    </motion.div>
  )
}
