import type { Barber } from '../data/business'

/** Enlace de WhatsApp de México con mensaje prellenado. Úsese siempre en un <a> real. */
export function whatsappUrl(phone: string, message: string) {
  return `https://wa.me/52${phone}?text=${encodeURIComponent(message)}`
}

export function haircutUrl(barber: Barber, price: number) {
  const name = barber.name[0] + barber.name.slice(1).toLowerCase()
  return whatsappUrl(
    barber.phone,
    `Hola ${name}, quiero agendar un corte de cabello ($${price} MXN) en GAME OVER DEPT. ¿Qué horario tienes disponible?`,
  )
}
