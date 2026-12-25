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

export const DROP_CODE = 'GO-2026-VOL.01'

export const ADDRESS = {
  street: 'Av. San Salvador esq. Sicilia',
  area: 'Col. Italia, 77035',
  city: 'Chetumal, Q. Roo',
}

export const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `Game Over, ${ADDRESS.street}, ${ADDRESS.area}, ${ADDRESS.city}`,
)}`

export const BARBERS: Barber[] = [
  { id: 'manuel', name: 'MANUEL', player: 'PLAYER 01', phone: '9831040409' },
  { id: 'wil', name: 'WIL', player: 'PLAYER 02', phone: '9831913905' },
]

export const SERVICES: Offer[] = [
  { id: 'corte', name: 'Corte de cabello', price: 200 },
  { id: 'corte-barba', name: 'Corte + Barba', price: 300, demo: true },
  { id: 'barba', name: 'Arreglo de barba', price: 130, demo: true },
  { id: 'ceja', name: 'Ceja / Detalle', price: 60, demo: true },
]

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
