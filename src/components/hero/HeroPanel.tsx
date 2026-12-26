import { ArrowRight } from 'lucide-react'
import { BARBERS, DROP_CODE } from '../../data/business'
import { LIVES } from '../../data/drops'
import { BookButton } from './BookButton'

/** Primer pantallazo: agendar es la acción principal; el drop, el segundo acceso. */
export function HeroPanel({ onDrops }: { onDrops: () => void }) {
  return (
    // En computadora todo cabe en una franja: el espejo gana ese alto
    <div className="lg:flex lg:items-center lg:gap-7">
      <h1 data-text="Agendar corte" className="paint font-display text-[min(calc((100vw-2.5rem)*0.17),5.7rem)] leading-[0.98] whitespace-nowrap uppercase">
        <span>Agendar corte</span>
      </h1>
      <div className="lg:min-w-0 lg:flex-1">
      <div className="mt-2.5 grid grid-cols-2 gap-2 lg:mt-0">
        {BARBERS.map((barber) => (
          <BookButton key={barber.id} barber={barber} />
        ))}
      </div>
      <button
        type="button"
        onClick={onDrops}
        className="relative mt-3 flex min-h-14 w-full rotate-[0.6deg] items-center justify-between gap-3 px-5 py-1.5 text-left transition-transform duration-150 active:scale-[0.98]"
      >
        <span className="tape absolute inset-0" aria-hidden />
        <span className="relative min-w-0">
          <span className="flex items-center gap-1.5 text-[11px] leading-4 whitespace-nowrap text-ash">
            <span className="size-1.5 shrink-0 rounded-full bg-neon" aria-hidden />
            LIVE DROP // {DROP_CODE}
          </span>
          <span className="flex items-center gap-1.5 font-display text-lg leading-6 tracking-wide whitespace-nowrap">
            VER DROP 2026 <ArrowRight size={16} aria-hidden />
          </span>
          <span className="block text-[11px] leading-4 whitespace-nowrap text-ash">NO RESPAWN. NO RESTOCK.</span>
        </span>
        <span className="relative shrink-0 text-center">
          <span className="block text-[11px] leading-4 text-ash">LIVES</span>
          <span className="block font-display text-3xl leading-none">{LIVES}</span>
          <span className="sr-only"> piezas disponibles</span>
        </span>
      </button>
      </div>
    </div>
  )
}
