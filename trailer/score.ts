/** Sonido del tráiler: manda la canción. Encima, pocos efectos, a tiempo y sin graves para no chocar con el bajo. */
import { filmKit } from '../src/lib/filmSound'
import { METAL_RATE, strikeMetal, type Metal } from '../src/lib/metal'
import { CUES, DURATION, SONG } from './script'

const RATE = 48000
/** Un octavo de golpe: los efectos en serie llevan el ritmo de la canción. */
const TICK = SONG.beat / 8
const WIRE: Metal = { seed: 5, seconds: 0.2, modes: 34, low: 1700, high: 9500, body: 4200, dark: 0.5, ring: 0.1, contact: 0.0005, grit: 1.4, hits: [[0, 1]] }
/** Su golpe fuerte llega a los 0.09 s: se adelanta eso al programarlo. */
const UNHOOK: Metal = { ...WIRE, seed: 11, seconds: 0.5, body: 3200, ring: 0.26, hits: [[0, 0.4], [0.035, 0.3], [0.09, 1], [0.12, 0.35]] }
/** El AAC agrega picos al comprimir: este margen los deja abajo de 1. */
const PEAK = 0.84

export interface Score {
  /** Canción y efectos; `null` si no hay canción en `trailer/musica`. */
  full: AudioBuffer | null
  /** Los mismos efectos, al mismo volumen, para agregar la canción en Instagram. */
  effects: AudioBuffer
}

/** La canción no está en Git: tiene derechos de autor. Se usa la que haya en la carpeta. */
const songs = import.meta.glob<string>('./musica/*.{mp3,mpeg,m4a,wav}', { query: '?url', import: 'default' })

async function loadSong() {
  const [find] = Object.values(songs)
  if (!find) return null
  const file = await fetch(await find()).then((res) => res.arrayBuffer())
  return new OfflineAudioContext(2, RATE, RATE).decodeAudioData(file)
}

async function renderEffects() {
  const ctx = new OfflineAudioContext(2, DURATION * RATE, RATE)
  const master = ctx.createGain()
  master.gain.value = 0.5
  // Dos filtros seguidos: el golpe grave de la estrella se lo deja al bajo de la canción
  let out: AudioNode = master
  for (let i = 0; i < 2; i++) {
    const thin = ctx.createBiquadFilter()
    thin.type = 'highpass'
    thin.frequency.value = 260
    out = out.connect(thin)
  }
  out.connect(ctx.destination)
  const { tink, slam } = filmKit(ctx, master, 0)

  const wires = new Map<Metal, AudioBuffer>()
  const wire = (at: number, volume: number, pitch = 1, piece = WIRE) => {
    let buffer = wires.get(piece)
    if (!buffer) {
      const samples = strikeMetal(METAL_RATE, piece)
      buffer = ctx.createBuffer(1, samples.length, METAL_RATE)
      buffer.copyToChannel(samples, 0)
      wires.set(piece, buffer)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = pitch
    const gain = ctx.createGain()
    gain.gain.value = volume
    source.connect(gain).connect(master)
    source.start(at)
  }
  const noise = ctx.createBuffer(1, RATE, RATE)
  noise.getChannelData(0).forEach((_, i, data) => (data[i] = Math.random() * 2 - 1))
  /** Tirón de la impresora del ticket. */
  const print = (at: number) => {
    const source = ctx.createBufferSource()
    source.buffer = noise
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = 0.8
    band.frequency.value = 3300
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.3, at + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.065)
    source.connect(band).connect(gain).connect(master)
    source.start(at)
    source.stop(at + 0.07)
  }

  CUES.tries.forEach((at) => tink(at, 0.8))
  tink(CUES.on, 1.3)
  slam(CUES.slam)
  CUES.swipes.forEach((at) => {
    for (let i = 0; i < 6; i++) wire(at + i * TICK, 0.3 - i * 0.03, 0.92 + ((i * 7) % 5) * 0.04)
  })
  wire(CUES.unhook - 0.09, 0.6, 1, UNHOOK)
  for (let i = 0; i < 8; i++) print(CUES.ask + i * TICK)
  slam(CUES.star)
  return ctx.startRendering()
}

const peakOf = (buffer: AudioBuffer) => [0, 1].reduce((top, c) => buffer.getChannelData(c).reduce((max, v) => Math.max(max, Math.abs(v)), top), 0)
const scale = (buffer: AudioBuffer, by: number) => [0, 1].forEach((c) => buffer.getChannelData(c).forEach((v, i, data) => (data[i] = v * by)))

export async function renderScore(): Promise<Score> {
  const [song, effects] = await Promise.all([loadSong(), renderEffects()])
  if (!song) return { full: null, effects }
  const ctx = new OfflineAudioContext(2, DURATION * RATE, RATE)
  const music = ctx.createBufferSource()
  music.buffer = song
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, 0)
  gain.gain.linearRampToValueAtTime(1, 0.008)
  // El último golpe es la palma de 21.75, en una pausa de la voz: suena completa y corta en seco
  gain.gain.setValueAtTime(1, DURATION - 0.09)
  gain.gain.linearRampToValueAtTime(0, DURATION - 0.02)
  music.connect(gain).connect(ctx.destination)
  music.start(0, SONG.start)
  const extra = ctx.createBufferSource()
  extra.buffer = effects
  extra.connect(ctx.destination)
  extra.start()
  const full = await ctx.startRendering()
  // Un solo volumen para los dos: los efectos quedan igual con y sin canción
  const level = PEAK / peakOf(full)
  scale(full, level)
  scale(effects, level)
  return { full, effects }
}
