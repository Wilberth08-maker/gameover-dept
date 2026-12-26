/** Chrome aparte, sin ventana y con perfil vacío, controlado por su puerto de depuración. */
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function openBrowser(port) {
  const profile = mkdtempSync(join(tmpdir(), 'go-trailer-'))
  const chrome = spawn(process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--use-angle=d3d11', '--mute-audio', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
  const close = async () => {
    chrome.kill()
    await sleep(800)
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 })
    } catch {
      // Windows a veces tarda en soltarla: es una carpeta temporal, no arruina la grabación
    }
  }
  let page
  for (let i = 0; i < 80 && !page; i++) {
    await sleep(250)
    const list = await fetch(`http://127.0.0.1:${port}/json`).then((res) => res.json()).catch(() => [])
    page = list.find((target) => target.type === 'page')
  }
  if (!page) {
    await close()
    throw new Error('No se pudo abrir Chrome. Si está en otra carpeta, indícala en CHROME_PATH')
  }
  const socket = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve) => (socket.onopen = resolve))
  const pending = new Map()
  const listeners = []
  let id = 0
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (!message.id) return listeners.forEach((call) => call(message))
    const { resolve, reject } = pending.get(message.id)
    pending.delete(message.id)
    if (message.error) reject(new Error(message.error.message))
    else resolve(message.result)
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  return { send, evaluate, close, on: (call) => listeners.push(call) }
}
