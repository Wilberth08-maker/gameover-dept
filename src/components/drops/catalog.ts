import { DROPS } from '../../data/drops'
import type { Drop } from '../../lib/mergeDrops'

export const RAILS = [
  { id: 'camisas', label: 'Camisas', tag: 'fresh' },
  { id: 'deportivo', label: 'Deportivo', tag: 'no pain' },
  { id: 'hoodies', label: 'Hoodies', tag: 'de noche' },
  { id: 'pantalones', label: 'Pantalones', tag: 'calle' },
  { id: 'shorts', label: 'Shorts', tag: 'chetumal' },
] as const
export type RailId = (typeof RAILS)[number]['id']

/** "Pans & Shorts" no tiene tubo propio: los shorts van con los shorts y los pans con los pantalones. */
export function railOf(drop: Drop): RailId {
  if (drop.category !== 'pans-shorts') return drop.category
  return drop.name.toUpperCase().startsWith('SHORT') ? 'shorts' : 'pantalones'
}

/** Cuelga de pinzas y no de los hombros. */
export const isClipped = (drop: Drop) => ['pantalones', 'shorts'].includes(railOf(drop))

const LETTERS = ['S', 'M', 'L', 'XL', 'XXL']
const isWaist = (size: string) => /^\d+$/.test(size)
const inCatalog = new Set(DROPS.map((drop) => drop.size))

/** Solo tallas que existen en el catálogo. */
export const TOP_SIZES = LETTERS.filter((size) => inCatalog.has(size))
export const WAIST_SIZES = [...inCatalog].filter(isWaist).sort((a, b) => Number(a) - Number(b))

export interface MySize {
  top: string | null
  waist: string | null
}
export const NO_SIZE: MySize = { top: null, waist: null }

/** UNITALLA le queda a todos; CONSULTAR no se puede asegurar, así que se oculta al filtrar por letra. */
export function fits(drop: Drop, mine: MySize) {
  if (drop.size === 'UNITALLA') return true
  const wanted = isWaist(drop.size) ? mine.waist : mine.top
  return wanted === null || drop.size === wanted
}

const PRICE = new Intl.NumberFormat('es-MX')
export const money = (amount: number) => `$${PRICE.format(amount)}`

export function stockLabel(drop: Drop) {
  if (drop.status === 'vendido') return 'AGOTADA'
  if (drop.status === 'apartado') return 'APARTADA'
  return drop.stock === 1 ? 'QUEDA 1' : `QUEDAN ${drop.stock}`
}
