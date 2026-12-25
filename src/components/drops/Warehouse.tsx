import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DAGGER, EIGHT, HEART, RAZOR, ROSE, SMILEY, SWALLOW, type Flash } from '../three/flash'
import type { RailId } from './catalog'
import '../../firma/w-mark'

const INK = { pink: '#e03584', green: '#46c234', black: '#0a0a0c', bone: '#d9d5c9' }

/** Tatuaje de la portada, pintado en el muro. */
export function Tattoo({ art, text, className }: { art: Flash; text?: string; className: string }) {
  return (
    <svg viewBox="-62 -62 124 124" className={`worn pointer-events-none absolute -z-10 ${className}`} strokeLinejoin="round" strokeLinecap="round" fill="none" aria-hidden>
      <path d={art.shape} fill={INK.bone} stroke={INK.bone} strokeWidth="7" />
      {art.parts.map(({ d, fill, line }) => (
        <path key={d} d={d} fill={fill && INK[fill]} stroke={line ? INK.black : undefined} strokeWidth={line} />
      ))}
      {text && (
        <text x="0" y="7" textAnchor="middle" fontSize="17" fill={INK.black} className="font-tag">
          {text}
        </text>
      )}
    </svg>
  )
}

/**
 * Uno manda por piso, siempre de distinto tamaño; en computadora hay espacio para un segundo. Van junto al título, en las orillas
 * o en el hueco izquierdo de la computadora: donde la ropa no los tapa.
 */
const ART: Record<RailId, [Flash, string, string?][]> = {
  camisas: [
    [ROSE, '-top-10 -right-8 w-44 rotate-12 lg:top-24 lg:right-auto lg:left-[7%] lg:w-72 lg:-rotate-12'],
    [RAZOR, 'right-[9%] -bottom-4 w-36 rotate-[38deg] max-lg:hidden'],
  ],
  deportivo: [
    [SMILEY, '-top-14 right-3 w-36 -rotate-12 max-[359px]:w-28 lg:top-20 lg:right-auto lg:left-[9%] lg:w-60'],
    [SWALLOW, 'right-[14%] -bottom-10 w-28 rotate-6 max-lg:hidden'],
  ],
  hoodies: [
    [DAGGER, '-top-12 right-2 w-40 rotate-[68deg] lg:top-20 lg:right-auto lg:left-[10%] lg:w-64 lg:rotate-[28deg]'],
    [EIGHT, 'right-2 bottom-[-5.5rem] w-20 rotate-12 lg:right-[11%] lg:w-24'],
  ],
  pantalones: [
    [SWALLOW, '-top-6 -right-7 w-32 -rotate-[20deg] lg:top-28 lg:right-auto lg:left-[8%] lg:w-56'],
    [ROSE, 'right-[7%] -bottom-16 w-44 -rotate-[25deg] max-lg:hidden'],
  ],
  shorts: [
    [HEART, '-top-12 right-4 w-36 rotate-[14deg] lg:top-24 lg:right-auto lg:left-[9%] lg:w-60 lg:-rotate-[9deg]', 'Chetumal'],
  ],
}
export const RailArt = ({ id }: { id: RailId }) => ART[id].map(([art, place, text]) => <Tattoo key={place} art={art} text={text} className={place} />)

const CARD = ['#4b4238', '#3b342c', '#2f2a25']

