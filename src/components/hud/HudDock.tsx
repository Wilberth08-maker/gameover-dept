import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Bookmark, Scissors, Shirt } from 'lucide-react'
import { GoLogo } from '../brand/GoLogo'
import type { View } from '../../hooks/useView'

const ITEMS: { view: View; label: string; icon: ReactNode }[] = [
  { view: 'studio', label: 'STUDIO', icon: <GoLogo className="w-9" /> },
  { view: 'barber', label: 'BARBER', icon: <Scissors size={20} strokeWidth={1.75} /> },
  { view: 'drops', label: 'DROPS', icon: <Shirt size={20} strokeWidth={1.75} /> },
  { view: 'saved', label: 'SAVED', icon: <Bookmark size={20} strokeWidth={1.75} /> },
]

interface HudDockProps {
  view: View
  savedCount: number
  onSelect: (view: View) => void
}

export function HudDock({ view, savedCount, onSelect }: HudDockProps) {
  return (
    <nav
      aria-label="Navegación principal"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-linear-to-t from-obsidian from-35% to-transparent px-3 pt-10 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
    >
      <ul className="pointer-events-auto mx-auto grid max-w-md grid-cols-4 rounded-2xl border border-line bg-carbon p-1.5 shadow-[0_12px_32px_rgba(0,0,0,.6)]">
        {ITEMS.map((item) => {
          const active = item.view === view
          return (
            <li key={item.view}>
              <motion.button
                type="button"
                onClick={() => onSelect(item.view)}
                whileTap={{ scale: 0.92 }}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-14 w-full flex-col items-center justify-center gap-1 rounded-xl transition-colors duration-200 ${
                  active ? 'text-bone' : 'text-ash'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dock-active"
                    className="absolute inset-0 rounded-xl bg-line/70"
                    transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                  >
                    <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-neon shadow-[0_0_10px_var(--color-neon)]" />
                  </motion.span>
                )}
                <span className="relative grid h-6 place-items-center">
                  {item.icon}
                  {item.view === 'saved' && savedCount > 0 && (
                    <span className="absolute -top-1.5 left-full -ml-1.5 min-w-4 rounded-full bg-neon px-1 text-center text-[10px] leading-4 font-bold text-obsidian">
                      {savedCount}
                      <span className="sr-only"> guardadas</span>
                    </span>
                  )}
                </span>
                <span className="relative text-[11px] leading-none font-medium">{item.label}</span>
              </motion.button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
