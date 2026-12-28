// Konečné automaty: simulácia, štruktúrna syntéza, asynchrónne súbehy, fundamentálny automat.
import { range, bitOf, popcount, toBin, mdnf, colOrder, nandCount, matches, covers, type Bit, type Tri, type Cube } from './bool'

export type Fsm = {
  name: string
  type: 'mealy' | 'moore'
  states: string[]
  inputs: string[] // názvy vstupných premenných
  outputs: string[]
  next: number[][] // [stav][vstup DE], -1 = nedefinované
  out: number[][] // mealy: [stav][vstup DE]; moore: [stav][0]; -1 = nedefinované
  start: number
}
export const outOf = (m: Fsm, s: number, x: number) => (m.type === 'moore' ? m.out[s][0] : m.out[s][x])
export type TraceStep = { x: number; s: number; n: number; y: number }
export function run(m: Fsm, word: number[], start = m.start): TraceStep[] {
  let s = start
  return word.map(x => {
    const n = m.next[s][x], st = { x, s, n, y: outOf(m, s, x) }
    if (n >= 0) s = n
    return st
  })
}
/** Stĺpce tabuľky v mapovom poradí (00,10,11,01). */
export const inputCols = (m: Fsm) => colOrder(m.inputs.length)

/* ---------- preklápacie obvody ---------- */
export type FF = 'D' | 'JK' | 'T' | 'SR'
export const FF_INPUTS: Record<FF, string[]> = { D: ['D'], JK: ['J', 'K'], T: ['T'], SR: ['S', 'R'] }
/** Inverzná prechodová funkcia p⁻¹: prechod r→u ⇒ hodnoty vstupov (2 = x). */
export const INV: Record<FF, Record<string, Tri[]>> = {
  D: { '00': [0], '01': [1], '10': [0], '11': [1] },
  JK: { '00': [0, 2], '01': [1, 2], '10': [2, 1], '11': [2, 0] },
  T: { '00': [0], '01': [1], '10': [1], '11': [0] },
  SR: { '00': [0, 2], '01': [1, 0], '10': [0, 1], '11': [2, 0] },
}
/** Nasledujúci stav; null = zakázaná kombinácia (SR: S = R = 1). */
export function ffNext(ff: FF, q: Bit, inp: Bit[]): Bit | null {
  const [a, b] = inp
  switch (ff) {
    case 'D': return a
    case 'T': return (q ^ a) as Bit
    case 'JK': return ((a & (1 - q)) | ((1 - b) & q)) as Bit
    case 'SR': return a && b ? null : a ? 1 : b ? 0 : q
  }
}

/* ---------- štruktúrna syntéza ---------- */
export const bitsFor = (n: number) => Math.max(1, Math.ceil(Math.log2(n)))
export type Fn = { name: string; f: Tri[]; cover: Cube[] }
export type Synth = { k: number; vars: string[]; Z: Fn[]; ff: Fn[]; Y: Fn[]; nand: number }
/** Premenné sú v poradí z1..zk, x1..xm. Mapa má teda stavové premenné v riadkoch. */
export function synth(m: Fsm, codes: number[], k: number, ff: FF): Synth {
  const mi = m.inputs.length, n = k + mi
  const vars = [...range(k).map(i => `z${i + 1}`), ...m.inputs]
  const size = 1 << n
  const stateOf = new Map(codes.map((c, s) => [c, s]))
  const at = (d: number) => ({ s: stateOf.get(d >> mi), x: d & ((1 << mi) - 1), code: d >> mi })
  const mk = (name: string, g: (d: number) => Tri): Fn => {
    const f = range(size).map(g)
    return { name, f, cover: mdnf(f)[0] }
  }
  const Z = range(k).map(i => mk(`Z${i + 1}`, d => {
    const { s, x } = at(d)
    if (s === undefined || m.next[s][x] < 0) return 2
    return bitOf(codes[m.next[s][x]], i, k)
  }))
  const ffs = range(k).flatMap(i => FF_INPUTS[ff].map((nm, j) => mk(`${nm}${i + 1}`, d => {
    const to = Z[i].f[d]
    if (to === 2) return 2
    return INV[ff][`${bitOf(at(d).code, i, k)}${to}`][j]
  })))
  const Y = m.outputs.map((nm, i) => mk(nm, d => {
    const { s, x } = at(d)
    if (s === undefined) return 2
    const y = outOf(m, s, x)
    return y < 0 ? 2 : bitOf(y, i, m.outputs.length)
  }))
  return { k, vars, Z, ff: ffs, Y, nand: nandCount([...ffs, ...Y].map(q => q.cover)) }
}
const ev = (c: Cube[], d: number): Bit => (c.some(q => covers(q, d)) ? 1 : 0)
/** Simulácia navrhnutého obvodu (na overenie, že sa správa ako automat). */
export function stepCircuit(sy: Synth, ff: FF, code: number, x: number, mi: number) {
  const d = (code << mi) | x, w = FF_INPUTS[ff].length
  let next = 0
  for (let i = 0; i < sy.k; i++) {
    const inp = range(w).map(j => ev(sy.ff[i * w + j].cover, d))
    const q = ffNext(ff, bitOf(code, i, sy.k), inp)
    if (q === null) return { next: -1, y: 0 }
    next = (next << 1) | q
  }
  const y = sy.Y.reduce((a, q) => (a << 1) | ev(q.cover, d), 0)
  return { next, y }
}
export function verify(m: Fsm, codes: number[], sy: Synth, ff: FF): boolean {
  const mi = m.inputs.length
  return codes.every((c, s) => range(1 << mi).every(x => {
    const n = m.next[s][x], y = outOf(m, s, x), r = stepCircuit(sy, ff, c, x, mi)
    return (n < 0 || r.next === codes[n]) && (y < 0 || r.y === y)
  }))
}
export const fnOk = (fn: Fn, tab: Bit[]) => matches(tab, fn.f)

