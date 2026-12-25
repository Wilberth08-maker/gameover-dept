import { MessageCircle } from 'lucide-react'
import type { Barber } from '../../data/business'
import { haircutUrl } from '../../lib/whatsapp'

/** Botón de agendar de la portada y del estudio: abre WhatsApp con el mensaje listo. */
export function BookButton({ barber, label }: { barber: Barber; label?: string }) {
  return (
    <a
      href={haircutUrl(barber)}
      target="_blank"
      rel="noreferrer"
      aria-label={`${barber.player}, ${barber.name}: agendar corte por WhatsApp`}
      className="flex h-14 items-center justify-between rounded-xl bg-neon px-3.5 text-obsidian shadow-[0_6px_16px_rgba(0,0,0,.5)] transition-transform duration-150 active:scale-[0.97] [@media(max-height:580px)]:h-12"
    >
      <span>
        {label && <span className="mb-1 block text-[11px] leading-none font-semibold">{label}</span>}
        <span className="block font-display text-xl leading-none tracking-wide">{barber.name}</span>
      </span>
      <MessageCircle size={20} strokeWidth={2} aria-hidden />
    </a>
  )
}
