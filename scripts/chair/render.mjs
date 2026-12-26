/**
 * Prepara la silla: `node scripts/chair/render.mjs`. Usa el Chrome instalado (o CHROME_PATH).
 * Guarda en src/assets/chair la forma ya calculada (chair.bin, comprimida) y una imagen de respaldo por postura.
 * Solo hace falta si cambia el modelo (model.js), la luz o los materiales (chairLive.ts).
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import sharp from 'sharp'
import { createServer } from 'vite'
import { LEAN } from '../../src/components/barber/chairPoses.ts'

const PORT = 5199
const DEBUG = 9377
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const server = await createServer({ configFile: false, root: import.meta.dirname, cacheDir: join(tmpdir(), 'go-chair-vite'), logLevel: 'error', server: { port: PORT, strictPort: true, fs: { strict: false } } })
await server.listen()
const chrome = spawn(process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'go-chair-'))}`, '--no-first-run', '--use-angle=d3d11', `http://localhost:${PORT}/`], { stdio: 'ignore' })

let page
for (let i = 0; i < 80 && !page; i++) {
  await sleep(250)
  const list = await fetch(`http://127.0.0.1:${DEBUG}/json`).then((res) => res.json()).catch(() => [])
  page = list.find((target) => target.type === 'page')
}
const socket = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve) => (socket.onopen = resolve))
const pending = new Map()
let id = 0
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data)
  pending.get(message.id)?.(message.result)
}
const evaluate = (expression) => new Promise((resolve) => {
  pending.set(++id, ({ result, exceptionDetails }) => (exceptionDetails ? (console.error(exceptionDetails), resolve(null)) : resolve(result.value)))
  socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }))
})
for (let i = 0; i < 160 && !(await evaluate('window.ready === true')); i++) await sleep(200)

const save = (name, file) => {
  writeFileSync(join(import.meta.dirname, '../../src/assets/chair', name), file)
  console.log(name, `${Math.round(file.length / 1024)} KB`)
}
const shape = await evaluate('exportShape()')
save('chair.bin', gzipSync(Buffer.from(shape.data, 'base64'), { level: 9 }))
console.log(shape.vertices, 'vértices')
for (const [name, lean] of Object.entries(LEAN)) {
  const image = await evaluate(`still(${lean}, ${name === 'corte'})`)
  save(`${name}.webp`, await sharp(Buffer.from(image, 'base64')).webp({ quality: 78, alphaQuality: 70 }).toBuffer())
}
chrome.kill()
await server.close()
process.exit()
