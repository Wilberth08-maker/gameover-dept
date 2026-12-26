/** Codifica cuadro por cuadro dentro del navegador, sin programas externos. MP4 si se puede; si no, WebM. */
import { AudioBufferSource, BufferTarget, canEncodeAudio, canEncodeVideo, CanvasSource, Mp4OutputFormat, Output, WebMOutputFormat } from 'mediabunny'
import { DURATION, FPS, HEIGHT, WIDTH } from './script'

const BITRATE = 16_000_000

export async function exportVideo(canvas: HTMLCanvasElement, score: AudioBuffer, draw: (t: number) => Promise<void>, onProgress: (done: number) => void, signal: AbortSignal) {
  const mp4 = await canEncodeVideo('avc', { width: WIDTH, height: HEIGHT, bitrate: BITRATE })
  const aac = await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: score.sampleRate, bitrate: 192_000 })
  const target = new BufferTarget()
  const output = new Output({ format: mp4 ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(), target })
  const video = new CanvasSource(canvas, { codec: mp4 ? 'avc' : 'vp9', bitrate: BITRATE, keyFrameInterval: 1 })
  const audio = new AudioBufferSource({ codec: mp4 && aac ? 'aac' : 'opus', bitrate: 192_000 })
  output.addVideoTrack(video, { frameRate: FPS })
  output.addAudioTrack(audio)
  await output.start()
  const total = DURATION * FPS
  try {
    await audio.add(score)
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
  return { blob: new Blob([target.buffer!], { type: mp4 ? 'video/mp4' : 'video/webm' }), name: `gameover-dept-trailer.${mp4 ? 'mp4' : 'webm'}`, aac: !mp4 || aac }
}
