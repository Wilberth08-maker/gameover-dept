import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Preloader } from './components/brand/Preloader'
import { ShutterFlash } from './components/fx/ShutterFlash'
import type { FilmState } from './components/hero/film'
import { FilmGate } from './components/hero/FilmGate'
import { HudDock } from './components/hud/HudDock'
import { TopBar } from './components/hud/TopBar'
import { useView, type View } from './hooks/useView'
import { playFilmSound, warmFilmSound } from './lib/filmSound'
import { audioContext, playShutter } from './lib/shutter'
import { hasWebGL } from './lib/webgl'
import { readStore, writeStore } from './lib/storage'
import { DROPS } from './data/drops'
import { PiecePreview } from './views/PiecePreview'
import { PlaceholderView } from './views/PlaceholderView'
import { StudioView } from './views/StudioView'

interface FilmProps {
  film: FilmState
  onFilmStart: () => void
  onFilmEnd: () => void
}

/** Si nadie toca PRESS START, la película arranca sola y en silencio. */
const AUTO_START_MS = 6000
/** Si la escena no llega a tiempo, se entra directo a la portada. */
const GIVE_UP_MS = 7000

function renderView(view: View, item: string | null, film: FilmProps, sound: boolean, go: (view: View, code?: string) => void, onShutter: () => void) {
  const piece = DROPS.find((drop) => drop.code === item)
  switch (view) {
    case 'studio':
      return <StudioView {...film} sound={sound} onDrops={(code) => go('drops', code)} onShutter={onShutter} />
    case 'barber':
      return <PlaceholderView title="Barber" text="Muy pronto: agenda tu corte con Manuel o Wil." />
    case 'drops':
      if (piece) return <PiecePreview drop={piece} />
      return <PlaceholderView title="Drops" text="El rack del drop GO-2026-VOL.01 se está montando." />
    case 'saved':
      return <PlaceholderView title="Saved" text="Aún no guardas piezas. Aquí aparecerán las que marques en Drops." />
  }
}

export default function App() {
  const { view, item, go } = useView()
  const [loading, setLoading] = useState(true)
  const [sound, setSound] = useState(() => readStore('sound', false))
  const [savedCount] = useState(() => readStore<string[]>('saved', []).length)

  const [film, setFilm] = useState<FilmState>(() =>
    view === 'studio' && hasWebGL() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'gate' : 'done',
  )
  const filming = film !== 'done'
  const stopFilmSound = useRef<() => void>(() => undefined)
  const giveUp = useRef(0)

  const endFilm = useCallback(() => setFilm('done'), [])

  const playFilm = (withSound: boolean) => {
    setSound(withSound)
    writeStore('sound', withSound)
    // Se desbloquea aquí, dentro del toque; la banda sonora empieza con el primer cuadro
    if (withSound) audioContext()
    setFilm('playing')
  }

  const onFilmStart = () => {
    clearTimeout(giveUp.current)
    stopFilmSound.current()
    if (sound && audioContext()?.state === 'running') stopFilmSound.current = playFilmSound()
  }

  const skipFilm = () => {
    stopFilmSound.current()
    endFilm()
  }

  useEffect(() => {
    if (loading || film !== 'gate') return
    warmFilmSound()
    const timer = setTimeout(() => setFilm('playing'), AUTO_START_MS)
    return () => clearTimeout(timer)
  }, [loading, film])

  useEffect(() => {
    if (film !== 'playing') return
    giveUp.current = window.setTimeout(endFilm, GIVE_UP_MS)
    // Si se van a otra app, no se queda sonando sola
    const onVisibility = () => {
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
    if (view !== 'studio') endFilm()
    document.documentElement.style.overflow = filming ? 'hidden' : ''
  }, [view, filming, endFilm])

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
      <div inert={loading} className="dock-clearance mx-auto flex min-h-dvh max-w-xl flex-col">
        <div inert={filming} className={`relative z-10 transition-opacity duration-500 ${filming ? 'opacity-0' : 'opacity-100'}`}>
          <TopBar sound={sound} onToggleSound={toggleSound} />
        </div>
        <motion.main
          key={view}
          className="flex flex-1 flex-col"
          initial={{ opacity: 0, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.2, 0.9, 0.2, 1] }}
        >
          {renderView(view, item, { film, onFilmStart, onFilmEnd: endFilm }, sound, select, shutter)}
        </motion.main>
        <div inert={filming} className={`transition-opacity duration-500 ${filming ? 'opacity-0' : 'opacity-100'}`}>
          <HudDock view={view} savedCount={savedCount} onSelect={(next) => select(next)} />
        </div>
      </div>
      <AnimatePresence>{!loading && film === 'gate' && <FilmGate key="gate" onStart={playFilm} />}</AnimatePresence>
      {film === 'playing' && (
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
      <AnimatePresence>{loading && <Preloader key="preloader" onDone={finishLoading} />}</AnimatePresence>
    </MotionConfig>
  )
}