/** Caja de cartón en la penumbra, con cinta negra y letras de esténcil. */
export function Crate({ w, h, text, tone = 0, className = '' }: { w: number; h: number; text: string; tone?: number; className?: string }) {
  const d = Math.round(w * 0.2)
  const t = Math.round(d * 0.6)
  const id = `caja-${w}-${h}`
  return (
    <svg width={w + d} height={h + t} viewBox={`0 0 ${w + d} ${h + t}`} className={`block drop-shadow-[0_9px_8px_rgba(0,0,0,.8)] ${className}`} aria-hidden>
      <defs>
        <linearGradient id={id} x2=".35" y2="1">
          <stop stopColor={CARD[tone]} />
          <stop offset="1" stopColor="#15120f" />
        </linearGradient>
      </defs>
      <path d={`M0 ${t}L${d} 0H${w + d}L${w} ${t}Z`} fill="#5b5145" opacity={1 - tone * 0.2} />
      <path d={`M${w} ${t}L${w + d} 0V${h}L${w} ${h + t}Z`} fill="#0e0c0a" />
      <path d={`M0 ${t}H${w}V${h + t}H0Z`} fill={`url(#${id})`} />
      <path d={`M0 ${t + 0.5}H${w}`} stroke="#080706" />
      <path d={`M${w * 0.4} ${t}L${w * 0.4 + d} 0h${w * 0.17}L${w * 0.57} ${t}v${h * 0.3}l${-w * 0.04} -3l${-w * 0.05} 4l${-w * 0.04} -4l${-w * 0.04} 2Z`} fill="#0b0b0d" />
      <text x={w * 0.07} y={t + h * 0.82} fontSize={Math.min(h * 0.28, (w * 1.75) / text.length)} fill="#cfcbc0" opacity=".66" className="font-display">
        {text}
      </text>
      <path d={`M${w * 0.77} ${t + h * 0.12}h${w * 0.15}v${h * 0.2}h${-w * 0.15}Z`} fill="#a9a598" opacity=".55" />
      <path d={[0.79, 0.81, 0.835, 0.85, 0.875, 0.895].map((x) => `M${w * x} ${t + h * 0.15}v${h * 0.13}`).join('')} stroke="#111" strokeWidth={w * 0.009} />
    </svg>
  )
}

/** Repisa a media bodega. */
export function Shelf() {
  return (
    <div className="relative h-28" aria-hidden>
      <div className="absolute inset-x-0 bottom-2">
        <div className="mx-auto flex max-w-5xl items-end px-7">
          <Crate w={104} h={62} text="GO-2026" tone={1} />
          <Crate w={62} h={38} text="VOL.01" tone={2} className="ml-1" />
        </div>
      </div>
      <span className="absolute inset-x-0 bottom-0 h-2.5 bg-[linear-gradient(#8a8a91,#2a2a2e_35%,#050506)] shadow-[0_14px_18px_rgba(0,0,0,.65)]" />
    </div>
  )
}

/** Piso: cierra la bodega y llega hasta abajo del Dock. */
function Floor({ onCrate }: { onCrate: () => void }) {
  return (
    <div className="relative mt-4 h-[24rem]">
      <div className="absolute inset-x-0 bottom-0 h-44 border-t border-black bg-[linear-gradient(#37373a,#141416_45%,#09090b)]" aria-hidden />
      <div className="relative mx-auto h-full max-w-5xl">
        <w-mark className="absolute top-0 left-6" />
        {/* Pintura que solo se ve con la luz apagada */}
        <span className="secret absolute top-11 right-5 -rotate-6 font-tag text-3xl whitespace-nowrap" aria-hidden>
          insert coin ↓
        </span>
        <button type="button" onClick={onCrate} aria-label="Caja GAME OVER" className="absolute right-6 bottom-[8.6rem] flex flex-col items-start">
          <Crate w={96} h={54} text="CHETUMAL" tone={1} className="-mb-1.5 ml-7" />
          <Crate w={138} h={88} text="GAME OVER" className="relative" />
        </button>
        <Crate w={70} h={42} text="S/M/L" tone={2} className="absolute right-[11.5rem] bottom-[8.2rem] max-[359px]:hidden" />
      </div>
    </div>
  )
}

