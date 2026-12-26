import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import { ArrowLeft, Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Check, MessageCircle, RotateCw, Share } from 'lucide-react'
import type { Drop } from '../../lib/mergeDrops'
import { money, stockLabel } from './catalog'
import { Garment, Hook, Stamp } from './Garment'
import { shareDrop } from '../../lib/shareLink'

/** Capas oscuras entre frente y espalda: dan grosor de tela al girar de canto. */
const LAYERS = [2, 4, 6]
const DEPTH = 8

interface ViewerProps {
  drop: Drop
  /** Ya se pidió cerrar: la prenda regresa a su gancho y luego se avisa. */
  closing: boolean
  /** Vecinas en el rack, con los filtros aplicados. */
  previous: Drop | null
  next: Drop | null
  place: string
  onSwap: (code: string) => void
  saved: boolean
  onToggleSaved: () => void
  /** Abre el ticket para pedirla por WhatsApp. */
  onAsk: () => void
  onClose: () => void
  onClosed: () => void
}

/** Dónde está colgada la prenda en el rack, si se ve. */
function hungAt(code: string) {
  const box = document.querySelector(`[data-piece="${code}"] img`)?.getBoundingClientRect()
  return box && box.height > 0 && box.bottom > 0 && box.top < window.innerHeight ? box : null
}

