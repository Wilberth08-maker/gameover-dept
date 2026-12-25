import { mergeDrops, type Drop, type Overrides } from '../lib/mergeDrops'
import base from './drops.json'
import extra from './drops.extra.json'
import overrides from './drops.overrides.json'

/** La web debe leer siempre de aquí, nunca de los JSON directos. */
export const DROPS: Drop[] = mergeDrops(base as Drop[], extra as Drop[], overrides as Overrides).filter(
  (drop) => !drop.hidden && drop.frontImage,
)

/** Piezas que siguen vivas: alimenta el contador LIVES. */
export const LIVES = DROPS.filter((drop) => drop.status === 'disponible').length
