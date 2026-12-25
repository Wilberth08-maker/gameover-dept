let supported: boolean | null = null

/** three.js necesita WebGL 2. Se comprueba una vez y se libera el contexto de prueba. */
export function hasWebGL(): boolean {
  if (supported !== null) return supported
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    supported = gl !== null
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    supported = false
  }
  return supported
}
