/**
 * Graba las tomas del tráiler desde la app real: `node trailer/capture/capture.mjs` (con `npm run dev` encendido).
 * Una sola toma: `... capture.mjs rack`. Usa un Chrome aparte y vacío: no toca lo guardado en tu navegador.
 * SALTAR y los precios de la barbería se ocultan solo en la grabación: varios son de muestra.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { openBrowser, sleep } from './browser.mjs'

const APP = 'http://localhost:5173'
const FPS = 60
const VIEW = { width: 390, height: 800 }
const OUT = join(import.meta.dirname, '../takes')
const read = (name) => readFileSync(join(import.meta.dirname, name), 'utf8')

/** `from` y `to` en segundos de la toma: lo anterior corre sin grabarse. */
const TAKES = {
  studio: { hash: '', from: 2.2, to: 11, ready: `document.querySelector('canvas')?.closest('.opacity-100') && [...document.querySelectorAll('button')].some((b) => b.textContent.includes('Entrar sin sonido'))`, start: `__button('Entrar sin sonido').click()` },
  barber: { hash: '#barber', from: 0, to: 3.4, ready: `document.querySelector('[data-own-gesture] canvas')` },
  rack: { hash: '#drops', from: 0, to: 7.2 },
  zipper: { hash: '#drops', from: 0, to: 1.7, start: `[...document.querySelectorAll('section')].find((s) => s.getAttribute('aria-label').startsWith('Hoodies')).scrollIntoView({ block: 'center' })` },
  size: { hash: '#drops', from: 0, to: 1.9 },
  blackout: { hash: '#drops', from: 0, to: 2.3 },
  continue: { hash: '#drops', from: 8.55, to: 10.9, start: `scrollTo(0, document.body.scrollHeight); __button('Caja GAME OVER').click()` },
}

const { send, evaluate, close } = await openBrowser(9378)

/** Lugar de CAM-017 en el tubo: primero lo disponible, en orden de catálogo. */
const list = JSON.parse(readFileSync(join(import.meta.dirname, '../../src/data/drops.json'), 'utf8'))
const shirts = list.find((drop) => drop.code === 'CAM-017').category
const order = list.filter((drop) => drop.category === shirts && drop.status === 'disponible').findIndex((drop) => drop.code === 'CAM-017')

const only = process.argv.slice(2)
/** ENSAYO=10 fotografía uno de cada 10 cuadros, en takes/_ensayo, para revisar una toma sin esperar. */
const stride = Number(process.env.ENSAYO) || 1
const t0 = Date.now()
const log = (what) => process.env.TIMES && console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s ${what}`)
log('Chrome abierto')
try {
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { ...VIEW, deviceScaleFactor: 2, mobile: true })
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  // Espacio de la barra de inicio. La franja de la hora (44 px) la dibuja el celular del tráiler
  await send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 18 } }).catch((error) => console.warn('Sin márgenes de teléfono:', error.message))
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `${read('clock.js')}\nwindow.__order = ${order}\naddEventListener('DOMContentLoaded', () => {${read('scenes.js')}\nconst css = document.createElement('style'); css.textContent = '[aria-label^="Servicios"] button > span:nth-child(n+3), [aria-label^="Servicios"] ~ p[aria-live] > :nth-child(n+2) { visibility: hidden } button.fixed.right-3.z-30 { display: none }'; document.head.append(css)})` })

  for (const [name, take] of Object.entries(TAKES)) {
    if (only.length && !only.includes(name)) continue
    const folder = join(OUT, stride > 1 ? '_ensayo' : '', name)
    rmSync(folder, { recursive: true, force: true })
    mkdirSync(folder, { recursive: true })
    await send('Page.navigate', { url: 'about:blank' })
    await send('Page.navigate', { url: `${APP}/${take.hash}` })
    log('navegó')
    await sleep(1500)
    await evaluate(`localStorage.clear(); localStorage.setItem('go:poster', '"manuel"')`)
    const ready = take.ready ?? `document.querySelectorAll('section[aria-label]').length >= 5`
    let ok = false
    for (let i = 0; i < 350 && !ok; i++) {
      ok = await evaluate(`Boolean(${ready}) && !document.querySelector('[aria-label="Cargando GAME OVER DEPT."]')`)
      if (!ok) await sleep(100)
    }
    log('app lista')
    if (!ok) throw new Error(`${name}: la app no quedó lista: ${await evaluate(`JSON.stringify({ ms: performance.now(), hidden: document.hidden, lienzos: document.querySelectorAll('canvas').length, texto: document.body.innerText.slice(0, 200), capas: [...document.querySelectorAll('canvas')].map((c) => c.closest('[aria-hidden]')?.className) })`)}`)
    // La sección de película arranca sola a los 6 s: se congela en cuanto está lista
    if (name !== 'studio') await sleep(1200)
    await evaluate(`__clock.freeze(); ${take.start ?? ''}; 0`)
    const first = Math.round(take.from * FPS)
    const last = Math.round(take.to * FPS)
    const touches = []
    const began = Date.now()
    let shots = 0
    for (let i = 0; i < last; i++) {
      const shown = i >= first && (i - first) % stride === 0
      const touch = await evaluate(`__clock.step(() => __scenes.${name}(${i / FPS}), ${shown})`)
      if (!shown) continue
      const before = Date.now()
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90, optimizeForSpeed: true })
      writeFileSync(join(folder, `${String(i - first).padStart(4, '0')}.jpg`), Buffer.from(data, 'base64'))
      shots += Date.now() - before
      touches.push(touch && [Math.round(touch.x), Math.round(touch.y)])
    }
    writeFileSync(join(folder, 'take.json'), JSON.stringify({ frames: touches.length, from: take.from, fps: FPS, touches }))
    console.log(`${name}: ${touches.length} cuadros en ${Math.round((Date.now() - began) / 1000)} s (fotos ${Math.round(shots / 1000)} s)`)
  }
} finally {
  await close()
}
process.exit()
