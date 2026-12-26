import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import { hasWebGL } from '../../lib/webgl'
import type { LiveChair } from './chairLive'
import { LEAN, type Pose } from './chairPoses'

const STILLS = import.meta.glob<string>('../../assets/chair/*.webp', { eager: true, query: '?url', import: 'default' })
/** Se prepara poco después de entrar a la sección, para que ya esté lista al bajar. */
const WARM_MS = 700
const MAX_LOST = 2

/** Una sola silla para toda la visita: volver a la sección no la arma de nuevo. */
let shared: Promise<LiveChair> | null = null
let lost = 0
const getChair = () => (shared ??= import('./chairLive').then((scene) => scene.createChair()))

/** Silla de barbero: se gira con el dedo y toma la postura de lo que se va a hacer. Sin WebGL queda la imagen. */
export function Chair({ pose, label }: { pose: Pose; label: string }) {
  const host = useRef<HTMLDivElement>(null)
  const chair = useRef<LiveChair | null>(null)
  const reduced = useReducedMotion() ?? false
  const [live, setLive] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const latest = useRef({ pose, reduced })
  latest.current = { pose, reduced }

  useEffect(() => {
    if (!hasWebGL() || lost > MAX_LOST) return
    const box = host.current!
    let gone = false
    const fit = () => chair.current && box.clientWidth && chair.current.resize(box.clientWidth, box.clientHeight)
    const observer = new ResizeObserver(fit)
    const retry = () => setAttempt((n) => n + 1)

    const timer = setTimeout(async () => {
      try {
        const ready = await getChair()
        if (gone) return
        chair.current = ready
        // Al ir a WhatsApp el teléfono puede retirar WebGL: queda la imagen y se rearma al volver
        ready.onLost = () => {
          lost++
          shared = null
          chair.current = null
          ready.canvas.remove()
          ready.dispose()
          setLive(false)
          if (document.hidden) document.addEventListener('visibilitychange', retry, { once: true })
          else retry()
        }
        ready.canvas.className = 'absolute inset-0 h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing'
        box.append(ready.canvas)
        fit()
        observer.observe(box)
        ready.calm(latest.current.reduced)
        const now = latest.current.pose
        ready.go(LEAN[now], now === 'corte', true)
        setLive(true)
      } catch {
        // Sin señal o sin memoria: queda la imagen, y se intenta de nuevo en la próxima visita a la sección
        shared = null
      }
    }, WARM_MS)

    return () => {
      gone = true
      clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', retry)
      if (!chair.current) return
      chair.current.onLost = () => {
        lost++
        shared = null
      }
      chair.current.canvas.remove()
      chair.current.sleep()
      chair.current = null
    }
  }, [attempt])

  useEffect(() => {
    chair.current?.calm(reduced)
    chair.current?.go(LEAN[pose], pose === 'corte', reduced)
  }, [pose, reduced])

  const onKeyDown = (event: KeyboardEvent) => {
    const turn = event.key === 'ArrowRight' ? 0.35 : event.key === 'ArrowLeft' ? -0.35 : 0
    if (!turn || !chair.current) return
    event.preventDefault()
    chair.current.nudge(turn)
  }

  return (
    <div className="relative isolate mx-auto w-full max-w-[25rem]">
      <span className="neon-tube absolute top-1 left-[17%] h-1 w-[66%] rounded-full" aria-hidden />
      <span className="chair-glow pointer-events-none absolute -inset-x-10 -top-14 -bottom-6 -z-10" aria-hidden />
      <span className="chair-floor pointer-events-none absolute inset-x-[8%] bottom-[-3%] -z-10 h-[24%]" aria-hidden />
      <div
        ref={host}
        data-own-gesture
        tabIndex={0}
        role="img"
        aria-label={`Silla de barbero, ${label}. Se gira con las flechas.`}
        onKeyDown={onKeyDown}
        className="relative aspect-[590/506] w-full rounded-2xl"
      >
        {!live && <img src={STILLS[`../../assets/chair/${pose}.webp`]} alt="" loading="lazy" draggable={false} className="absolute inset-0 h-full w-full" />}
      </div>
      <p className={`pt-1 text-center text-[11px] leading-4 text-ash transition-opacity ${live ? 'opacity-100' : 'opacity-0'}`} aria-hidden>
        ← Gírala con el dedo →
      </p>
    </div>
  )
}
