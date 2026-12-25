/** localStorage puede estar bloqueado en el navegador interno de Instagram: nunca debe romper la app. */
export function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`go:${key}`)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function writeStore(key: string, value: unknown): void {
  try {
    localStorage.setItem(`go:${key}`, JSON.stringify(value))
  } catch {
    // Sin almacenamiento: el estado vive solo durante la visita.
  }
}