export type Req = { a: number; b: number; rule: 1 | 2; why: string }
/** Požiadavky na susednosť kódov: pravidlo 1 (rovnaký nasledovník), pravidlo 2 (nasledovníci stavu). */
export function adjacency(m: Fsm): Req[] {
  const reqs = new Map<string, Req>(), nx = 1 << m.inputs.length
  const add = (a: number, b: number, rule: 1 | 2, why: string) => {
    if (a === b || a < 0 || b < 0) return
    const [p, q] = a < b ? [a, b] : [b, a], k = `${p},${q}`
    if (!reqs.has(k)) reqs.set(k, { a: p, b: q, rule, why })
  }
  const nm = (x: number) => toBin(x, m.inputs.length)
  for (const x of range(nx)) for (const a of range(m.states.length)) for (let b = a + 1; b < m.states.length; b++)
    if (m.next[a][x] >= 0 && m.next[a][x] === m.next[b][x]) add(a, b, 1, `pri ${m.inputs.join('')} = ${nm(x)} vedú oba do ${m.states[m.next[a][x]]}`)
  for (const s of range(m.states.length)) for (const x of range(nx)) for (let y = x + 1; y < nx; y++)
    if (popcount(x ^ y) === 1) add(m.next[s][x], m.next[s][y], 2, `sú susednými nasledovníkmi stavu ${m.states[s]}`)
  return [...reqs.values()].sort((p, q) => p.rule - q.rule || p.a - q.a || p.b - q.b)
}
export const adjacent = (codes: number[], r: Req) => popcount(codes[r.a] ^ codes[r.b]) === 1
/** Najlepší kód hrubou silou. */
export function bestCode(m: Fsm, k = bitsFor(m.states.length)): number[] {
  const reqs = adjacency(m), n = m.states.length
  let best: number[] = [], bs = -1
  const rec = (c: number[], used: number) => {
    if (c.length === n) {
      const s = reqs.filter(r => adjacent(c, r)).length
      if (s > bs) { bs = s; best = c.slice() }
      return
    }
    for (let v = 0; v < 1 << k; v++) if (!((used >> v) & 1)) rec([...c, v], used | (1 << v))
  }
  rec([0], 1)
  return best
}

/* ---------- asynchrónne obvody ---------- */
export const isStable = (next: number[][], s: number, x: number) => next[s][x] === s
export type Fund = { ok: boolean; r: number; why: string; cycle?: number[]; never: number[] }
/** Kritérium z P6 s. 12–16: každý prechod začína aj končí v stabilnom stave, bez cyklov. */
export function fundamental(next: number[][], mi: number): Fund {
  const nx = 1 << mi, S = range(next.length)
  const never = S.filter(s => !range(nx).some(x => isStable(next, s, x)))
  let k = 0
  for (const s of S) for (const x0 of range(nx)) {
    if (!isStable(next, s, x0)) continue
    for (const x of range(nx)) {
      if (popcount(x ^ x0) !== 1) continue
      const seen = [s]
      let c = s
      while (next[c][x] >= 0 && next[c][x] !== c) {
        c = next[c][x]
        if (seen.includes(c)) return { ok: false, r: 0, never, cycle: [...seen, c], why: `Pri vstupe ${toBin(x, mi)} vznikne cyklus ${[...seen, c].map(q => q + 1).join(' → ')} a obvod sa nikdy neustáli.` }
        seen.push(c)
      }
      k = Math.max(k, seen.length - 2)
    }
  }
  if (never.length) return { ok: false, r: k + 1, never, why: `Stav ${never.map(s => s + 1).join(', ')} nie je stabilný pri žiadnom vstupe, takže prechod z neho by sa nezačínal v stabilnom stave.` }
  return { ok: true, r: k + 1, never, why: k ? `Najdlhší reťazec má ${k} nestabilný stav, preto r = ${k} + 1.` : 'Všetky prechody sú priame, preto r = 1.' }
}
export type Race = { from: number; to: number; x: number; codes: [number, number]; race: boolean; critical: boolean; bad: string[]; edges: [number, number][] }
/** Preskúma všetky poradia zmien stavových premenných. */
export function races(next: number[][], mi: number, codes: number[]): Race[] {
  const byCode = new Map(codes.map((c, s) => [c, s])), out: Race[] = []
  for (const s of range(next.length)) for (const x of range(1 << mi)) {
    const t = next[s][x]
    if (t < 0 || t === s) continue
    const diff = codes[s] ^ codes[t]
    const race = popcount(diff) > 1
    const bad = new Set<string>(), edges: [number, number][] = [], seen = new Set<number>()
    if (race) {
      const q = [codes[s]]
      while (q.length) {
        const c = q.shift()!
        if (seen.has(c)) continue
        seen.add(c)
        const st = byCode.get(c)
        if (st === undefined || next[st][x] < 0) { bad.add(`kód ${toBin(c, 3).slice(-Math.max(bitsFor(codes.length), 2))} nepatrí žiadnemu stavu`); continue }
        const n = codes[next[st][x]]
        if (n === c) { if (st !== t) bad.add(`obvod sa môže zaseknúť v stabilnom stave ${st + 1}`); continue }
        const d = c ^ n
        for (let b = 0; b < 4; b++) if ((d >> b) & 1) { edges.push([c, c ^ (1 << b)]); q.push(c ^ (1 << b)) }
        if (popcount(d) > 1) { edges.push([c, n]); q.push(n) }
      }
    }
    out.push({ from: s, to: t, x, codes: [codes[s], codes[t]], race, critical: bad.size > 0, bad: [...bad], edges })
  }
  return out
}

