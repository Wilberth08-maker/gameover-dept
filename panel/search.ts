import type { DropCategory, MergedDrop } from '../src/lib/mergeDrops'

const CATEGORY: Record<DropCategory, string> = {
  camisas: 'camisa camisas playera',
  deportivo: 'deportivo deportiva deportivas jersey',
  hoodies: 'hoodie hoodies sudadera',
  pantalones: 'pantalon pantalones',
  shorts: 'short shorts',
  'pans-shorts': 'pans short shorts pants',
}

export const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Todas las palabras deben coincidir, en cualquier orden: "negra m 500", "cam17", "hoodie vendido". */
export function matches(drop: MergedDrop, query: string) {
  const size = plain(drop.size)
  const code = plain(drop.code)
  const words = plain(`${drop.name} ${CATEGORY[drop.category]} ${drop.status}${drop.hidden ? ' oculta' : ''}`)
  return plain(query)
    .split(/[\s,]+/)
    .filter(Boolean)
    .every((word) => {
      // La talla va exacta: "m" no debe traer todo lo que lleva una eme
      if (/^(x{0,3}[sl]|m|\d{2})$/.test(word)) return size.split(/[\s/-]+/).includes(word) || code.endsWith(`0${word}`)
      const short = word.match(/^([a-z]{3})-?(\d{1,3})$/)
      if (short) return code === `${short[1]}-${short[2].padStart(3, '0')}`
      if (/^\$?\d+$/.test(word)) return String(drop.price) === word.replace('$', '') || code.endsWith(`-${word}`) || words.includes(word)
      return code.includes(word) || size.includes(word) || words.includes(word)
    })
}
