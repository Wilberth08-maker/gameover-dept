/**
 * Reloj de mentira: se inyecta en la app antes de cargar. Mientras arranca corre solo; al grabar avanza un cuadro
 * exacto por foto, así las tomas salen a 60 FPS aunque la laptop tarde en dibujarlas. La app no se modifica.
 */
;(() => {
  const real = { raf: window.requestAnimationFrame.bind(window), timeout: window.setTimeout.bind(window) }
  const born = Date.now()
  let now = 0
  let id = 1
  let running = true
  let frames = new Map()
  const timers = new Map()

  performance.now = () => now
  Date.now = () => born + now
  // La velocidad del dedo en el visor sale de la hora del evento
  Object.defineProperty(Event.prototype, 'timeStamp', { get: () => now })
  window.requestAnimationFrame = (call) => (frames.set(id, call), id++)
  window.cancelAnimationFrame = (key) => frames.delete(key)
  window.setTimeout = (call, wait = 0, ...args) => (timers.set(id, { call: () => call(...args), at: now + (Number(wait) || 0) }), id++)
  window.setInterval = (call, wait = 0, ...args) => (timers.set(id, { call: () => call(...args), at: now + wait, every: Math.max(wait, 1) }), id++)
  window.clearTimeout = window.clearInterval = (key) => timers.delete(key)
  // Los toques simulados no se pueden capturar
  Element.prototype.setPointerCapture = () => {}

  const clips = new WeakMap()
  /** Las animaciones de CSS llevan su propio reloj: se detienen y se avanzan a mano. */
  const animate = (dt) => {
    for (const clip of document.getAnimations()) {
      if (clip.playState === 'finished') continue
      if (!clips.has(clip)) {
        clips.set(clip, 0)
        clip.pause()
        clip.currentTime = 0
        continue
      }
      if (!dt) continue
      const at = clips.get(clip) + dt
      clips.set(clip, at)
      if (at >= clip.effect.getComputedTiming().endTime) clip.finish()
      else clip.currentTime = at
    }
  }
  const tick = (dt) => {
    now += dt
    for (const [key, timer] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
      if (timer.at > now || !timers.has(key)) continue
      if (timer.every) timer.at += timer.every
      else timers.delete(key)
      timer.call()
    }
    const due = frames
    frames = new Map()
    for (const call of due.values()) call(now)
  }

  const live = () => {
    if (running) tick(1000 / 60)
    real.raf(live)
  }
  real.raf(live)

  const paint = () => new Promise((resolve) => real.raf(() => real.timeout(resolve, 0)))
  window.__clock = {
    freeze() {
      running = false
      animate(0)
    },
    run() {
      running = true
    },
    /** Avanza un cuadro (`shown`: se va a fotografiar) y espera a que React y el navegador lo pinten. */
    async step(act, shown = true) {
      const touch = act?.() ?? null
      animate(1000 / 60)
      tick(1000 / 60)
      await paint()
      animate(0)
      if (shown) await paint()
      return touch
    },
  }
})()
