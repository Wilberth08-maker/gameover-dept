/** Enlace corto de una prenda. Al compilar se crea una página por pieza con su vista previa (scripts/share_pages.ts). */
export const sharePath = (code: string) => `/p/${code}`

/** Código que pide la dirección: `/p/CAM-017` o `/?item=CAM-017`. */
export function sharedCode({ pathname, search }: { pathname: string; search: string }) {
  const code = /^\/p\/([^/]+)/.exec(pathname)?.[1] ?? new URLSearchParams(search).get('item')
  return code ? code.toUpperCase() : null
}
