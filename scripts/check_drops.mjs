// Revisa el catálogo antes de compilar: un error de dedo detiene el build y dice dónde está.
import { existsSync, readFileSync } from 'node:fs'
import { CATEGORIES, findErrors } from './drop_rules.mjs'

const read = (file) => {
  try {
    return JSON.parse(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'))
  } catch (error) {
    console.error(`${file} está mal escrito: ${error.message}`)
    process.exit(1)
  }
}
const base = read('drops.json')
const extra = read('drops.extra.json')
const overrides = read('drops.overrides.json')
const errors = []
const codes = new Set()

for (const { id, code, category, ...data } of [...base, ...extra]) {
  if (codes.has(code)) errors.push(`${code}: código repetido`)
  codes.add(code)
  if (id !== code.toLowerCase() || !code.startsWith(`${CATEGORIES[category]}-`)) errors.push(`${code}: id o categoría incorrecta`)
  errors.push(...findErrors(data).map((e) => `${code}: ${e}`))
}
for (const [code, changes] of Object.entries(overrides)) {
  if (!codes.has(code)) errors.push(`${code}: no existe en el catálogo`)
  errors.push(...findErrors(changes).map((e) => `${code}: ${e}`))
}
for (const drop of [...base, ...extra].map((d) => ({ ...d, ...overrides[d.code] })))
  for (const image of [drop.frontImage, drop.backImage])
    if (image && !existsSync(new URL(`../public${image.src}`, import.meta.url))) errors.push(`${drop.code}: falta el archivo ${image.src}`)

if (errors.length) {
  console.error(`Catálogo con errores:\n  ${errors.join('\n  ')}`)
  process.exit(1)
}
console.log(`Catálogo correcto: ${codes.size} piezas, ${Object.keys(overrides).length} con correcciones`)
