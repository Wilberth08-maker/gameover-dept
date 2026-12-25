import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import { FRAME, loadSheet, restOf, sheetOf, stageOf, STRIP_ANGLE, TURN, type Pose } from './chairSheets'

const DEGREES_PER_PX = 0.75
const easeInOut = (v: number) => (v < 0.5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2)
const mod = (v: number, n: number) => ((v % n) + n) % n

/** Silla de barbero: se gira con el dedo y toma la postura de lo que se va a hacer. Son imágenes ya dibujadas, no 3D en vivo. */
export function Chair({ pose, label }: { pose: Pose; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion() ?? false
  const [near, setNear] = useState(false)
  const [shown, setShown] = useState(false)
  /** `stage` solo tiene valor mientras se reclina; entonces se usa la tira. */
  const now = useRef<{ pose: Pose | null; angle: number; stage: number | null }>({ pose: null, angle: 0, stage: null })
  const wanted = useRef(pose)
  /** Cada movimiento nuevo invalida al anterior. */
  const move = useRef(0)
  const drag = useRef<{ x: number; at: number; speed: number } | null>(null)

  const draw = useCallback(() => {
    const { pose: current, angle, stage } = now.current
    const sheet = current && sheetOf(stage === null ? current : 'strip')
    const g = canvas.current?.getContext('2d')
    if (!sheet || !g) return
    const frame = stage === null ? mod(Math.round((angle / 360) * TURN), TURN) : Math.round(stage)
    g.clearRect(0, 0, FRAME.w, FRAME.h)
    g.drawImage(sheet, (frame % FRAME.cols) * FRAME.w, Math.floor(frame / FRAME.cols) * FRAME.h, FRAME.w, FRAME.h, 0, 0, FRAME.w, FRAME.h)
  }, [])

  /** Avanza de `from` a `to`. Responde falso si otro movimiento lo interrumpió. */
  const tween = useCallback(
    (id: number, from: number, to: number, ms: number, apply: (value: number) => void) =>
      new Promise<boolean>((resolve) => {
        const start = performance.now()
        const tick = (time: number) => {
          if (move.current !== id) return resolve(false)
          const k = ms > 0 ? Math.min(Math.max(time - start, 0) / ms, 1) : 1
          apply(from + (to - from) * easeInOut(k))
          draw()
          if (k < 1) requestAnimationFrame(tick)
          else resolve(true)
        }
        requestAnimationFrame(tick)
      }),
    [draw],
  )

  const settle = useCallback(
    (target: Pose, angle: number) => {
      now.current = { pose: target, angle, stage: null }
      draw()
    },
    [draw],
  )

  // Se descarga hasta que asoma: quien solo viene a preguntar no la paga
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: '-90px 0px' })
    observer.observe(canvas.current!)
    return () => {
      observer.disconnect()
      move.current++
    }
  }, [])

  useEffect(() => {
    wanted.current = pose
    if (!near) return
    const go = async () => {
      await loadSheet(pose)
      if (wanted.current !== pose || !canvas.current) return
      const from = now.current
      if (!from.pose) {
        settle(pose, restOf(pose))
        setShown(true)
        void loadSheet('strip').catch(() => undefined)
        return
      }
      if (from.pose === pose && from.stage === null) return
      const strip = reduced ? null : await loadSheet('strip').catch(() => null)
      if (wanted.current !== pose || !canvas.current) return
      if (!strip || drag.current) return settle(pose, reduced ? restOf(pose) : now.current.angle)

      const id = ++move.current
      const spin = (to: number) => {
        const start = now.current.angle
        return tween(id, start, to, 220 + Math.abs(to - start) * 2.1, (value) => (now.current.angle = value))
      }
      if (now.current.stage === null) {
        const turns = Math.round((now.current.angle - STRIP_ANGLE) / 360)
        if (!(await spin(STRIP_ANGLE + turns * 360))) return
        now.current.stage = stageOf(now.current.pose!)
      }
      const stage = now.current.stage
      if (!(await tween(id, stage, stageOf(pose), 200 + Math.abs(stageOf(pose) - stage) * 28, (value) => (now.current.stage = value)))) return
      settle(pose, STRIP_ANGLE)
      // Para el corte da la vuelta y termina de frente
      if (restOf(pose) !== STRIP_ANGLE) await spin(360 + restOf(pose))
    }
    // Sin señal se queda como estaba: los servicios y los botones no dependen de ella
    go().catch(() => undefined)
  }, [pose, near, reduced, settle, tween])

  /** Quien la toca manda: el movimiento en curso termina de golpe en la postura elegida. */
  const grab = () => {
    move.current++
    const { pose: current, stage, angle } = now.current
    if (current && (stage !== null || current !== wanted.current) && sheetOf(wanted.current)) settle(wanted.current, stage === null ? angle : STRIP_ANGLE)
  }

  const onPointerDown = (event: PointerEvent) => {
    if (!now.current.pose || !event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    grab()
    drag.current = { x: event.clientX, at: event.timeStamp, speed: 0 }
  }
  const onPointerMove = (event: PointerEvent) => {
    const last = drag.current
    if (!last || !event.isPrimary) return
    const turn = (event.clientX - last.x) * DEGREES_PER_PX
    const ms = Math.max(event.timeStamp - last.at, 1)
    now.current.angle += turn
    drag.current = { x: event.clientX, at: event.timeStamp, speed: last.speed * 0.4 + (turn / ms) * 0.6 }
    draw()
  }
  const onPointerUp = (event: PointerEvent) => {
    const last = drag.current
    drag.current = null
    // Si el dedo se detuvo antes de soltar, no sale girando
    if (!last || reduced || event.timeStamp - last.at > 80) return
    let speed = Math.max(Math.min(last.speed, 1.6), -1.6)
    const id = ++move.current
    let before = performance.now()
    const tick = (time: number) => {
      if (move.current !== id) return
      const ms = Math.min(Math.max(time - before, 0), 50)
      before = time
      now.current.angle += speed * ms
      speed *= Math.exp(-ms / 380)
      draw()
      if (Math.abs(speed) > 0.015) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 20 : event.key === 'ArrowLeft' ? -20 : 0
    if (!step) return
    event.preventDefault()
    grab()
    now.current.angle += step
    draw()
  }

  return (
    <div className="chair relative isolate mx-auto w-full max-w-[25rem]">
      <span className="neon-tube absolute top-1 left-[17%] h-1 w-[66%] rounded-full" aria-hidden />
      <span className="chair-glow pointer-events-none absolute -inset-x-10 -top-14 -bottom-6 -z-10" aria-hidden />
      <span className="chair-floor pointer-events-none absolute inset-x-[8%] bottom-[-3%] -z-10 h-[24%]" aria-hidden />
      <canvas
        ref={canvas}
        width={FRAME.w}
        height={FRAME.h}
        data-own-gesture
        tabIndex={0}
        role="img"
        aria-label={`Silla de barbero, ${label}. Se gira con las flechas.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={onKeyDown}
        className={`block w-full cursor-grab touch-pan-y rounded-2xl transition-opacity duration-500 select-none active:cursor-grabbing ${shown ? 'opacity-100' : 'opacity-0'}`}
        style={{ aspectRatio: `${FRAME.w} / ${FRAME.h}` }}
      />
      <p className="pt-1 text-center text-[11px] leading-4 text-ash" aria-hidden>
        ← Gírala con el dedo →
      </p>
    </div>
  )
}
