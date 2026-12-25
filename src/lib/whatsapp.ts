import type { Barber, Offer, Service } from '../data/business'
import type { Drop } from './mergeDrops'
import { sharePath } from './shareLink'

/** Enlace de WhatsApp de México con mensaje prellenado. Úsese siempre en un <a> real. */
export function whatsappUrl(phone: string, message: string) {
  return `https://wa.me/52${phone}?text=${encodeURIComponent(message)}`
}

const nameOf = (barber: Barber) => barber.name[0] + barber.name.slice(1).toLowerCase()
const pesos = (amount: number) => `$${amount.toLocaleString('es-MX')} MXN`

export function haircutUrl(barber: Barber) {
  return whatsappUrl(
    barber.phone,
    `Hola ${nameOf(barber)}, quiero agendar un corte de cabello en GAME OVER DEPT. ¿Qué horario tienes disponible?`,
  )
}

export type Day = 'hoy' | 'mañana' | 'cualquiera'

/** Con la fecha escrita: "mañana" enviado de madrugada no se presta a confusión. */
function dated(day: Day) {
  if (day === 'cualquiera') return ''
  const date = new Date()
  if (day === 'mañana') date.setDate(date.getDate() + 1)
  return ` ${day} (${date.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '')})`
}

/** Pregunta por un espacio. Nunca da la cita por hecha: la confirma el barbero. */
export function askUrl(barber: Barber, service: Service, day: Day) {
  const ask =
    day === 'cualquiera'
      ? `¿qué día y a qué hora tienes espacio para ${service.ask}?`
      : `¿tienes espacio${dated(day)} para ${service.ask}? Si no, ¿qué día puedes?`
  return whatsappUrl(barber.phone, `Hola ${nameOf(barber)}, ${ask}`)
}

/** Lo que va en el ticket: prendas del catálogo, o un perfume o producto. */
export type Order = { drops: Drop[] } | { offer: Offer }

/** Con más piezas el mensaje sería demasiado largo: quedan los códigos, que bastan para identificarlas. */
const MAX_LINKS = 10

/** Pedido completo. `cut` agrega la pregunta por un corte el mismo día. */
export function orderUrl(barber: Barber, order: Order, cut: boolean) {
  const hello = `Hola ${nameOf(barber)}, me`
  const parts: string[] = []
  if ('offer' in order) {
    const { name, detail, price } = order.offer
    parts.push(`${hello} interesa esto de GAME OVER DEPT.:`, [name, detail, pesos(price)].filter(Boolean).join('\n'), '¿Lo tienes disponible?')
  } else {
    const { drops } = order
    const many = drops.length > 1
    parts.push(`${hello} ${many ? 'interesan estas prendas' : 'interesa esta prenda'} de GAME OVER DEPT.:`)
    drops.forEach((drop, i) => {
      const lines = [`${many ? `${i + 1}. ` : ''}${drop.code} · ${drop.name}`, `Talla ${drop.size} · ${pesos(drop.price)}`]
      if (drops.length <= MAX_LINKS) lines.push(window.location.origin + sharePath(drop.code))
      parts.push(lines.join('\n'))
    })
    if (many) parts.push(`Total: ${pesos(drops.reduce((sum, drop) => sum + drop.price, 0))}`)
    parts.push(many ? '¿Siguen disponibles?' : '¿Sigue disponible?')
  }
  if (cut) parts.push('También quiero un corte. ¿Qué día tienes espacio? Así recojo todo de una vez.')
  return whatsappUrl(barber.phone, parts.join('\n\n'))
}
