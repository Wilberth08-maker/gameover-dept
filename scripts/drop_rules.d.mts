import type { DropCategory } from '../src/lib/mergeDrops'
type Rules = Record<string, (value: never) => boolean>
export const CATEGORIES: Record<DropCategory, string>
export const EDITABLE: Rules
export const RULES: Rules
export function findErrors(changes: object, rules?: Rules): string[]
