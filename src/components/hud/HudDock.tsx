import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Bookmark, Scissors, Shirt } from 'lucide-react'
import { GoLogo } from '../brand/GoLogo'
import { useCompactOnScroll } from '../../hooks/useCompactOnScroll'
import type { View } from '../../hooks/useView'

const ITEMS: { view: View; label: string; icon: ReactNode }[] = [
  { view: 'studio', label: 'STUDIO', icon: <GoLogo className="w-9" /> },
  { view: 'barber', label: 'BARBER', icon: <Scissors size={20} strokeWidth={1.75} /> },
  { view: 'drops', label: 'DROPS', icon: <Shirt size={20} strokeWidth={1.75} /> },
  { view: 'saved', label: 'SAVED', icon: <Bookmark size={20} strokeWidth={1.75} /> },
]

/** Desde aquí el gesto es deslizar y no tocar. */
const DRAG_START_PX = 10

interface HudDockProps {
  view: View
  savedCount: number
  onSelect: (view: View) => void
}

export function HudDock({ view, savedCount, onSelect }: HudDockProps) {
  const compact = useCompactOnScroll(view)
  const listRef = useRef<HTMLUListElement>(null)
  const gesture = useRef<{ id: number; x: number; dragging: boolean } | null>(null)
  const swallowClick = useRef(false)
  /** Vista bajo el pulgar mientras se desliza; se confirma al soltar. */
  const [hover, setHover] = useState<View | null>(null)
  const shown = hover ?? view

  const viewAt = (clientX: number): View => {
    const box = listRef.current!.getBoundingClientRect()
    const index = Math.floor(((clientX - box.left) / box.width) * ITEMS.length)
    return ITEMS[Math.min(Math.max(index, 0), ITEMS.length - 1)].view
  }

  const onPointerDown = (event: PointerEvent) => {
    swallowClick.current = false
    if (!event.isPrimary || event.button !== 0) return
    gesture.current = { id: event.pointerId, x: event.clientX, dragging: false }
  }

  const onPointerMove = (event: PointerEvent) => {
    const g = gesture.current
    if (!g || g.id !== event.pointerId) return
    if (!g.dragging) {
      if (Math.abs(event.clientX - g.x) < DRAG_START_PX) return
      g.dragging = true
      listRef.current!.setPointerCapture(event.pointerId)
    }
    setHover(viewAt(event.clientX))
  }

  const onPointerUp = (event: PointerEvent) => {
    const g = gesture.current
    if (!g || g.id !== event.pointerId) return
    gesture.current = null
    if (!g.dragging) return
    swallowClick.current = true
    // Si el navegador no emite click, el próximo toque o tecla debe funcionar normal
    setTimeout(() => (swallowClick.current = false), 50)
    setHover(null)
    onSelect(viewAt(event.clientX))
  }

  const cancel = () => {
    gesture.current = null
    setHover(null)
  }

  return (
    <nav
      aria-label="Navegación principal"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-linear-to-t from-obsidian from-35% to-transparent px-3 pt-10 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
    >
      <ul
        ref={listRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={cancel}
        onClickCapture={(event) => {
          // El click que el navegador emite tras deslizar no debe elegir otra vista
          if (!swallowClick.current) return
          swallowClick.current = false
          event.stopPropagation()
        }}
        className={`pointer-events-auto mx-auto grid touch-none grid-cols-4 rounded-2xl border border-line bg-carbon p-1.5 shadow-[0_12px_32px_rgba(0,0,0,.6)] transition-[max-width] duration-300 ease-mech select-none ${
          compact ? 'max-w-64' : 'max-w-md'
        }`}
      >
        {ITEMS.map((item) => {
          const active = item.view === shown
          return (
            <li key={item.view}>
              <motion.button
                type="button"
                onClick={() => onSelect(item.view)}
                whileTap={{ scale: 0.92 }}
                aria-current={item.view === view ? 'page' : undefined}
                className={`relative flex w-full flex-col items-center justify-center rounded-xl transition-[height,color] duration-300 ease-mech ${
                  compact ? 'h-11' : 'h-14'
                } ${active ? 'text-bone' : 'text-ash'}`}
              >
                {active && (
                  <motion.span
                    layoutId="dock-active"
                    className="absolute inset-0 rounded-xl bg-line/70"
                    transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                  >
                    <span className="absolute inset-x-1/4 top-0 h-0.5 rounded-full bg-neon shadow-[0_0_10px_var(--color-neon)]" />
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
                {/* Solo se oculta a la vista: el lector de pantalla conserva el nombre. */}
                <span
                  className={`relative overflow-hidden text-[11px] leading-none font-medium transition-[max-height,opacity,margin] duration-200 ${
                    compact ? 'mt-0 max-h-0 opacity-0' : 'mt-1 max-h-4 opacity-100'
                  }`}
                >
                  {item.label}
                </span>
              </motion.button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
