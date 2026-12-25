import type { Drop, DropCategory, DropChanges, Overrides } from '../src/lib/mergeDrops'

export interface PanelState {
  base: Drop[]
  extra: Drop[]
  overrides: Overrides
}

export interface NewDrop {
  category: DropCategory
  name: string
  size: string
  price: number
  stock: number
}

export type Side = 'frente' | 'espalda'

/** Orden en que «Otro recorte» prueba los métodos. */
export const METHODS = ['normal', 'margen', 'luz', 'oscuro']

async function call<T>(path: string, body?: BodyInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/panel${path}`, { method: body ? 'POST' : 'GET', headers: { 'x-go-panel': '1' }, body })
  } catch {
    throw new Error('El servidor está apagado. Enciéndelo con: npm run dev')
  }
  const data = await response.json()
  if (!response.ok) throw new Error(data.error)
  return data as T
}

export const api = {
  state: () => call<PanelState>('/state'),
  save: (code: string, changes: DropChanges) => call('/save', JSON.stringify({ code, changes })),
  create: (drop: NewDrop) => call<{ code: string }>('/create', JSON.stringify(drop)),
  recut: (code: string, side: Side, method: string) => call('/recut', JSON.stringify({ code, side, method })),
  photo: (code: string, side: Side, file: File) => call(`/photo?${new URLSearchParams({ code, side })}`, file),
}
