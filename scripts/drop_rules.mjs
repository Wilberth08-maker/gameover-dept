// Reglas de los datos del catálogo, compartidas por el panel y por el build.
const integer = (min) => (v) => Number.isInteger(v) && v >= min
const text = (max) => (v) => typeof v === 'string' && v.trim() !== '' && v.length <= max
const image = (v) =>
  v === null || (typeof v === 'object' && /^\/drops\/[\w-]+\.webp$/.test(v.src) && v.width > 0 && v.height > 0)

export const CATEGORIES = {
  camisas: 'CAM',
  deportivo: 'CDP',
  hoodies: 'HOD',
  pantalones: 'PAN',
  shorts: 'SHO',
  'pans-shorts': 'PSD',
}

export const EDITABLE = {
  name: text(60),
  size: (v) => text(20)(v) && !/quedan/i.test(v),
  price: integer(1),
  stock: integer(0),
  status: (v) => ['disponible', 'vendido', 'apartado'].includes(v),
  hidden: (v) => typeof v === 'boolean',
}

export const RULES = { ...EDITABLE, frontImage: image, backImage: image }

/** Devuelve la lista de errores de un conjunto de cambios. */
export function findErrors(changes, rules = RULES) {
  return Object.entries(changes).flatMap(([key, value]) => {
    if (!Object.hasOwn(rules, key)) return [`campo desconocido "${key}"`]
    return rules[key](value) ? [] : [`valor inválido en "${key}": ${JSON.stringify(value)}`]
  })
}
