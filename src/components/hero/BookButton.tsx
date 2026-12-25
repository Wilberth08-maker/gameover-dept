import { MessageCircle } from 'lucide-react'
import type { Barber } from '../../data/business'
import { haircutUrl } from '../../lib/whatsapp'

interface BookButtonProps {
  barber: Barber
  label?: string
  /** Por defecto agenda un corte. */
  href?: string
  /** Para lectores de pantalla: qué se le escribe. */
  action?: string
}

/** Botón neón de cada barbero: abre WhatsApp con el mensaje listo. */
export function BookButton({ barber, label, href = haircutUrl(barber), action = 'agendar corte' }: BookButtonProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`${barber.player}, ${barber.name}: ${action} por WhatsApp`}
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
