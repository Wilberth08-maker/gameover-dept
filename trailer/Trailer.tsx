import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RootState } from '@react-three/fiber'
import { exportVideo } from './exporter'
import { compose, drawScreen, loadWear, SCREEN } from './overlay'
import { renderScore, type Score } from './score'
import { DURATION, HEIGHT, shotAt, takeSpeed, takeTime, WIDTH } from './script'
import { Studio } from './Studio'
import { Takes } from './takes'

type Mode = 'loading' | 'idle' | 'playing' | 'recording'
/** Fotos por adelantado en la vista previa. */
const AHEAD = 24
const PREVIEW_WIDTH = 390

/** Estudio de grabación. Solo existe con `npm run dev`: no se publica. */
export function Trailer() {
  const film = useRef<HTMLCanvasElement>(null)
  const clock = useRef(0)
  const scene = useRef<RootState | null>(null)
  const last = useRef({ shot: '', t: -1 })
  const takes = useMemo(() => new Takes(), [])
  const screen = useMemo(() => Object.assign(document.createElement('canvas'), { width: SCREEN.width, height: SCREEN.height }), [])
  const score = useRef<Score | null>(null)
  const made = useRef<{ blob: Blob; name: string }[]>([])
  const stop = useRef<() => void>(() => undefined)
  const [mode, setMode] = useState<Mode>('loading')
  const [t, setT] = useState(2.9)
  const [progress, setProgress] = useState(0)
  const [note, setNote] = useState('')
  const [clean, setClean] = useState(false)

  const paint = useCallback(
    (at: number, images: [ImageBitmap | null, number][]) => {
      const shot = shotAt(at)
      const index = takes.index(shot.take, takeTime(shot, at))
      const key = `${shot.take}${shot.from}`
      drawScreen(screen.getContext('2d')!, images, takes.touch(shot.take, index), key !== last.current.shot || Math.abs(at - last.current.t) > 0.2)
      last.current = { shot: key, t: at }
      clock.current = at
      const state = scene.current!
      state.advance(at)
      const canvas = film.current!
      compose(canvas.getContext('2d', { alpha: false })!, state.gl.domElement, at, canvas.width / WIDTH)
    },
    [screen, takes],
  )

  /** Cuadro exacto: espera su foto. */
  const draw = useCallback(
    async (at: number, width?: number) => {
      const shot = shotAt(at)
      const index = takes.index(shot.take, takeTime(shot, at))
      if (width) return paint(at, [[await takes.image(shot.take, index, width), 1]])
      const parts = takes.blend(shot.take, takeTime(shot, at), takeSpeed(shot, at))
      const images = await Promise.all(parts.map(([i]) => takes.image(shot.take, i)))
      if (images.some((image) => !image)) throw new Error(`Falta una foto de la toma "${shot.take}" en el segundo ${at.toFixed(2)}`)
      void takes.image(shot.take, parts[parts.length - 1][0] + 1)
      paint(at, images.map((image, i) => [image, parts[i][1]]))
    },
    [paint, takes],
  )

  /** Al grabar, la escena se dibuja al 150% y se reduce: orillas y textos más limpios. */
  const resize = useCallback((full: boolean) => {
    const canvas = film.current!
    canvas.width = full ? WIDTH : WIDTH / 2
    canvas.height = full ? HEIGHT : HEIGHT / 2
    scene.current!.setDpr(full ? 3 : 1)
  }, [])

  const onScene = useCallback((state: RootState) => {
    scene.current = state
    const start = async () => {
      try {
        await Promise.all([takes.load(), loadWear()])
        score.current = await renderScore()
        // Los primeros cuadros hornean el concreto y los reflejos
        for (let i = 0; i < 4; i++) {
          state.advance(i / 60)
          await new Promise((resolve) => requestAnimationFrame(resolve))
        }
        resize(false)
        await draw(2.9)
        setMode('idle')
      } catch (error) {
        setNote(`${(error as Error).message}. Graba las tomas con: node trailer/capture/capture.mjs`)
      }
    }
    void start()
  }, [draw, resize, takes])

  const play = useCallback(() => {
    const audio = new AudioContext()
    const source = audio.createBufferSource()
    source.buffer = score.current!.full ?? score.current!.effects
    source.connect(audio.destination)
    source.start()
    const zero = audio.currentTime
    let frame = 0
    let shown: ImageBitmap | null = null
    const end = () => {
      cancelAnimationFrame(frame)
      void audio.close()
      setMode('idle')
    }
    stop.current = end
    const run = () => {
      const at = audio.currentTime - zero
      if (at >= DURATION) return end()
      for (let i = 0; i < AHEAD; i += 2) {
        const soon = Math.min(at + i / 60, DURATION - 0.02)
        const next = shotAt(soon)
        void takes.image(next.take, takes.index(next.take, takeTime(next, soon)) & ~1, PREVIEW_WIDTH)
      }
      const shot = shotAt(at)
      shown = takes.ready(shot.take, takes.index(shot.take, takeTime(shot, at)) & ~1, PREVIEW_WIDTH)
      paint(at, [[shown, 1]])
      setT(at)
      frame = requestAnimationFrame(run)
    }
    setMode('playing')
    run()
  }, [paint, takes])

  const record = useCallback(async () => {
    const control = new AbortController()
    stop.current = () => control.abort()
    setNote('')
    setProgress(0)
    setMode('recording')
    takes.clear()
    resize(true)
    try {
      const { files, aac } = await exportVideo(film.current!, score.current!, draw, setProgress, control.signal)
      made.current = files
      for (const { blob, name } of files) {
        const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name })
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 60000)
        // Chrome ignora la segunda descarga si llega pegada a la primera
        await new Promise((resolve) => setTimeout(resolve, 1500))
      }
      setNote(`Listo: ${files.map(({ blob, name }) => `${name}, ${(blob.size / 1e6).toFixed(1)} MB`).join(' · ')}. Está en tus descargas.${score.current!.full ? '' : ' Va sin canción: no hay ninguna en trailer/musica.'}${aac ? '' : ' El audio quedó en Opus: si Instagram no lo reproduce, ábrelo en Chrome o Edge actualizado y grábalo otra vez.'}`)
    } catch (error) {
      setNote((error as Error).name === 'AbortError' ? 'Grabación cancelada.' : `No se pudo grabar: ${(error as Error).message}`)
    }
    takes.clear()
    resize(false)
    await draw(2.9)
    setT(2.9)
    setMode('idle')
  }, [draw, resize, takes])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'h') setClean((now) => !now)
      if (event.key !== ' ' || (event.target as HTMLElement).closest('button')) return
      event.preventDefault()
      if (mode === 'idle') play()
      else if (mode === 'playing') stop.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, play])

  // Al salir se suelta la tarjeta gráfica y las fotos
  useEffect(() => {
    const leave = () => {
      stop.current()
      takes.clear()
      scene.current?.gl.dispose()
      scene.current?.gl.forceContextLoss()
    }
    window.addEventListener('pagehide', leave)
    return () => window.removeEventListener('pagehide', leave)
  }, [takes])

  // Para revisar un cuadro suelto desde la consola o el script de revisión
  useEffect(() => {
    Object.assign(window, { trailer: { mode, score: () => score.current, files: () => made.current, still: async (at: number) => (resize(true), await draw(at), film.current!.toDataURL('image/jpeg', 0.85)) } })
  }, [mode, draw, resize])

  return (
    <main className={`trailer ${clean ? 'clean' : ''}`}>
      <canvas ref={film} width={WIDTH / 2} height={HEIGHT / 2} className="trailer-film" aria-label="Tráiler" />
      <section className="trailer-hud">
        <h1>TRÁILER</h1>
        <p>1080 × 1920 · 60 FPS · {DURATION} s. La vista previa va a media resolución; el video sale completo.</p>
        <button type="button" disabled={mode === 'loading' || mode === 'recording'} onClick={() => (mode === 'playing' ? stop.current() : play())}>
          {mode === 'playing' ? 'DETENER' : 'PLAY PREVIEW'}
        </button>
        <button type="button" className="go" disabled={mode === 'loading' || mode === 'playing'} onClick={() => (mode === 'recording' ? stop.current() : void record())}>
          {mode === 'recording' ? `CANCELAR · ${Math.round(progress * 100)}%` : 'GRABAR Y DESCARGAR VIDEO'}
        </button>
        <input
          type="range"
          min={0}
          max={DURATION - 0.02}
          step={1 / 60}
          value={t}
          disabled={mode !== 'idle'}
          aria-label="Segundo del tráiler"
          onChange={(event) => {
            const at = Number(event.target.value)
            setT(at)
            void draw(at)
          }}
        />
        <p>
          {t.toFixed(2)} s · Espacio: ver o detener · H: esconder estos controles
          {mode === 'recording' && <><br />Deja esta pestaña a la vista hasta que termine.</>}
        </p>
        {mode === 'loading' && !note && <p role="status">Preparando el estudio…</p>}
        {note && <p role="alert">{note}</p>}
      </section>
      <Studio clock={clock} screen={screen} dpr={1} onReady={onScene} />
    </main>
  )
}
