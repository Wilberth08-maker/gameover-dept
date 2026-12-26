/** Codifica cuadro por cuadro dentro del navegador, sin programas externos. MP4 si se puede; si no, WebM. */
import { ALL_FORMATS, AudioBufferSource, BufferSource, BufferTarget, canEncodeAudio, canEncodeVideo, CanvasSource, EncodedPacketSink, EncodedVideoPacketSource, Input, Mp4OutputFormat, Output, WebMOutputFormat } from 'mediabunny'
import type { Score } from './score'
import { DURATION, FPS, HEIGHT, WIDTH } from './script'

const BITRATE = 20_000_000
/** Windows no ofrece AAC a más de 192 kbps: con 256 el audio salía en Opus, que un iPhone puede rechazar. */
const AUDIO_BITRATE = 192_000

/** Un video con canción y otro solo con efectos. La imagen se codifica una vez y se copia: son idénticos. */
export async function exportVideo(canvas: HTMLCanvasElement, { full, effects }: Score, draw: (t: number) => Promise<void>, onProgress: (done: number) => void, signal: AbortSignal) {
  const mp4 = await canEncodeVideo('avc', { width: WIDTH, height: HEIGHT, bitrate: BITRATE })
  const aac = await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: effects.sampleRate, bitrate: AUDIO_BITRATE })
  const codec = mp4 ? 'avc' : 'vp9'
  const container = () => (mp4 ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat())
  const sound = () => new AudioBufferSource({ codec: mp4 && aac ? 'aac' : 'opus', bitrate: AUDIO_BITRATE })
  const type = mp4 ? 'video/mp4' : 'video/webm'
  const file = (buffer: ArrayBuffer, what: string) => ({ blob: new Blob([buffer], { type }), name: `gameover-dept-trailer-${what}.${mp4 ? 'mp4' : 'webm'}` })

  const target = new BufferTarget()
  const output = new Output({ format: container(), target })
  const video = new CanvasSource(canvas, { codec, bitrate: BITRATE, keyFrameInterval: 1 })
  const audio = sound()
  output.addVideoTrack(video, { frameRate: FPS })
  output.addAudioTrack(audio)
  await output.start()
  const total = DURATION * FPS
  try {
    await audio.add(full ?? effects)
    audio.close()
    for (let i = 0; i < total; i++) {
      if (signal.aborted) throw new DOMException('Cancelado', 'AbortError')
      await draw(i / FPS)
      // Espera al codificador: así no se acumulan cuadros en memoria
      await video.add(i / FPS, 1 / FPS)
      if (i % 10 === 0) {
        onProgress(i / total)
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
    }
    await output.finalize()
  } catch (error) {
    await output.cancel().catch(() => undefined)
    throw error
  }
  if (!full) return { files: [file(target.buffer!, 'solo-efectos')], aac: !mp4 || aac }

  const track = (await new Input({ source: new BufferSource(target.buffer!), formats: ALL_FORMATS }).getPrimaryVideoTrack())!
  const decoderConfig = (await track.getDecoderConfig())!
  const twin = new BufferTarget()
  const copy = new Output({ format: container(), target: twin })
  const packets = new EncodedVideoPacketSource(codec)
  const quiet = sound()
  copy.addVideoTrack(packets, { frameRate: FPS })
  copy.addAudioTrack(quiet)
  await copy.start()
  await quiet.add(effects)
  quiet.close()
  for await (const packet of new EncodedPacketSink(track).packets()) await packets.add(packet, { decoderConfig })
  packets.close()
  await copy.finalize()
  return { files: [file(target.buffer!, 'con-cancion'), file(twin.buffer!, 'solo-efectos')], aac: !mp4 || aac }
}
