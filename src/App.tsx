import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Preloader } from './components/brand/Preloader'
import { ShutterFlash } from './components/fx/ShutterFlash'
import { HudDock } from './components/hud/HudDock'
import { TopBar } from './components/hud/TopBar'
import { useView, type View } from './hooks/useView'
import { playShutter } from './lib/shutter'
import { readStore, writeStore } from './lib/storage'
import { DROPS } from './data/drops'
import { PiecePreview } from './views/PiecePreview'
import { PlaceholderView } from './views/PlaceholderView'
import { StudioView } from './views/StudioView'

function renderView(view: View, item: string | null, started: boolean, sound: boolean, go: (view: View, code?: string) => void, onShutter: () => void) {
  const piece = DROPS.find((drop) => drop.code === item)
  switch (view) {
    case 'studio':
      return <StudioView started={started} sound={sound} onDrops={(code) => go('drops', code)} onShutter={onShutter} />
    case 'barber':
      return <PlaceholderView title="Barber" text="Corte de cabello $200 MXN. Muy pronto: agenda con Manuel o Wil." />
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
        <TopBar sound={sound} onToggleSound={toggleSound} />
        <motion.main
          key={view}
          className="flex flex-1 flex-col"
          initial={{ opacity: 0, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.2, 0.9, 0.2, 1] }}
        >
          {renderView(view, item, !loading, sound, select, shutter)}
        </motion.main>
        <HudDock view={view} savedCount={savedCount} onSelect={(next) => select(next)} />
      </div>
      <ShutterFlash trigger={view} />
      <div className="grain" aria-hidden />
      <AnimatePresence>{loading && <Preloader key="preloader" onDone={finishLoading} />}</AnimatePresence>
    </MotionConfig>
  )
}