/* ---------- automaty z prednášok ---------- */
const S = (n: number) => range(n).map(i => String(i + 1))
export const LIB: Record<string, Fsm> = {
  moore4: { name: 'Moore so 4 stavmi (P4 s. 13)', type: 'moore', states: S(4), inputs: ['x'], outputs: ['y'], start: 0,
    next: [[0, 1], [2, 1], [2, 3], [0, 3]], out: [[0], [1], [1], [0]] },
  mealy4: { name: 'Mealy so 4 stavmi (P4 s. 18)', type: 'mealy', states: S(4), inputs: ['x'], outputs: ['y'], start: 0,
    next: [[0, 1], [2, 1], [2, 3], [0, 3]], out: [[0, 1], [1, 1], [1, 0], [0, 0]] },
  mealy3: { name: 'Mealy s 2 vstupmi (P4 s. 14)', type: 'mealy', states: S(3), inputs: ['x1', 'x2'], outputs: ['y'], start: 0,
    // riadky slajdu sú v poradí 00,10,11,01
    next: [[0, 2, 1, 1], [0, 1, 2, 1], [1, 0, 2, 2]], out: [[0, 1, 1, 0], [1, 1, 0, 1], [0, 1, 1, 0]] },
  kod: { name: 'Kontrolór kódu 0 až 5 (P5 s. 14)', type: 'mealy', states: S(4), inputs: ['x'], outputs: ['y'], start: 0,
    next: [[1, 2], [3, 3], [3, 3], [0, 0]], out: [[0, 0], [0, 0], [0, 1], [0, 0]] },
  synt: { name: 'Príklad na syntézu (P5 s. 24)', type: 'mealy', states: S(4), inputs: ['x'], outputs: ['y'], start: 0,
    next: [[1, 0], [1, 2], [3, 0], [1, 2]], out: [[0, 0], [0, 0], [0, 0], [0, 1]] },
  d101: { name: 'Detektor 101 bez prekrývania (P6 s. 9)', type: 'moore', states: S(4), inputs: ['x'], outputs: ['y'], start: 0,
    next: [[0, 1], [2, 1], [0, 3], [0, 1]], out: [[0], [0], [0], [1]] },
  d101p: { name: 'Detektor 101 s prekrývaním (P6 s. 9)', type: 'moore', states: S(4), inputs: ['x'], outputs: ['y'], start: 0,
    next: [[0, 1], [2, 1], [0, 3], [2, 1]], out: [[0], [0], [0], [1]] },
  vend: { name: 'Predajný automat (P5 s. 18)', type: 'moore', states: S(5), inputs: ['J', 'D'], outputs: ['P', 'V'], start: 0,
    next: [[0, 2, 1, -1], [1, 3, 2, -1], [2, 4, 3, -1], [0, 0, 0, -1], [0, 0, 0, -1]], out: [[0], [0], [0], [2], [3]] },
}
/** Asynchrónny automat z P6 s. 19 (indexy vstupu DE = x1x2). */
export const ASO = { next: [[0, 0, 3, 0], [0, 3, 1, 1], [2, 2, 1, 0], [2, 3, 3, 0]], codes: [0b00, 0b01, 0b11, 0b10] }
export const FUND = [
  { name: 'P6 s. 14, prvý príklad', next: [[0, 1], [2, 1], [2, 3], [0, 3]] },
  { name: 'P6 s. 14, druhý príklad', next: [[0, 1], [1, 2], [0, 2]] },
  { name: 'P6 s. 15, automat A', next: [[0, 1], [2, 2], [3, 2], [3, 1]] },
  { name: 'P6 s. 16, automat A′', next: [[0, 1], [-1, 2], [3, 0], [3, 4], [0, 4]] },
]
