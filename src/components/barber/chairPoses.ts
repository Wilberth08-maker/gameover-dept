/** Reclinado de cada combinación de servicios, de 0 (sentada) a 1 (acostada). */
export const LEAN = { corte: 0, 'corte-ceja': 0.22, ceja: 0.35, 'corte-barba': 0.57, 'corte-barba-ceja': 0.74, 'barba-ceja': 0.87, barba: 1 }
export type Pose = keyof typeof LEAN

export const poseOf = (ids: string[]) => ids.join('-') as Pose
