// Číselné sústavy, doplnkový kód, sčítačka a príznaky.
import { range, toBin, type Bit } from './bool'

export type Flags = { Z: Bit; N: Bit; C: Bit; V: Bit }
export const mask = (w: number) => 2 ** w - 1
export const signed = (x: number, w: number) => (x >= 2 ** (w - 1) ? x - 2 ** w : x)
export const encode = (x: number, w: number) => ((x % 2 ** w) + 2 ** w) % 2 ** w
export const minS = (w: number) => -(2 ** (w - 1))
export const maxS = (w: number) => 2 ** (w - 1) - 1

/** w-bitová sčítačka/odčítačka z úplných sčítačiek: M = 1 invertuje B a pridá Cin = 1. C je priamo Cout. */
export function addSub(a: number, b: number, sub: boolean, w: number) {
  const M: Bit = sub ? 1 : 0
  const bits: { a: Bit; b: Bit; bx: Bit; cin: Bit; s: Bit; cout: Bit }[] = []
  let c: Bit = M
  for (const i of range(w)) {
    const ai = ((a >> i) & 1) as Bit, bi = ((b >> i) & 1) as Bit, bx = (bi ^ M) as Bit
    const s = (ai ^ bx ^ c) as Bit
    const cout = ((ai & bx) | (c & (ai ^ bx))) as Bit
    bits.push({ a: ai, b: bi, bx, cin: c, s, cout })
    c = cout
  }
  const r = bits.reduce((acc, q, i) => acc + q.s * 2 ** i, 0)
  const top = bits[w - 1]
  const flags: Flags = { Z: r === 0 ? 1 : 0, N: top.s, C: top.cout, V: (top.cin ^ top.cout) as Bit }
  return { r, bits, flags }
}
export type AluOp = 'ADD' | 'SUB' | 'AND' | 'OR'
export function alu(op: AluOp, a: number, b: number, w: number): { r: number; flags: Flags } {
  if (op === 'ADD' || op === 'SUB') { const { r, flags } = addSub(a, b, op === 'SUB', w); return { r, flags } }
  const r = op === 'AND' ? a & b : a | b
  return { r, flags: { Z: r === 0 ? 1 : 0, N: ((r >> (w - 1)) & 1) as Bit, C: 0, V: 0 } }
}

/** Postup dec → bin delením dvomi. */
export function divSteps(x: number, base: number) {
  const s: { q: number; r: number; from: number }[] = []
  do { s.push({ from: x, q: Math.floor(x / base), r: x % base }); x = Math.floor(x / base) } while (x > 0)
  return s
}
export const hex = (x: number, w = 0) => x.toString(16).toUpperCase().padStart(w, '0')
export const group4 = (s: string) => s.replace(/\B(?=(.{4})+$)/g, ' ')
export function parseNum(s: string, base: 2 | 10 | 16): number | null {
  const t = s.replace(/[\s_]/g, '').replace(/^0[xb](?=.)/i, m => (base === 10 || (base === 2 && /x/i.test(m)) || (base === 16 && /b/i.test(m)) ? m : ''))
  const re = { 2: /^[01]+$/, 10: /^\d+$/, 16: /^[0-9a-f]+$/i }[base]
  return re.test(t) ? parseInt(t, base) : null
}
export { toBin }
