/** Enlace corto de una prenda. Al compilar se crea una página por pieza con su vista previa (scripts/share_pages.ts). */
export const sharePath = (code: string) => `/p/${code}`

/** Código que pide la dirección: `/p/CAM-017` o `/?item=CAM-017`. */
export function sharedCode({ pathname, search }: { pathname: string; search: string }) {
  const code = /^\/p\/([^/]+)/.exec(pathname)?.[1] ?? new URLSearchParams(search).get('item')
  return code ? code.toUpperCase() : null
}

/** Abre el menú de compartir del teléfono; si el navegador no lo tiene, copia el enlace. `host`: dónde copiar sin salir del visor. */
export async function shareDrop({ code, name }: { code: string; name: string }, host: HTMLElement): Promise<'shared' | 'copied' | null> {
  const url = window.location.origin + sharePath(code)
  if (navigator.share) {
    try {
      await navigator.share({ title: `${name} — GAME OVER DEPT.`, url })
      return 'shared'
    } catch (error) {
      if ((error as Error).name === 'AbortError') return null
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    // Navegadores internos sin permiso de portapapeles
    const field = document.createElement('textarea')
    field.value = url
    field.readOnly = true
    field.style.cssText = 'position:fixed;top:0;opacity:0'
    host.append(field)
    field.select()
    const done = document.execCommand('copy')
    field.remove()
    if (done) return 'copied'
    window.prompt('Copia el enlace:', url)
    return null
  }
}
