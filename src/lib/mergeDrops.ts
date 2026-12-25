export type DropStatus = 'disponible' | 'vendido' | 'apartado'
export type DropCategory = 'camisas' | 'deportivo' | 'hoodies' | 'pantalones' | 'shorts' | 'pans-shorts'

export interface DropImage {
  src: string
  width: number
  height: number
  /** La foto original corta la prenda por abajo. */
  cropped: boolean
}

export interface Drop {
  id: string
  code: string
  category: DropCategory
  name: string
  size: string
  price: number
  stock: number
  status: DropStatus
  frontImage: DropImage | null
  backImage: DropImage | null
}

export type DropChanges = Partial<Omit<Drop, 'id' | 'code' | 'category'>> & { hidden?: boolean }
export type Overrides = Record<string, DropChanges>
export type MergedDrop = Drop & { hidden: boolean }

/** Catálogo del PDF + piezas creadas en el panel, con las correcciones aplicadas encima. */
export function mergeDrops(base: Drop[], extra: Drop[], overrides: Overrides): MergedDrop[] {
  return [...base, ...extra].map((drop) => {
    const merged = { ...drop, hidden: false, ...overrides[drop.code] }
    if (merged.status === 'vendido') merged.stock = 0
    else if (merged.stock < 1) merged.stock = 1
    return merged
  })
}