const HOLE = 340
/** Apagón: todo negro salvo la luz que sigue al dedo. No tapa los toques: la bodega se explora igual. */
function Blackout({ onEnd }: { onEnd: () => void }) {
  const light = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const move = (x: number, y: number) => {
      light.current!.style.transform = `translate(${x - HOLE / 2}px, ${y - HOLE / 2}px)`
    }
    move(window.innerWidth / 2, window.innerHeight * 0.4)
    const onPointer = (event: PointerEvent) => move(event.clientX, event.clientY)
    const onTouch = (event: TouchEvent) => move(event.touches[0].clientX, event.touches[0].clientY)
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onEnd()
    const passive = { passive: true }
    window.addEventListener('pointermove', onPointer, passive)
    window.addEventListener('pointerdown', onPointer, passive)
    // Al desplazar la página el navegador corta los eventos de puntero, pero no los táctiles
    window.addEventListener('touchmove', onTouch, passive)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('touchmove', onTouch)
      window.removeEventListener('keydown', onKey)
    }
  }, [onEnd])
  return (
    <>
      <div className="blackout pointer-events-none fixed inset-0 z-[35] overflow-hidden" aria-hidden>
        <div ref={light} className="torch" style={{ width: HOLE, height: HOLE }} />
      </div>
      <button
        type="button"
        onClick={onEnd}
        className="fixed top-[calc(4.25rem+env(safe-area-inset-top))] left-1/2 z-[36] h-11 -translate-x-1/2 rounded-xl border border-neon bg-obsidian px-4 text-xs font-semibold whitespace-nowrap text-neon"
      >
        PRENDER LA LUZ
      </button>
    </>
  )
}

/** CONTINUE? con cuenta regresiva. Continuar descuelga una prenda disponible al azar. */
function Continue({ onPlay, onClose }: { onPlay: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [left, setLeft] = useState(9)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    dialog.current!.showModal()
  }, [])
  useEffect(() => {
    const timer = setTimeout(() => (left < 0 ? close.current() : setLeft(left - 1)), left < 0 ? 1600 : 1000)
    return () => clearTimeout(timer)
  }, [left])
  return (
    <dialog ref={dialog} aria-label="Continue?" onCancel={onClose} className="arcade m-auto w-[min(21rem,calc(100vw-2.5rem))] rounded-2xl border border-line bg-obsidian p-6 text-center text-bone backdrop:bg-black/80">
      <p className="font-display text-5xl uppercase">{left < 0 ? 'Game over' : 'Continue?'}</p>
      <p className="mt-1 font-display text-[7rem] leading-none text-neon" aria-hidden>
        {Math.max(left, 0)}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-ash">Te descolgamos una prenda disponible al azar.</p>
      <button type="button" disabled={left < 0} onClick={onPlay} className="mt-4 h-13 w-full rounded-xl bg-neon text-sm font-bold text-obsidian disabled:opacity-40">
        INSERT COIN
      </button>
      <button type="button" onClick={onClose} className="mt-1 h-11 w-full text-xs font-semibold text-ash">
        SALIR
      </button>
    </dialog>
  )
}

interface WarehouseProps {
  children: ReactNode
  dark?: boolean
  onLight?: () => void
  /** Abre una prenda al azar. Sin esto no hay piso ni cajas. */
  onRandom?: () => void
}

/** Un solo lugar: muro continuo, dos postes que unen todos los tubos y piso. */
export function Warehouse({ children, dark = false, onLight, onRandom }: WarehouseProps) {
  const [asking, setAsking] = useState(false)
  return (
    <div data-dark={dark || undefined} className="warehouse concrete relative isolate ml-[calc(50%-50vw)] w-screen flex-1">
      <div className="absolute inset-0 -z-30 bg-[linear-gradient(#09090b_1rem,rgba(9,9,11,.64)_13rem,rgba(9,9,11,.6)_60%,rgba(9,9,11,.74))]" aria-hidden />
      <span className="post left-1 lg:left-9" aria-hidden />
      <span className="post right-1 lg:right-9" aria-hidden />
      {children}
      {onRandom && <Floor onCrate={() => setAsking(true)} />}
      {dark && onLight && <Blackout onEnd={onLight} />}
      {asking && (
        <Continue
          onClose={() => setAsking(false)}
          onPlay={() => {
            setAsking(false)
            onRandom!()
          }}
        />
      )}
    </div>
  )
}
