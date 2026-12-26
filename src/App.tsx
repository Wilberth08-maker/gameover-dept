import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { Preloader } from './components/brand/Preloader'
import { money } from './components/drops/catalog'
import { PieceLayer } from './components/drops/PieceLayer'
import { Ticket } from './components/order/Ticket'
import { ShutterFlash } from './components/fx/ShutterFlash'
import type { FilmState } from './components/hero/film'
import { FilmGate } from './components/hero/FilmGate'
import { Slide } from './components/hud/Slide'
import { HudDock } from './components/hud/HudDock'
import { TopBar } from './components/hud/TopBar'
import { useOrder } from './hooks/useOrder'
import { useSaved } from './hooks/useSaved'
import { useSwipeViews } from './hooks/useSwipeViews'
import { useView, VIEWS, type View } from './hooks/useView'
import { playFilmSound, warmFilmSound } from './lib/filmSound'
import { playPrint } from './lib/printSound'
import { playHang, playTick, playUnhook } from './lib/rackSound'
import { audioContext, playShutter } from './lib/shutter'
import { hasWebGL } from './lib/webgl'
import { readStore, writeStore } from './lib/storage'
import { DROPS } from './data/drops'
import { BarberView } from './views/BarberView'
import { DropsView } from './views/DropsView'
import { SavedView } from './views/SavedView'
import { StudioView } from './views/StudioView'

/** Si nadie toca PRESS START, la película arranca sola y en silencio. */
const AUTO_START_MS = 6000
/** Tope de espera, con la página a la vista, si ya tocaron y la escena no llega. Mientras tanto está SALTAR. */
const GIVE_UP_MS = 30000

