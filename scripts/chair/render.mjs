/**
 * Dibuja los giros de la silla: `node scripts/chair/render.mjs`. Usa el Chrome instalado (o CHROME_PATH).
 * Solo hace falta si cambia el modelo; la web usa las imágenes de src/assets/chair.
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { createServer } from 'vite'

const PORT = 5199
const DEBUG = 9377
const STAGES = 24
/** Reclinado de cada combinación, en pasos de la tira. Debe coincidir con src/components/barber/chairSheets.ts. */
const POSES = { corte: 0, 'corte-ceja': 5, ceja: 8, 'corte-barba': 13, 'corte-barba-ceja': 17, 'barba-ceja': 20, barba: 23 }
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
  socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }))
})
for (let i = 0; i < 160 && !(await evaluate('window.ready === true')); i++) await sleep(200)

const lean = (stage) => stage / (STAGES - 1)
const spin = (stage) => Array.from({ length: 36 }, (_, i) => [i * 10, lean(stage)])
// `render.mjs corte barba` dibuja solo esas
const only = process.argv.slice(2)
const jobs = [['strip', Array.from({ length: STAGES }, (_, i) => [40, lean(i)])], ...Object.entries(POSES).map(([name, stage]) => [name, spin(stage)])].filter(([name]) => !only.length || only.includes(name))
for (const [name, frames] of jobs) {
  const { cut, data } = await evaluate(`sheet(${JSON.stringify(frames)}, 6)`)
  const file = await sharp(Buffer.from(data, 'base64')).webp({ quality: 58, alphaQuality: 45, effort: 5, smartSubsample: true }).toBuffer()
  writeFileSync(join(import.meta.dirname, `../../src/assets/chair/${name}.webp`), file)
  console.log(name, `${Math.round(file.length / 1024)} KB`, cut ? `¡CORTADA! ${cut} px en la orilla` : '')
}
chrome.kill()
await server.close()
process.exit()