export function Viewer({ drop, closing, previous, next, place, onSwap, saved, onToggleSaved, onAsk, onClose, onClosed }: ViewerProps) {
  const reduced = useReducedMotion()
  const dialog = useRef<HTMLDialogElement>(null)
  const wall = useRef<HTMLDivElement>(null)
  const flight = useRef<HTMLDivElement>(null)
  const tube = useRef<HTMLSpanElement>(null)
  const patch = useRef<HTMLSpanElement>(null)
  const info = useRef<HTMLDivElement>(null)
  const chrome = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const [face, setFace] = useState<'front' | 'back'>('front')
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2200)
    return () => clearTimeout(timer)
  }, [copied])
  const front = drop.frontImage!
  const back = drop.backImage

  /** Trayecto del gancho al frente de la cámara. */
  const path = useCallback(() => {
    const from = hungAt(drop.code)
    const to = flight.current!.getBoundingClientRect()
    if (!from) return { x: 0, y: -to.height * 0.35, scale: 0.8, seen: false }
    return {
      x: from.left + from.width / 2 - (to.left + to.width / 2),
      y: from.top + from.height / 2 - (to.top + to.height / 2),
      scale: from.height / to.height,
      seen: true,
    }
  }, [drop.code])

  const opening = useRef(path)
  useLayoutEffect(() => {
    const el = dialog.current!
    if (!el.open) el.showModal()
    document.body.style.overflow = 'hidden'
    if (!reduced) {
      const { x, y, scale, seen } = opening.current()
      const at = (dy: number, s: number, turn: number) => `translate(${x}px, ${y + dy}px) scale(${scale * s}) rotate(${turn}deg)`
      flight.current!.animate(
        [
          { transform: at(0, 1, 0), opacity: seen ? 1 : 0, easing: 'cubic-bezier(.3,0,.4,1)' },
          { transform: at(-24, 1.05, -6), opacity: 1, offset: 0.28, easing: 'cubic-bezier(.4,0,.2,1)' },
          { transform: 'translate(0, -8px) scale(1.04) rotate(3.5deg)', offset: 0.74, easing: 'ease-in-out' },
          { transform: 'rotate(-1.5deg)', offset: 0.89, easing: 'ease-in-out' },
          { transform: 'none' },
        ],
        900,
      )
      for (const el of [wall.current!, tube.current!]) el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.2 }, { opacity: 1 }], 520)
      // El tramo de tubo que cruza el gancho aparece cuando ya se colgó
      patch.current!.animate([{ opacity: 0 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }], 900)
      for (const el of [info.current!, chrome.current!]) {
        el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 380, fill: 'backwards', easing: 'ease-out' })
      }
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [reduced])

  // Giro: sigue al dedo y al soltar termina en la cara más cercana
  const spin = useRef({ angle: 0, speed: 0, target: 0, frame: 0, time: 0 })
  const draw = useCallback(() => {
    const { angle } = spin.current
    card.current!.style.transform = `rotateY(${angle.toFixed(2)}deg)`
    setFace(Math.cos((angle * Math.PI) / 180) >= 0 ? 'front' : 'back')
  }, [])
  const settle = useCallback(() => {
    const s = spin.current
    cancelAnimationFrame(s.frame)
    if (reduced) {
      s.angle = s.target
      draw()
      return
    }
    s.time = performance.now()
    const run = (now: number) => {
      const dt = Math.min((now - s.time) / 1000, 0.032)
      s.time = now
      s.speed += (70 * (s.target - s.angle) - 11 * s.speed) * dt
      s.angle += s.speed * dt
      const done = Math.abs(s.target - s.angle) < 0.15 && Math.abs(s.speed) < 1
      if (done) s.angle = s.target
      draw()
      if (!done) s.frame = requestAnimationFrame(run)
    }
    s.frame = requestAnimationFrame(run)
  }, [draw, reduced])

  const show = useCallback(
    (side: 'front' | 'back') => {
      const s = spin.current
      const turns = Math.round(s.target / 180)
      if ((turns % 2 === 0) === (side === 'front')) return
      s.target += 180
      settle()
    },
    [settle],
  )

  // En `useLayoutEffect` para cancelar antes de que la prenda desaparezca: con `useEffect` corría un cuadro de más
  useLayoutEffect(() => {
    const s = spin.current
    return () => cancelAnimationFrame(s.frame)
  }, [])

  // Cambio de prenda: llega de frente, colgada, desde el lado de donde venía
  const current = useRef(drop.code)
  const way = useRef(1)
  useLayoutEffect(() => {
    if (current.current === drop.code) return
    current.current = drop.code
    const s = spin.current
    cancelAnimationFrame(s.frame)
    Object.assign(s, { angle: 0, speed: 0, target: 0 })
    grab.current = null
    draw()
    if (reduced) return
    const from = way.current
    for (const running of flight.current!.getAnimations()) running.cancel()
    flight.current!.animate(
      [
        { transform: `translateX(${from * 55}%) rotate(${from * -9}deg)`, opacity: 0, easing: 'cubic-bezier(.2,.7,.3,1)' },
        { transform: `translateX(${from * -2}%) rotate(${from * 3.5}deg)`, opacity: 1, offset: 0.6, easing: 'ease-in-out' },
        { transform: 'none' },
      ],
      460,
    )
    patch.current!.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], 460)
  }, [drop.code, draw, reduced])

  useEffect(() => {
    for (const near of [previous, next]) if (near) new Image().src = near.frontImage!.src
  }, [previous, next])

  const turnTo = (target: Drop | null, side: number) => {
    if (!target || closing) return
    way.current = side
    onSwap(target.code)
  }

  const closed = useRef(onClosed)
  closed.current = onClosed
  useEffect(() => {
    if (!closing) return
    if (reduced) {
      closed.current()
      return
    }
    const s = spin.current
    s.target = Math.round(s.angle / 360) * 360
    settle()
    const { x, y, scale, seen } = path()
    const options: KeyframeAnimationOptions = { duration: 440, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }
    const trip = flight.current!.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${x}px, ${y - 16}px) scale(${scale}) rotate(-4deg)`, opacity: seen ? 1 : 0, offset: 0.8 },
        { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: seen ? 1 : 0 },
      ],
      options,
    )
    patch.current!.animate([{ opacity: 0 }, { opacity: 0 }], options)
    for (const el of [wall.current!, tube.current!, info.current!, chrome.current!]) el.animate([{ opacity: 1 }, { opacity: 0 }], { ...options, duration: 300 })
    // Un temporizador y no `onfinish`: con la pestaña oculta la animación puede no terminar
    const timer = setTimeout(() => closed.current(), 440)
    return () => {
      clearTimeout(timer)
      trip.cancel()
    }
  }, [closing, path, reduced, settle])

  const grab = useRef<{ id: number; x: number; base: number; lastX: number; time: number; speed: number } | null>(null)
  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || closing) return
    cancelAnimationFrame(spin.current.frame)
    event.currentTarget.setPointerCapture(event.pointerId)
    grab.current = { id: event.pointerId, x: event.clientX, base: spin.current.angle, lastX: event.clientX, time: event.timeStamp, speed: 0 }
  }
  const onPointerMove = (event: PointerEvent) => {
    const g = grab.current
    if (!g || g.id !== event.pointerId) return
    const dt = Math.max(event.timeStamp - g.time, 1) / 1000
    g.speed += (((event.clientX - g.lastX) / dt) * 0.6 - g.speed) * 0.4
    g.lastX = event.clientX
    g.time = event.timeStamp
    const dx = event.clientX - g.x
    // Sin foto de espalda solo se asoma y regresa: no se inventa lo que no hay
    spin.current.angle = back ? g.base + dx * 0.6 : 20 * Math.tanh(dx / 150)
    draw()
  }
  const onPointerUp = (event: PointerEvent) => {
    const g = grab.current
    if (!g || g.id !== event.pointerId) return
    grab.current = null
    const s = spin.current
    s.speed = back ? g.speed : 0
    const home = Math.round(g.base / 180) * 180
    const landing = Math.round((s.angle + g.speed * 0.16) / 180) * 180
    s.target = back ? Math.min(Math.max(landing, home - 180), home + 180) : 0
    settle()
  }

  const layer = 'absolute inset-0 h-full w-full object-contain object-top'
  return (
    <dialog
      ref={dialog}
      className="viewer"
      aria-label={drop.name}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') turnTo(previous, -1)
        if (event.key === 'ArrowRight') turnTo(next, 1)
      }}
    >
      <div ref={wall} className="concrete absolute inset-0" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(75%_48%_at_50%_34%,rgba(57,255,20,.12),transparent_75%),linear-gradient(to_bottom,rgba(9,9,11,.72),rgba(9,9,11,.6)_35%,rgba(9,9,11,.98)_80%)]" />
        <span className="neon-tube absolute top-[calc(6.4rem+env(safe-area-inset-top))] left-1/2 h-1 w-[min(52%,20rem)] -translate-x-1/2 rounded-full lg:left-[max(29vw,calc(50vw-14.9rem))]" />
      </div>

      <div className="relative mx-auto flex h-full max-w-6xl flex-col pt-[env(safe-area-inset-top)] lg:grid lg:grid-cols-[3fr_2fr] lg:grid-rows-[auto_1fr] lg:gap-x-10">
        <div ref={chrome} className="flex items-center justify-between px-5 pt-3 lg:col-span-2">
          <button type="button" onClick={onClose} className="flex h-11 items-center gap-2 rounded-xl border border-line bg-carbon/90 px-3.5 text-xs font-semibold">
            <ArrowLeft size={16} aria-hidden /> VOLVER
          </button>
          <span className="flex items-center gap-3 text-xs font-semibold">
            <span role="status">{copied ? 'ENLACE COPIADO' : place}</span>
            <button
              type="button"
              aria-label={`Compartir ${drop.name}`}
              onClick={async () => setCopied((await shareDrop(drop, dialog.current!)) === 'copied')}
              className="grid size-11 place-items-center rounded-xl border border-line bg-carbon/90"
            >
              {copied ? <Check size={18} aria-hidden /> : <Share size={18} aria-hidden />}
            </button>
          </span>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col">
        <span ref={tube} className="pipe pointer-events-none absolute top-[5px] left-1/2 h-2.5 w-[220vw] -translate-x-1/2" aria-hidden />
        <div
          className="relative min-h-0 flex-1 cursor-grab touch-pan-y px-8 pt-9 pb-2 select-none active:cursor-grabbing lg:pb-10"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div ref={flight} className="relative mx-auto h-full max-w-xl origin-top perspective-[1100px]">
            {/* El gancho no gira: la prenda da vuelta debajo de él, como en un gancho real */}
            <Hook part="back" className="absolute -top-9 left-1/2 h-[50px] -translate-x-1/2" />
            <span ref={patch} className="pipe absolute -top-[31px] left-1/2 h-2.5 w-8 -translate-x-1/2 shadow-none" aria-hidden />
            <Hook part="front" className="absolute -top-9 left-1/2 h-[50px] -translate-x-1/2" />
            <div key={drop.code} ref={card} className="relative h-full transform-3d">
              <div className="absolute inset-0 backface-hidden" style={{ transform: `translateZ(${DEPTH / 2}px)` }}>
                <Garment image={front} alt={back ? `${drop.name}, frente` : drop.name} className={layer} />
              </div>
              {back && (
                <div className="absolute inset-0 backface-hidden" style={{ transform: `rotateY(180deg) translateZ(${DEPTH / 2}px)` }}>
                  <Garment image={back} alt={`${drop.name}, espalda`} className={layer} />
                </div>
              )}
              {LAYERS.map((z) => {
                const behind = face === 'back' && back
                return (
                  <div key={z} aria-hidden className="absolute inset-0" style={{ transform: `${behind ? 'rotateY(180deg) ' : ''}translateZ(${DEPTH / 2 - z}px)` }}>
                    <Garment image={behind || front} alt="" className={`${layer} brightness-[.28]`} />
                  </div>
                )
              })}
            </div>
            <Stamp status={drop.status} className="text-[clamp(2.6rem,13vw,4.5rem)]" />
          </div>
        </div>
          {([[previous, -1, 'Prenda anterior', 'left-2', ChevronLeft], [next, 1, 'Prenda siguiente', 'right-2', ChevronRight]] as const).map(
            ([target, side, label, spot, Icon]) =>
              target && (
                <button
                  key={side}
                  type="button"
                  aria-label={`${label}: ${target.name}`}
                  onClick={() => turnTo(target, side)}
                  className={`absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-obsidian/80 active:scale-95 ${spot}`}
                >
                  <Icon size={22} aria-hidden />
                </button>
              ),
          )}
        </div>

        <div ref={info} className="relative mx-auto w-full max-w-xl shrink-0 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:self-center lg:pb-10">
          {back ? (
            <div role="group" aria-label="Lado de la prenda" className="mx-auto mb-3 grid max-w-72 grid-cols-2 rounded-xl border border-line bg-carbon p-1">
              {(['front', 'back'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  aria-pressed={face === side}
                  onClick={() => show(side)}
                  className={`flex h-11 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold ${face === side ? 'bg-line text-bone' : 'text-ash'}`}
                >
                  {face !== side && <RotateCw size={14} aria-hidden />}
                  {side === 'front' ? 'FRENTE' : 'ESPALDA'}
                </button>
              ))}
            </div>
          ) : (
            <p className="mb-3 text-center text-xs text-ash">SIN FOTO DE ESPALDA</p>
          )}
          <p className="text-xs text-ash">{drop.code}</p>
          <h1 className="mt-1 font-display text-[clamp(1.6rem,8vw,2.6rem)] leading-[1.02] text-balance uppercase">{drop.name}</h1>
          <dl className="mt-3 grid grid-cols-3 border-y border-line">
            {[
              ['Talla', drop.size, 'text-neon'],
              ['Precio', money(drop.price), ''],
              ['Stock', stockLabel(drop), ''],
            ].map(([name, value, tone]) => (
              <div key={name} className="border-line py-2 not-first:border-l not-first:pl-3">
                <dt className="text-[11px] text-ash">{name}</dt>
                <dd className={`text-sm font-semibold ${tone}`}>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={onToggleSaved}
            aria-pressed={saved}
            className={`flex h-13 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold transition-transform duration-150 active:scale-[0.98] ${
              saved ? 'border border-neon bg-carbon text-neon' : 'border border-line bg-carbon text-bone'
            }`}
          >
            {saved ? <BookmarkCheck size={18} aria-hidden /> : <Bookmark size={18} aria-hidden />}
            {saved ? 'GUARDADA' : 'GUARDAR'}
          </button>
          {drop.status === 'disponible' && (
            <button type="button" onClick={onAsk} className="flex h-13 flex-1 items-center justify-center gap-2 rounded-xl bg-neon text-sm font-bold text-obsidian transition-transform duration-150 active:scale-[0.98]">
              <MessageCircle size={18} aria-hidden /> LA QUIERO
            </button>
          )}
          </div>
        </div>
      </div>
    </dialog>
  )
}