const canFilm = () => hasWebGL() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function App() {
  const { view, item, go, swap, closeItem } = useView()
  const [loading, setLoading] = useState(true)
  /** La vista entra desde el lado donde está en el Dock: 1 derecha, -1 izquierda. */
  const [trail, setTrail] = useState({ view, side: 0 })
  if (trail.view !== view) setTrail({ view, side: Math.sign(VIEWS.indexOf(view) - VIEWS.indexOf(trail.view)) })
  // La portada se queda montada y en pausa: reconstruir su escena 3D congelaba medio segundo cada regreso
  const [studioSeen, setStudioSeen] = useState(view === 'studio')
  if (view === 'studio' && !studioSeen) setStudioSeen(true)
  const [sound, setSound] = useState(() => readStore('sound', false))
  const { saved, gone, toggle: toggleSaved, skipped, skip } = useSaved()
  /** Prenda descolgada: su gancho queda vacío en el rack. */
  const [away, setAway] = useState<string | null>(null)
  const { order: ticket, open: showTicket, close: closeTicket } = useOrder()
  const listing = view === 'drops' || view === 'saved'
  const piece = (listing && DROPS.find((drop) => drop.code === item)) || null

  /** Orden de las prendas colgadas. Se congela con el visor abierto: quitar una de SAVED no corta el recorrido. */
  const [order, setOrder] = useState<string[]>([])
  const open = useRef(piece)
  open.current = piece
  const onOrder = useCallback((codes: string[]) => setOrder((now) => (open.current && now.includes(open.current.code) ? now : codes)), [])

  // La apertura corre la primera vez que se ve la portada, aunque se haya entrado por otra sección
  const [film, setFilm] = useState<FilmState>(() => (canFilm() ? 'gate' : 'done'))
  const filming = film !== 'done' && view === 'studio'
  const [sceneReady, setSceneReady] = useState(false)
  /** Ya se dibujó el primer cuadro de la película. */
  const rolling = useRef(false)
  const stopFilmSound = useRef<() => void>(() => undefined)
  const giveUp = useRef(0)

  const endFilm = useCallback(() => setFilm('done'), [])
  // Si la escena se cae antes de empezar, la película espera al reintento
  const onSceneLost = useCallback(() => {
    if (!rolling.current) return
    stopFilmSound.current()
    endFilm()
  }, [endFilm])

  const playFilm = (withSound: boolean) => {
    setSound(withSound)
    writeStore('sound', withSound)
    // Se desbloquea aquí, dentro del toque; la banda sonora empieza con el primer cuadro
    if (withSound) audioContext()
    setFilm('playing')
  }

  const onFilmStart = () => {
    rolling.current = true
    clearTimeout(giveUp.current)
    stopFilmSound.current()
    if (sound && audioContext()?.state === 'running') stopFilmSound.current = playFilmSound()
  }

  const skipFilm = () => {
    stopFilmSound.current()
    endFilm()
  }

  useEffect(() => {
    if (!loading && filming && film === 'gate') warmFilmSound()
  }, [loading, filming, film])

  // Arranca sola solo si la escena está lista y la página a la vista: en segundo plano nadie la vería
  useEffect(() => {
    if (loading || !filming || film !== 'gate' || !sceneReady) return
    let timer = 0
    const count = () => {
      clearTimeout(timer)
      if (!document.hidden) timer = window.setTimeout(() => setFilm('playing'), AUTO_START_MS)
    }
    count()
    document.addEventListener('visibilitychange', count)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', count)
    }
  }, [loading, filming, film, sceneReady])

  useEffect(() => {
    if (film !== 'playing') return
    const wait = () => {
      clearTimeout(giveUp.current)
      if (!document.hidden && !rolling.current) giveUp.current = window.setTimeout(endFilm, GIVE_UP_MS)
    }
    wait()
    const onVisibility = () => {
      // Si aún no empezaba, los espera; a la mitad se corta, para que no se quede sonando sola
      if (!rolling.current) return wait()
      if (!document.hidden) return
      stopFilmSound.current()
      endFilm()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(giveUp.current)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [film, endFilm])

  // La película es a pantalla completa: sin desplazamiento y solo en la portada
  useEffect(() => {
    if (view !== 'studio' && film === 'playing') {
      stopFilmSound.current()
      endFilm()
    }
    document.documentElement.style.overflow = filming ? 'hidden' : ''
  }, [view, film, filming, endFilm])

  // La pestaña lleva el nombre de lo que se ve, aunque se haya entrado por el enlace de una prenda
  useEffect(() => {
    document.title = piece ? `${piece.name} · Talla ${piece.size} · ${money(piece.price)} — GAME OVER DEPT.` : 'GAME OVER DEPT. — Barbería en Chetumal'
  }, [piece])

  const finishLoading = useCallback(() => setLoading(false), [])

  // Con llaves: en Chrome reciente scrollTo devuelve una promesa y React no admite retornarla.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view])

  const select = (next: View, code?: string) => {
    if (next === view && !item) return
    if (sound) playShutter()
    go(next, code)
  }

  useSwipeViews(view, !loading && !filming && !piece && !ticket, select)

  const openPiece = (code: string) => {
    if (sound) playUnhook()
    go(view, code)
  }

  const openTicket = (next: Parameters<typeof showTicket>[0]) => {
    if (sound) playPrint()
    showTicket(next)
  }

  const swapPiece = (code: string) => {
    if (sound) playTick(1200)
    swap(code)
  }

  // Suena al volver a colgarse, también con el botón "atrás"
  const onAway = useCallback(
    (code: string | null) => {
      if (!code && away && sound) playHang()
      if (code !== away) setAway(code)
    },
    [away, sound],
  )

  const shutter = () => {
    if (sound) playShutter()
  }

  const toggleSound = () => {
    const next = !sound
    setSound(next)
    writeStore('sound', next)
    if (next) playShutter()
  }

  return (
    <MotionConfig reducedMotion="user">
      <div inert={loading} className={`mx-auto flex min-h-dvh max-w-xl flex-col ${view === 'studio' ? '' : 'dock-clearance'}`}>
        <div inert={filming} className={`relative z-10 transition-opacity duration-500 ${filming ? 'opacity-0' : 'opacity-100'}`}>
          <TopBar sound={sound} onToggleSound={toggleSound} wide={view !== 'studio'} />
        </div>
        <main className="flex flex-1 flex-col">
          {studioSeen && (
            <Slide active={view === 'studio'} side={trail.side}>
              <StudioView active={view === 'studio'} film={film} onFilmStart={onFilmStart} onFilmEnd={endFilm} onSceneReady={setSceneReady} onSceneLost={onSceneLost} sound={sound} onDrops={(code) => select('drops', code)} onShutter={shutter} />
            </Slide>
          )}
          {view !== 'studio' && (
            <Slide key={view} active side={trail.side}>
          {view === 'barber' && <BarberView saved={saved} onToggleSaved={toggleSaved} onOrder={(offer) => openTicket({ drops: [], offers: [offer] })} />}
          {view === 'drops' && <DropsView sound={sound} away={away} onOpen={openPiece} onOrder={onOrder} />}
          {view === 'saved' && <SavedView saved={saved} gone={gone} skipped={skipped} onSkip={skip} sound={sound} away={away} onOpen={openPiece} onRemove={toggleSaved} onAsk={openTicket} onDrops={() => select('drops')} onOrder={onOrder} />}
            </Slide>
          )}
        </main>
        <div inert={filming} className={`transition-opacity duration-500 ${filming ? 'opacity-0' : 'opacity-100'}`}>
          <HudDock view={view} savedCount={saved.length} onSelect={(next) => select(next)} />
        </div>
      </div>
      {!loading && <PieceLayer piece={piece} order={order} onSwap={swapPiece} saved={saved} onToggleSaved={toggleSaved} onAsk={(drop) => openTicket({ drops: [drop], offers: [] })} onClose={closeItem} onAway={onAway} />}
      {ticket && <Ticket order={ticket} onClose={closeTicket} />}
      <AnimatePresence>{!loading && filming && film === 'gate' && <FilmGate key="gate" onStart={playFilm} />}</AnimatePresence>
      {filming && film === 'playing' && !sceneReady && (
        <p role="status" className="film-wait pointer-events-none fixed inset-0 z-20 grid place-items-center font-display text-3xl">
          ENCENDIENDO…
        </p>
      )}
      {filming && film === 'playing' && (
        <button
          type="button"
          onClick={skipFilm}
          className="fixed top-[calc(0.75rem+env(safe-area-inset-top))] right-3 z-30 h-11 rounded-xl border border-line bg-obsidian/80 px-4 text-xs font-semibold text-bone"
        >
          SALTAR
        </button>
      )}
      <ShutterFlash trigger={view} />
      <div className="grain" aria-hidden />
      <AnimatePresence>{loading && <Preloader key="preloader" ready={!filming || sceneReady} onDone={finishLoading} />}</AnimatePresence>
    </MotionConfig>
  )
}
