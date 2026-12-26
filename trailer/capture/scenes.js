/** Lo que hace el dedo en cada toma. Corre dentro de la app; `t` va en segundos y devuelve dónde está el dedo. */
;(() => {
  const ease = (v) => (v = Math.min(Math.max(v, 0), 1), v * v * (3 - 2 * v))
  const part = (t, from, to) => ease((t - from) / (to - from))
  const middle = (el) => {
    const box = el.getBoundingClientRect()
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  }
  const button = (text, root = document) => [...root.querySelectorAll('button, a')].find((el) => (el.getAttribute('aria-label') ?? el.textContent).trim().includes(text))
  /** Cada acción ocurre una sola vez. */
  const once = new Set()
  const at = (t, when, name, call) => {
    if (t < when || once.has(name)) return
    once.add(name)
    call()
  }
  /** Toque: el dedo baja un poco antes y se levanta después. */
  const tap = (t, when, spot) => (spot && t > when - 0.14 && t < when + 0.16 ? { ...spot, down: true } : null)
  const spots = {}
  const spot = (name, find) => {
    if (!spots[name]) {
      const el = find()
      if (el) spots[name] = middle(el)
    }
    return spots[name]
  }
  const pointer = (target, type, x, y) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y }))
  const rail = (label) => [...document.querySelectorAll('section')].find((el) => el.getAttribute('aria-label')?.startsWith(label))
  const scroller = (section) => section.querySelector('.no-scrollbar')
  const freeRail = (section) => {
    const el = scroller(section)
    el.style.scrollSnapType = 'none'
    return el
  }
  const stepOf = (el) => el.querySelector('span.snap-center').getBoundingClientRect().width

  window.__scenes = {
    /** Película completa, toque al espejo y viaje al estudio. */
    studio(t) {
      const tapAt = 8.1
      at(t, tapAt, 'enter', () => button('Entrar al estudio').click())
      return t > 7.5 && t < 8.6 ? tap(t, tapAt, spot('mirror', () => button('Entrar al estudio'))) : null
    },
    barber(t) {
      const row = () => [...document.querySelectorAll('[aria-label^="Servicios"] button')][1]
      const chair = document.querySelector('[data-own-gesture]')
      if (!spots.chairY) spots.chairY = { y: chair.getBoundingClientRect().top + scrollY - 150 }
      window.scrollTo(0, 26 * part(t, 0, 1) + (spots.chairY.y - 26) * part(t, 0.95, 1.6))
      at(t, 1.8, 'barba', () => row().click())
      if (t > 0.95 && t < 1.35) return { x: 250, y: 640 - 330 * part(t, 0.95, 1.35), down: true }
      return t > 1.62 ? tap(t, 1.8, spot('row', row)) : null
    },
    /** Tubo de camisas, CAM-017 se descuelga, gira y sale el ticket. */
    rack(t) {
      const el = freeRail(rail('Camisas'))
      if (!spots.goal) {
        const order = window.__order
        spots.goal = { x: order * stepOf(el) }
        spots.y = { y: middle(el).y }
      }
      // Dos deslizones: el péndulo lo calcula la app con esta velocidad
      const half = spots.goal.x * 0.45
      if (t < 1.75) el.scrollLeft = half * part(t, 0.1, 0.75) + (spots.goal.x - half) * part(t, 0.8, 1.6)
      const shirt = () => document.querySelector('[data-piece="CAM-017"]')
      at(t, 2.05, 'open', () => shirt().click())
      const turn = 3.15
      const area = document.querySelector('dialog.viewer .touch-pan-y')
      const x = 300 - 215 * part(t, turn, turn + 0.42)
      const y = 330
      at(t, turn, 'down', () => pointer(area, 'pointerdown', 300, y))
      if (t > turn && t < turn + 0.42) pointer(area, 'pointermove', x, y)
      at(t, turn + 0.42, 'up', () => pointer(area, 'pointerup', x, y))
      at(t, 4.75, 'ask', () => button('LA QUIERO').click())
      for (const from of [0.1, 0.8]) if (t > from && t < from + 0.42) return { x: 320 - 250 * part(t, from, from + 0.42), y: spots.y.y, down: true }
      if (t > 1.8 && t < 2.4) return tap(t, 2.05, spot('shirt', shirt))
      if (t > turn - 0.08 && t < turn + 0.46) return { x, y, down: true }
      if (t > 4.5 && t < 5) return tap(t, 4.75, spot('ask', () => button('LA QUIERO')))
      return t > 6.5 ? tap(t, 6.75, spot('send', () => button('MANUEL', document.querySelector('.ticket-layer')) ?? document.querySelector('.ticket-layer a'))) : null
    },
    /** Cierre metálico que recorre las hoodies. */
    zipper(t) {
      const input = rail('Hoodies').querySelector('input[type=range]')
      const goal = Number(input.max) * (0.06 + 0.86 * part(t, 0.1, 1.0) - 0.5 * part(t, 1.05, 1.6))
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, String(goal))
      input.dispatchEvent(new Event('input', { bubbles: true }))
      const box = input.getBoundingClientRect()
      return { x: box.left + 26 + ((box.width - 52) * goal) / Number(input.max), y: box.top + box.height / 2, down: true }
    },
    size(t) {
      const pick = () => [...document.querySelectorAll('[aria-label="Arriba"] button')].find((el) => el.textContent.trim() === 'L')
      const chip = () => document.querySelector('button[aria-expanded]')
      at(t, 0.25, 'panel', () => chip().click())
      at(t, 0.85, 'size', () => pick().click())
      at(t, 1.3, 'close', () => chip().click())
      return tap(t, 0.25, spot('chip', chip)) ?? tap(t, 0.85, t > 0.5 ? spot('L', pick) : null)
    },
    /** Tres toques al neón y se va la luz; el dedo es la linterna. */
    blackout(t) {
      const neon = () => rail('Camisas').querySelector('span.absolute.h-10')
      const place = spot('neon', neon)
      ;[0.15, 0.35, 0.55].forEach((when) => at(t, when, `neon${when}`, () => neon().dispatchEvent(new MouseEvent('click', { bubbles: true }))))
      if (t < 0.62) return [0.15, 0.35, 0.55].some((when) => Math.abs(t - when) < 0.06) ? { ...place, down: true } : null
      const go = part(t, 0.8, 2.2)
      const x = place.x + (95 - place.x) * go + 60 * Math.sin(go * Math.PI)
      const y = place.y + (470 - place.y) * go
      pointer(window, 'pointermove', x, y)
      return { x, y, down: true }
    },
    /** Los últimos segundos de CONTINUE? hasta GAME OVER. */
    continue() {
      return null
    },
  }
  window.__button = button
})()
