/** Hoja de contactos: `node trailer/capture/sheet.mjs salida.jpg carpeta [cuántas]`. */
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const [out, folder, count = 10] = process.argv.slice(2)
const files = readdirSync(folder).filter((name) => name.endsWith('.jpg'))
const picks = Array.from({ length: Math.min(count, files.length) }, (_, i) => files[Math.round((i * (files.length - 1)) / Math.max(Math.min(count, files.length) - 1, 1))])
const W = 270
const { width, height } = await sharp(join(folder, files[0])).metadata()
const H = Math.round((W * height) / width)
const row = 7
const tiles = []
for (const [i, name] of picks.entries()) tiles.push({ input: await sharp(join(folder, name)).resize(W, H).toBuffer(), left: (i % row) * (W + 6), top: Math.floor(i / row) * (H + 6) })
await sharp({ create: { width: Math.min(row, picks.length) * (W + 6), height: Math.ceil(picks.length / row) * (H + 6), channels: 3, background: '#ff00aa' } }).composite(tiles).jpeg({ quality: 82 }).toFile(out)
console.log(picks.join(' '))
