import { MessageCircle } from 'lucide-react'
import { BARBERS, SERVICES } from '../../data/business'
import { haircutUrl } from '../../lib/whatsapp'

const HAIRCUT = SERVICES.find((service) => service.id === 'corte')!

/** Un botón debajo de cada foto, en el mismo orden que cuelgan en la escena. */
export function RoomPanel() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {BARBERS.map((barber) => (
        <a
          key={barber.id}
          href={haircutUrl(barber, HAIRCUT.price)}
          target="_blank"
          rel="noreferrer"
          aria-label={`${barber.player}, ${barber.name}: agendar corte por WhatsApp, $${HAIRCUT.price} MXN`}
          className="flex h-14 items-center justify-between rounded-xl bg-neon px-3 text-obsidian transition-transform duration-150 active:scale-[0.97]"
        >
          <span>
            <span className="block font-display text-lg leading-none tracking-wide">AGENDAR</span>
            <span className="mt-1 block text-[11px] leading-none font-semibold">
              {barber.name} · ${HAIRCUT.price}
            </span>
          </span>
          <MessageCircle size={18} strokeWidth={2} aria-hidden />
        </a>
      ))}
    </div>
  )
}
