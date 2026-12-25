declare module 'opentype.js' {
  interface Font {
    getAdvanceWidth(text: string, size: number): number
    getPath(text: string, x: number, y: number, size: number): { toPathData(decimals: number): string }
  }
  const opentype: { parse(buffer: ArrayBuffer): Font }
  export default opentype
}
