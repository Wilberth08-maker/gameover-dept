import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import type { Drop } from '../../lib/mergeDrops'
import { playTick } from '../../lib/rackSound'
import { isClipped, money } from './catalog'
import { Garment, Hook, Stamp } from './Garment'

const TUBE_Y = 34
const HOOK = 30
const clamp = (value: number, limit: number) => Math.min(Math.max(value, -limit), limit)

/** Alto de la prenda según la pantalla. Se mide una vez: la barra del navegador no debe hacerla brincar. */
function garmentSize(large: boolean) {
  const { innerHeight: h, innerWidth: w } = window
  if (w >= 1024) return Math.round(Math.min(Math.max(h * (large ? 0.44 : 0.33), 170), 520))
  const size = large ? Math.min(h * 0.5, w * 1.05, 520) : Math.min(h * 0.4, w * 0.82, 380)
  return Math.round(Math.max(size, 170))
}

interface RailProps {
  label: string
  tag: string
  drops: Drop[]
  /** Un solo tubo en pantalla: prendas más grandes. */
  large: boolean
  sound: boolean
  /** Pieza descolgada: su gancho se queda vacío. */
  away: string | null
  onOpen: (code: string) => void
}

/** Tubo con prendas colgadas. El desplazamiento es el nativo del teléfono; aquí solo se calcula el vaivén. */
export function Rail({ label, tag, drops, large, sound, away, onOpen }: RailProps) {
  const reduced = useReducedMotion()
  const scroller = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [near, setNear] = useState(false)
  const [width, setWidth] = useState(() => window.innerWidth)
  const [height, setHeight] = useState(() => garmentSize(large))
  const [center, setCenter] = useState(0)
  const step = Math.round(height * 0.44)
  const shown = drops[Math.min(center, drops.length - 1)]

  const sim = useRef({ frame: 0, time: 0, x: 0, speed: 0, center: 0, swings: new Map<number, { angle: number; turn: number }>() })
  const live = useRef({ step, sound, reduced })
  live.current = { step, sound, reduced }

  /** Coloca cada prenda visible: la del centro crece y las vecinas se abren hacia los lados. */
  const paint = useCallback(() => {
    const x = scroller.current?.scrollLeft ?? 0
    for (const el of (list.current?.children ?? []) as Iterable<HTMLElement>) {
      const i = Number(el.dataset.index)
      const d = i - x / live.current.step
      const close = Math.max(0, 1 - Math.abs(d))
      const angle = sim.current.swings.get(i)?.angle ?? 0
      el.style.transform = `translateX(calc(-50% + ${(clamp(d, 1) * live.current.step * 0.34).toFixed(1)}px)) perspective(900px) scale(${(0.84 + 0.2 * close).toFixed(3)}) rotateY(${(clamp(d, 2.5) * -9).toFixed(1)}deg) rotate(${angle.toFixed(2)}deg)`
      const layer = String(100 - Math.round(Math.abs(d) * 4))
      if (el.style.zIndex !== layer) el.style.zIndex = layer
    }
  }, [])

  const tick = useCallback(
    (now: number) => {
      const s = sim.current
      const el = scroller.current
      if (!el) return
      const dt = Math.min(Math.max((now - s.time) / 1000, 0.004), 0.034)
      s.time = now
      const x = el.scrollLeft
      s.speed += ((x - s.x) / dt - s.speed) * 0.3
      s.x = x

      const index = Math.round(x / live.current.step)
      if (index !== s.center) {
        s.center = index
        setCenter(index)
        if (live.current.sound) playTick(s.speed)
      }

      let moving = Math.abs(s.speed) > 3
      if (!live.current.reduced) {
        // Péndulo: con el tubo en marcha la prenda se queda atrás; al frenar, se mece y se calma
        const lean = clamp(-s.speed * 0.009, 19)
        for (const item of (list.current?.children ?? []) as Iterable<HTMLElement>) {
          const i = Number(item.dataset.index)
          const swing = s.swings.get(i) ?? { angle: 0, turn: 0 }
          s.swings.set(i, swing)
          const spring = 46 + ((i * 7) % 5) * 5
          swing.turn += (spring * (lean - swing.angle) - 2.1 * swing.turn) * dt
          swing.angle = clamp(swing.angle + swing.turn * dt, 26)
          if (Math.abs(swing.angle) > 0.08 || Math.abs(swing.turn) > 0.6) moving = true
        }
      }
      paint()
      s.frame = moving ? requestAnimationFrame(tick) : 0
      if (!moving) {
        s.speed = 0
        s.swings.clear()
        paint()
      }
    },
    [paint],
  )

  const wake = useCallback(() => {
    const s = sim.current
    if (s.frame) return
    s.time = performance.now() - 16
    s.frame = requestAnimationFrame(tick)
  }, [tick])

  useEffect(() => {
    const s = sim.current
    const el = scroller.current!
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: '350px 0px' })
    observer.observe(el)
    let known = el.clientWidth
    const resize = new ResizeObserver(() => {
      if (el.clientWidth === known) return
      known = el.clientWidth
      setWidth(known)
      setHeight(garmentSize(large))
    })
    resize.observe(el)
    setWidth(known)
    return () => {
      observer.disconnect()
      resize.disconnect()
      cancelAnimationFrame(s.frame)
      s.frame = 0
    }
  }, [large])

  // Al girar el teléfono cambia el paso: se conserva la prenda del centro
  useLayoutEffect(() => {
    scroller.current!.scrollLeft = sim.current.center * step
    sim.current.x = scroller.current!.scrollLeft
  }, [step])

  useLayoutEffect(paint)

  // Adelanta las fotos que siguen: al deslizar rápido no deben verse ganchos vacíos
  useEffect(() => {
    if (!near) return
    const ahead = center === 0 ? 4 : 9
    for (const drop of drops.slice(Math.max(0, center - 6), center + ahead)) new Image().src = drop.frontImage!.src
  }, [near, center, drops])

  // La prenda que vuelve al tubo llega con impulso
  const wasAway = useRef(away)
  useEffect(() => {
    const back = wasAway.current
    wasAway.current = away
    if (away || !back || reduced) return
    const i = drops.findIndex((drop) => drop.code === back)
    if (i < 0) return
    for (const [offset, turn] of [[0, 75], [-1, -26], [1, 30]]) sim.current.swings.set(i + offset, { angle: 0, turn })
    wake()
  }, [away, drops, reduced, wake])

  const moveTo = (index: number, smooth: boolean) => {
    const left = Math.min(Math.max(index, 0), drops.length - 1) * step
    scroller.current!.scrollTo({ left, behavior: smooth && !reduced ? 'smooth' : 'instant' })
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!way) return
    event.preventDefault()
    moveTo(sim.current.center + way, true)
  }

  // Con mouse no hay desplazamiento táctil: se arrastra
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  const snapBack = useRef(0)
  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    drag.current = { x: event.clientX, left: scroller.current!.scrollLeft, moved: false }
  }
  const onPointerMove = (event: PointerEvent) => {
    const g = drag.current
    if (!g) return
    const el = scroller.current!
    if (!g.moved) {
      if (Math.abs(event.clientX - g.x) < 6) return
      g.moved = true
      clearTimeout(snapBack.current)
      el.setPointerCapture(event.pointerId)
      el.style.scrollSnapType = 'none'
    }
    el.scrollLeft = g.left - (event.clientX - g.x)
  }
  const onPointerUp = () => {
    const g = drag.current
    drag.current = null
    if (!g?.moved) return
    moveTo(Math.round((scroller.current!.scrollLeft + sim.current.speed * 0.28) / step), true)
    snapBack.current = window.setTimeout(() => {
      if (scroller.current) scroller.current.style.scrollSnapType = ''
    }, 700)
  }

  const reach = Math.ceil(width / step / 2) + 1
  const first = Math.max(0, center - reach)
  const visible = near ? drops.slice(first, center + reach + 1) : []

  return (
    <section aria-label={`${label}, ${drops.length} piezas`} className="concrete relative isolate ml-[calc(50%-50vw)] w-screen overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_30%,rgba(57,255,20,.13),transparent_70%),linear-gradient(to_bottom,rgba(9,9,11,.5),rgba(9,9,11,.62)_45%,rgba(9,9,11,.97)_88%)]" aria-hidden />
      <div className="relative mx-auto flex max-w-5xl items-end justify-between gap-4 px-5 pt-5">
        <h2 data-text={label} className={`paint font-display leading-none uppercase ${large ? 'text-5xl' : 'text-[2.6rem]'}`}>
          <span>{label}</span>
        </h2>
        <span className="pb-1 text-xs font-semibold text-ash">
          {center + 1}
          <span className="text-ash/70"> / {drops.length}</span>
        </span>
      </div>

      <div className="relative" style={{ height: TUBE_Y + HOOK + height * 1.07 + 6 }}>
        <span aria-hidden className="absolute top-[38%] right-[4%] -rotate-12 font-tag text-6xl whitespace-nowrap text-[#ff2d8a]/45">
          {tag}
        </span>
        <span aria-hidden className="neon-tube absolute top-3 left-1/2 h-1 w-[min(46%,20rem)] -translate-x-1/2 rounded-full" />
        <span aria-hidden className="pipe absolute inset-x-0 h-2.5" style={{ top: TUBE_Y }} />
        <div
          ref={scroller}
          onScroll={wake}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="no-scrollbar absolute inset-0 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain select-none [@media(pointer:fine)]:cursor-grab"
        >
          <div className="relative flex h-full" style={{ width: width + (drops.length - 1) * step, paddingInline: (width - step) / 2 }}>
            {/* Puntos donde se detiene el desplazamiento */}
            {drops.map((drop) => (
              <span key={drop.code} className="h-full shrink-0 snap-center" style={{ width: step }} aria-hidden />
            ))}
            <ul ref={list}>
              {visible.map((drop, k) => {
                const i = first + k
                const image = drop.frontImage!
                const middle = i === center
                const w = Math.min((height * image.width) / image.height, height * 0.8)
                return (
                  <li
                    key={drop.code}
                    data-index={i}
                    className="absolute will-change-transform"
                    style={{ left: width / 2 + i * step, top: TUBE_Y - 7, width: w, transformOrigin: '50% 10px' }}
                  >
                    <Hook className="relative z-10 mx-auto -mb-3 block h-[42px]" />
                    <button
                      type="button"
                      data-piece={drop.code}
                      tabIndex={middle ? 0 : -1}
                      onClick={() => onOpen(drop.code)}
                      aria-label={`Ver ${drop.name}, talla ${drop.size}, ${money(drop.price)} MXN${drop.status === 'disponible' ? '' : `, ${drop.status}`}`}
                      className={`relative grid w-full place-items-start transition-[filter] duration-300 [@media(pointer:fine)]:cursor-pointer ${
                        away === drop.code ? 'invisible' : ''
                      } ${!middle ? 'brightness-[.42]' : drop.status === 'disponible' ? '' : 'brightness-[.62]'}`}
                      style={{ height }}
                    >
                      <Garment image={image} alt="" clipped={isClipped(drop)} className="h-full w-full object-contain object-top" />
                    </button>
                    {away !== drop.code && <Stamp status={drop.status} className={large ? 'text-4xl' : 'text-[1.7rem]'} />}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-xl px-5 pb-5">
        <p className="flex items-baseline justify-between gap-3 text-sm font-semibold">
          <span className="min-w-0 truncate">{shown.name}</span>
          <span className="shrink-0">
            <span className="text-neon">{shown.size}</span> · {money(shown.price)}
          </span>
        </p>
        {drops.length > 3 && (
          <input
            type="range"
            min={0}
            max={drops.length - 1}
            value={Math.min(center, drops.length - 1)}
            onChange={(event) => moveTo(Number(event.target.value), false)}
            aria-label={`Recorrer ${label}`}
            aria-valuetext={`${shown.name}, ${center + 1} de ${drops.length}`}
            className="quick-rail block"
          />
        )}
      </div>
    </section>
  )
}
