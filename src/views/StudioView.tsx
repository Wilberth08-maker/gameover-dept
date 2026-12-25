import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react'
import { GoLogo } from '../components/brand/GoLogo'
import { ShutterFlash } from '../components/fx/ShutterFlash'
import { HeroPanel } from '../components/hero/HeroPanel'
import { RoomPanel } from '../components/hero/RoomPanel'
import { SceneBoundary } from '../components/hero/SceneBoundary'
import { frameMirror, frameRoom, glassPiece } from '../components/hero/framing'
import type { FilmState } from '../components/hero/film'
import type { Place } from '../components/three/StudioCanvas'
import { ADDRESS, MAPS_URL } from '../data/business'
import { DROPS } from '../data/drops'
import { useMirrorRoom } from '../hooks/useMirrorRoom'
import { playCrtOff, startNeonHum } from '../lib/studioSound'
import { hasWebGL } from '../lib/webgl'

const StudioCanvas = lazy(async () => {
  const scene = await import('../components/three/StudioCanvas')
  await scene.prepare()
  return scene
})

/** Más recorrido que esto es un gesto sobre el cromo, no un toque. */
const TAP_SLOP_PX = 10
const MAX_RETRIES = 2

interface StudioViewProps {
  /** Falso mientras se ve otra sección: la escena queda en pausa. */
  active: boolean
  film: FilmState
  onFilmStart: () => void
  onFilmEnd: () => void
  sound: boolean
  /** Abre el drop, o una pieza concreta. */
  onDrops: (code?: string) => void
  onShutter: () => void
}

