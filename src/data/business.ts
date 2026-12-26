/** Datos del negocio. Lo marcado `demo: true` es INVENTADO y debe sustituirse antes de publicar. */

export interface Barber {
  id: 'manuel' | 'wil'
  name: string
  player: string
  phone: string
}

export interface Offer {
  id: string
  name: string
  detail?: string
  price: number
  demo?: boolean
}

export interface Service extends Offer {
  /** Nombre corto para decirlo junto con otros: "Corte + ceja". */
  short: string
  /** Cómo se pide en el mensaje: "¿tienes espacio para…?" */
  ask: string
}

export const DROP_CODE = 'GO-2026-VOL.01'

export const ADDRESS = {
  street: 'Av. San Salvador esq. Sicilia',
  area: 'Col. Italia, 77035',
  city: 'Chetumal, Q. Roo',
}

export const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `Game Over, ${ADDRESS.street}, ${ADDRESS.area}, ${ADDRESS.city}`,
)}`

export const INSTAGRAM_URL = 'https://www.instagram.com/gameover.dept/'

export const BARBERS: Barber[] = [
  { id: 'manuel', name: 'MANUEL', player: 'PLAYER 01', phone: '9831040409' },
  { id: 'wil', name: 'WIL', player: 'PLAYER 02', phone: '9831913905' },
]

/** Precios solo en "¿Qué te hacemos?": nunca en la portada, el estudio, WhatsApp ni los metadatos. */
export const SERVICES: Service[] = [
  { id: 'corte', name: 'Corte de cabello', short: 'corte', ask: 'un corte de cabello', price: 200 },
  { id: 'barba', name: 'Arreglo de barba', short: 'barba', ask: 'un arreglo de barba', price: 130, demo: true },
  { id: 'ceja', name: 'Ceja / Detalle', short: 'ceja', ask: 'un detalle de ceja', price: 60, demo: true },
]

/** Corte y barba juntos cuestan menos que por separado. */
export const COMBO = { ids: ['corte', 'barba'], price: 300, demo: true }

/** Total de lo elegido, con el combo aplicado. `demo`: algún precio es de muestra. */
export function quote(services: Service[]) {
  const combo = COMBO.ids.every((id) => services.some((service) => service.id === id))
  const loose = combo ? services.filter((service) => !COMBO.ids.includes(service.id)) : services
  return {
    combo,
    price: loose.reduce((sum, { price }) => sum + price, combo ? COMBO.price : 0),
    demo: (combo && COMBO.demo) || loose.some((service) => service.demo),
  }
}

/** "Corte de cabello", o "Corte + barba + ceja". */
export function nameServices(services: Service[]) {
  if (services.length === 1) return services[0].name
  const joined = services.map((service) => service.short).join(' + ')
  return joined[0].toUpperCase() + joined.slice(1)
}

export const FRAGRANCES: Offer[] = [
  { id: 'obsidian', name: 'OBSIDIAN', detail: 'Cuero, humo, pimienta · 50 ml', price: 480, demo: true },
  { id: 'afterhours', name: 'AFTER HOURS', detail: 'Ámbar, vainilla, tabaco · 50 ml', price: 520, demo: true },
  { id: 'chrome', name: 'CHROME', detail: 'Bergamota, menta, almizcle · 50 ml', price: 450, demo: true },
]

export const HAIR_PRODUCTS: Offer[] = [
  { id: 'cera', name: 'Cera mate', detail: 'Fijación fuerte · 100 g', price: 180, demo: true },
  { id: 'polvo', name: 'Polvo texturizador', detail: 'Volumen en seco · 20 g', price: 160, demo: true },
  { id: 'aceite', name: 'Aceite para barba', detail: 'Cedro · 30 ml', price: 190, demo: true },
]

/** Lo que se puede guardar y pedir además de la ropa. */
export const PRODUCTS = [...FRAGRANCES, ...HAIR_PRODUCTS]
