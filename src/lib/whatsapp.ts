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

/** "un corte de cabello, un arreglo de barba y un detalle de ceja". */
export const listServices = (services: Service[]) => new Intl.ListFormat('es-MX', { type: 'conjunction' }).format(services.map((service) => service.ask))

/** Pregunta por un espacio. Nunca da la cita por hecha: la confirma el barbero. */
export function askUrl(barber: Barber, services: Service[], day: Day) {
  const what = listServices(services)
  const ask =
    day === 'cualquiera'
      ? `¿qué día y a qué hora tienes espacio para ${what}?`
      : `¿tienes espacio${dated(day)} para ${what}? Si no, ¿qué día puedes?`
  return whatsappUrl(barber.phone, `Hola ${nameOf(barber)}, ${ask}`)
}

/** Lo que va en el ticket: prendas del catálogo, perfumes y productos, juntos o por separado. */
export interface Order {
  drops: Drop[]
  offers: Offer[]
}

export const orderTotal = ({ drops, offers }: Order) => [...drops, ...offers].reduce((sum, { price }) => sum + price, 0)

/** Con más piezas el mensaje sería demasiado largo: quedan los códigos, que bastan para identificarlas. */
const MAX_LINKS = 10

/** Pedido completo. `cut` agrega la pregunta por un corte el mismo día. */
export function orderUrl(barber: Barber, order: Order, cut: boolean) {
  const { drops, offers } = order
  const many = drops.length + offers.length > 1
  const what = offers.length ? 'interesa esto' : many ? 'interesan estas prendas' : 'interesa esta prenda'
  const items = [
    ...drops.map((drop) => {
      const lines = [`${drop.code} · ${drop.name}`, `Talla ${drop.size} · ${pesos(drop.price)}`]
      if (drops.length <= MAX_LINKS) lines.push(window.location.origin + sharePath(drop.code))
      return lines.join('\n')
    }),
    ...offers.map(({ name, detail, price }) => [name, detail, pesos(price)].filter(Boolean).join('\n')),
  ]
  const parts = [`Hola ${nameOf(barber)}, me ${what} de GAME OVER DEPT.:`, ...items.map((item, i) => (many ? `${i + 1}. ${item}` : item))]
  if (many) parts.push(`Total: ${pesos(orderTotal(order))}`)
  parts.push(offers.length ? '¿Lo tienes disponible?' : many ? '¿Siguen disponibles?' : '¿Sigue disponible?')
  if (cut) parts.push('También quiero un corte. ¿Qué día tienes espacio? Así recojo todo de una vez.')
  return whatsappUrl(barber.phone, parts.join('\n\n'))
}