/** Portada. Todo lo que se toca es HTML: sin WebGL queda el logo y se puede agendar igual. */
export function StudioView({ active, film, onFilmStart, onFilmEnd, sound, onDrops, onShutter }: StudioViewProps) {
  const reduced = useReducedMotion() ?? false
  const { inside, enter, leave } = useMirrorRoom()
  const [attempt, setAttempt] = useState(0)
  const failed = attempt > MAX_RETRIES || !hasWebGL()
  // Construir la escena ocupa al teléfono: si se llega deslizando, espera a que termine el movimiento
  const [calm, setCalm] = useState(film !== 'done')
  useEffect(() => {
    const timer = setTimeout(() => setCalm(true), 420)
    return () => clearTimeout(timer)
  }, [])
  const [ready, setReady] = useState(false)
  const [place, setPlace] = useState<Place>(inside ? 'room' : 'mirror')
  const [pieceCode, setPieceCode] = useState<string | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0, top: 0, hero: 0, room: 0 })

  const stageRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const roomRef = useRef<HTMLDivElement>(null)
  const mirrorRef = useRef<HTMLButtonElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  /** Posición del dedo de -1 a 1. Es un ref: moverlo no vuelve a renderizar React. */
  const pointer = useRef({ x: 0, at: -Infinity })
  const press = useRef({ x: 0, moved: false })

  useLayoutEffect(() => {
    const stage = stageRef.current!
    const measure = () => {
      // Oculta mide cero: se conservan las medidas para no reconstruir la escena
      if (!stage.clientHeight) return
      const next = {
        w: stage.clientWidth,
        h: stage.clientHeight,
        top: backRef.current!.parentElement!.offsetTop,
        hero: heroRef.current!.offsetTop,
        room: roomRef.current!.offsetTop,
      }
      setSize((prev) => (Object.keys(next).every((k) => next[k as keyof typeof next] === prev[k as keyof typeof next]) ? prev : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    for (const el of [stage, heroRef.current!, roomRef.current!]) observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const mirrorShot = useMemo(() => frameMirror(size.w, size.h, size.top, size.hero - 14), [size])
  const roomShot = useMemo(() => frameRoom(size.w, size.h, size.room - 10), [size])

  const live = !failed && ready
  const inRoom = active && live && inside && place === 'room'
  const filming = film !== 'done' && !failed
  const atMirror = active && !filming && (!live || (!inside && place === 'mirror'))

  // El foco sigue a la escena: el control que se tocó deja de estar disponible
  const focusedPlace = useRef<Place>(inside ? 'room' : 'mirror')
  useEffect(() => {
    if (!live) return
    const current = inRoom ? 'room' : atMirror ? 'mirror' : null
    if (!current || current === focusedPlace.current) return
    focusedPlace.current = current
    ;(inRoom ? backRef : mirrorRef).current?.focus({ preventScroll: true })
  }, [live, inRoom, atMirror])

  useEffect(() => {
    if (!inside || !active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') leave()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inside, active, leave])

  const piece = atMirror ? DROPS.find((drop) => drop.code === pieceCode) : undefined
  const pieceBox = glassPiece(mirrorShot, size.hero - 6)

  // Obturador al llegar al estudio, junto con el destello
  const arrived = useRef(inRoom)
  useEffect(() => {
    if (inRoom && !arrived.current) onShutter()
    arrived.current = inRoom
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inRoom])

  // Neón de fondo: solo dentro, con el sonido activado y la página a la vista
  useEffect(() => {
    if (!sound || !inRoom) return
    let stop = startNeonHum()
    const onVisibility = () => {
      stop()
      stop = document.hidden ? () => undefined : startNeonHum()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stop()
    }
  }, [sound, inRoom])

  // Al ir a WhatsApp el teléfono puede retirar WebGL: se reintenta al volver antes de usar el respaldo
  const onFail = useCallback(() => {
    onFilmEnd()
    setReady(false)
    setPieceCode(null)
    const retry = () => setAttempt((n) => n + 1)
    if (!document.hidden) return retry()
    document.addEventListener('visibilitychange', retry, { once: true })
  }, [onFilmEnd])
  const onReady = useCallback(() => setReady(true), [])

  const track = (event: PointerEvent) => {
    const box = stageRef.current!.getBoundingClientRect()
    pointer.current.x = ((event.clientX - box.left) / box.width) * 2 - 1
    pointer.current.at = performance.now()
    if (Math.abs(event.clientX - press.current.x) > TAP_SLOP_PX) press.current.moved = true
  }

  const tapMirror = (event: React.MouseEvent) => {
    // detail 0: teclado o lector de pantalla, no hubo arrastre
    if (event.detail !== 0 && press.current.moved) return
    if (sound) playCrtOff()
    enter()
  }

  return (
    <>
      <section className="relative h-[calc(100dvh-var(--topbar))] min-h-105 shrink-0" aria-label="Portada">
        <div
          ref={stageRef}
          onPointerMove={track}
          className="absolute -top-(--topbar) bottom-0 left-1/2 w-screen -translate-x-1/2 touch-pan-y overflow-hidden"
        >
          {!failed && calm && size.h > 0 && (
            <SceneBoundary key={attempt} onFail={onFail}>
              <Suspense fallback={null}>
                <div
                  className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}
                  aria-hidden
                >
                  <StudioCanvas
                    inside={inside}
                    key={mirrorShot.width}
                    started={film === 'playing' && ready}
                    skip={film === 'done'}
                    onFilmStart={onFilmStart}
                    onFilmEnd={onFilmEnd}
                    mirrorShot={mirrorShot}
                    roomShot={roomShot}
                    pointer={pointer}
                    reduced={reduced}
                    onPlace={setPlace}
                    onPiece={setPieceCode}
                    onReady={onReady}
                    onFail={onFail}
                  />
                </div>
              </Suspense>
            </SceneBoundary>
          )}

          {!live && !filming && (
            <div
              className="absolute inset-x-0 grid place-items-center px-5"
              style={{ top: size.top, height: Math.max(size.hero - size.top - 16, 0) }}
            >
              <GoLogo variant="chrome" title="Logo GO" className="max-h-full w-full max-w-sm" />
            </div>
          )}

          {/* Funde la escena con los botones y el Dock */}
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 transition-[height,opacity] duration-700 ${filming ? 'opacity-0' : 'opacity-100'}`}
            style={{
              height: inside && !failed ? size.h - size.room + 6 : size.h - size.hero + 48,
              // En la portada se ve el muro; solo se oscurece donde el espejo queda detrás del título
              background:
                inside || failed
                  ? 'linear-gradient(to top, var(--color-obsidian) calc(100% - 56px), transparent)'
                  : mirrorShot.overlap > 0
                    ? `linear-gradient(to bottom, transparent, var(--color-obsidian) 44px, var(--color-obsidian) ${40 + mirrorShot.overlap}px, rgb(9 9 11 / .35) ${100 + mirrorShot.overlap}px)`
                    : 'linear-gradient(to bottom, transparent, rgb(9 9 11 / .35) 60px)',
            }}
            aria-hidden
          />

          {live && (
            <button
              ref={mirrorRef}
              type="button"
              inert={!atMirror}
              aria-label="Entrar al estudio"
              onPointerDown={(event) => {
                press.current = { x: event.clientX, moved: false }
                track(event)
              }}
              onClick={tapMirror}
              className="absolute touch-pan-y rounded-2xl select-none"
              style={mirrorShot.hit}
            />
          )}
          {live && piece && (
            <button
              type="button"
              onClick={() => onDrops(piece.code)}
              aria-label={`Ver ${piece.name}, ${piece.code}, $${piece.price} MXN`}
              className="absolute flex touch-pan-y items-end justify-center select-none"
              style={pieceBox}
            >
              <span className="flex items-center gap-1 rounded-md border border-line bg-obsidian/90 px-2 py-1 text-[11px] leading-4 font-semibold whitespace-nowrap">
                {piece.code} · ${piece.price} <ArrowRight size={12} aria-hidden />
              </span>
            </button>
          )}
          {inRoom && (
            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={() => onDrops()}
              className="absolute touch-pan-y"
              style={roomShot.hit}
            />
          )}

          <div
            inert={!inRoom}
            className={`absolute inset-x-0 top-(--topbar) mx-auto flex max-w-xl justify-between px-5 pt-1 transition-opacity duration-300 ${inRoom ? 'opacity-100' : 'opacity-0'}`}
          >
            <button
              ref={backRef}
              type="button"
              onClick={leave}
              className="flex h-11 items-center gap-2 rounded-xl border border-line bg-carbon/90 px-3.5 text-xs font-semibold"
            >
              <ArrowLeft size={16} aria-hidden /> VOLVER
            </button>
            <button
              type="button"
              onClick={() => onDrops()}
              className="flex h-11 items-center gap-2 rounded-xl border border-line bg-carbon/90 px-3.5 text-xs font-semibold"
            >
              VER DROP 2026 <ArrowRight size={16} aria-hidden />
            </button>
          </div>

          <div
            ref={heroRef}
            inert={!atMirror}
            className={`hero-panel absolute inset-x-0 mx-auto max-w-xl px-5 lg:max-w-5xl transition-opacity duration-300 ${atMirror ? 'opacity-100' : 'opacity-0'}`}
          >
            <HeroPanel onDrops={() => onDrops()} />
          </div>
          <div
            ref={roomRef}
            inert={!inRoom}
            className={`hero-panel absolute left-1/2 -translate-x-1/2 transition-opacity duration-300 ${inRoom ? 'opacity-100' : 'opacity-0'}`}
            style={{ width: roomShot.pair || '100%' }}
          >
            <RoomPanel />
          </div>
        </div>
      </section>

      <section className="px-5 pt-6" aria-labelledby="ubicacion">
        <h2 id="ubicacion" className="font-display text-2xl leading-none uppercase">
          Ubicación
        </h2>
        <a
          href={MAPS_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex min-h-11 items-center gap-3 text-sm leading-relaxed text-ash underline decoration-line underline-offset-4"
        >
          <MapPin size={18} className="shrink-0" aria-hidden />
          <span>
            {ADDRESS.street}, {ADDRESS.area}
            <br />
            {ADDRESS.city}
          </span>
        </a>
      </section>
      <ShutterFlash trigger={place === 'room' ? 'room' : 'mirror'} />
    </>
  )
}
