import { ArrowRight, MessageCircle } from 'lucide-react'
import { BARBERS, DROP_CODE, SERVICES } from '../../data/business'
import { LIVES } from '../../data/drops'
import { haircutUrl } from '../../lib/whatsapp'

const HAIRCUT = SERVICES.find((service) => service.id === 'corte')!

/** Primer pantallazo: agendar es la acción principal; el drop, el segundo acceso. */
export function HeroPanel({ onDrops }: { onDrops: () => void }) {
  return (
    <>
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-[clamp(2rem,10.6vw,3.25rem)] leading-none uppercase">Agendar corte</h1>
        <p className="pb-0.5 text-right text-sm leading-tight font-semibold whitespace-nowrap">
          ${HAIRCUT.price} <span className="text-ash">MXN</span>
        </p>
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        {BARBERS.map((barber) => (
          <a
            key={barber.id}
            href={haircutUrl(barber, HAIRCUT.price)}
            target="_blank"
            rel="noreferrer"
            aria-label={`Agendar corte con ${barber.name} por WhatsApp`}
            className="flex h-13 items-center justify-between rounded-xl bg-neon px-3.5 text-obsidian transition-transform duration-150 active:scale-[0.97] [@media(max-height:580px)]:h-12"
          >
            <span className="font-display text-xl leading-none tracking-wide">{barber.name}</span>
            <MessageCircle size={20} strokeWidth={2} aria-hidden />
          </a>
        ))}
      </div>
      <button
        type="button"
        onClick={onDrops}
        className="mt-2 flex min-h-13 w-full items-center justify-between gap-3 rounded-xl border border-line bg-carbon/90 px-3.5 py-1.5 text-left transition-transform duration-150 active:scale-[0.98]"
      >
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-[10px] leading-4 whitespace-nowrap text-ash">
            <span className="size-1.5 shrink-0 rounded-full bg-neon" aria-hidden />
            LIVE DROP // {DROP_CODE}
          </span>
          <span className="flex items-center gap-1.5 text-sm leading-5 font-semibold whitespace-nowrap">
            VER DROP 2026 <ArrowRight size={15} aria-hidden />
          </span>
          <span className="block text-[10px] leading-4 whitespace-nowrap text-ash">NO RESPAWN. NO RESTOCK.</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-[10px] leading-4 text-ash">LIVES</span>
          <span className="block font-display text-2xl leading-none">{LIVES}</span>
          <span className="sr-only"> piezas disponibles</span>
        </span>
      </button>
    </>
  )
}
