/**
 * Revisa o exporta el tráiler sin abrir el navegador (con `npm run dev` encendido):
 *   node trailer/capture/review.mjs hoja.jpg 0.5 2.7 5     cuadros sueltos en una hoja
 *   node trailer/capture/review.mjs video                  exporta a trailer/salida
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { openBrowser, sleep } from './browser.mjs'

const [out, ...times] = process.argv.slice(2)
const { send, evaluate, close, on } = await openBrowser(9380)
try {
  on(({ method, params }) => {
    if (method === 'Runtime.exceptionThrown') console.error(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text)
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') console.error(...params.args.map((arg) => arg.value ?? arg.description))
  })
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1000, height: 1000, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: 'http://localhost:5173/trailer/' })
  for (let i = 0; ; i++) {
    await sleep(250)
    if (await evaluate(`window.trailer?.mode === 'idle'`).catch(() => false)) break
    if (i > 200) throw new Error(`El estudio no quedó listo: ${await evaluate('document.body.innerText')}`)
  }
  if (out === 'video') {
    const folder = join(import.meta.dirname, '../salida')
    mkdirSync(folder, { recursive: true })
    // Sin descargas: Chrome bloquea la segunda. Los videos se leen por partes al terminar
    await send('Browser.setDownloadBehavior', { behavior: 'deny' })
    const began = Date.now()
    await evaluate(`[...document.querySelectorAll('button')].find((b) => b.textContent.startsWith('GRABAR')).click()`)
    let note = ''
    for (let i = 1; !note; i++) {
      await sleep(1000)
      const state = await evaluate(`({ note: document.querySelector('[role=alert]')?.textContent ?? '', button: document.querySelector('.go').textContent })`)
      note = state.note
      if (i % 20 === 0) console.log(state.button)
    }
    console.log(note, `(${Math.round((Date.now() - began) / 1000)} s)`)
    const files = await evaluate(`trailer.files().map(({ blob, name }) => ({ name, size: blob.size }))`)
    const PART = 6_000_000
    for (const [i, { name, size }] of files.entries()) {
      const parts = []
      for (let from = 0; from < size; from += PART) {
        parts.push(Buffer.from(await evaluate(`new Promise((resolve) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result.split(',')[1])
          reader.readAsDataURL(trailer.files()[${i}].blob.slice(${from}, ${from + PART}))
        })`), 'base64'))
      }
      writeFileSync(join(folder, name), Buffer.concat(parts))
      console.log(name, `${(size / 1e6).toFixed(1)} MB`)
    }
  } else {
    const W = 324
    const tiles = []
    for (const [i, t] of times.entries()) {
      const url = await evaluate(`trailer.still(${t})`)
      tiles.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(W).toBuffer(), left: (i % 6) * (W + 6), top: Math.floor(i / 6) * 582 })
    }
    await sharp({ create: { width: Math.min(6, times.length) * (W + 6), height: Math.ceil(times.length / 6) * 582, channels: 3, background: '#ff00aa' } }).composite(tiles).jpeg({ quality: 85 }).toFile(out)
  }
} finally {
  await close()
}
process.exit()
