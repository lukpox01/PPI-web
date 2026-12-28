// Boolovské funkcie: mapy, minimalizácia, parser výrazov.
// Premenná s indexom 0 má najvyššiu váhu (DE = x1·2^(n-1) + ... + xn·2^0) ako na prednáške.

export type Bit = 0 | 1
export type Tri = 0 | 1 | 2 // 2 = nedefinovaná hodnota (x)
export type Cube = { mask: number; val: number } // mask: bity, ktoré sú v súčine

export const bitOf = (de: number, i: number, n: number): Bit => ((de >> (n - 1 - i)) & 1) as Bit
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export const popcount = (x: number) => { let c = 0; while (x) { c += x & 1; x >>>= 1 } return c }
export const toBin = (x: number, w: number) => (x >>> 0).toString(2).padStart(w, '0').slice(-w)

/* ---------- usporiadanie mapy (Grayov kód ako na slajdoch) ---------- */
/** Poradie stĺpcov: najprv x_i, potom zrkadlovo x_{i+1}… → 00,10,11,01 */
export function colOrder(k: number): number[] {
  let o = [0]
  for (let i = 0; i < k; i++) o = [...o.map(v => v << 1), ...o.slice().reverse().map(v => (v << 1) | 1)]
  return o
}
/** Poradie riadkov: mení sa najprv posledná premenná → 00,01,11,10 */
export function rowOrder(k: number): number[] {
  let o = [0]
  for (let i = 0; i < k; i++) o = [...o, ...o.slice().reverse().map(v => v | (1 << i))]
  return o
}
export const defaultRows = (n: number) => (n <= 1 ? n : n <= 3 ? 1 : 2)
export function mapLayout(n: number, nRow = defaultRows(n)) {
  const nCol = n - nRow
  const rows = rowOrder(nRow), cols = colOrder(nCol)
  return { nRow, nCol, rows, cols, de: (r: number, c: number) => (rows[r] << nCol) | cols[c] }
}

/* ---------- minimalizácia (Quine–McCluskey + presný výber) ---------- */
export const covers = (c: Cube, de: number) => (de & c.mask) === c.val
export const cubeCells = (c: Cube, n: number) => range(1 << n).filter(d => covers(c, d))
export const literals = (c: Cube) => popcount(c.mask)

export function primes(on: number[], dc: number[], n: number): Cube[] {
  const full = (1 << n) - 1
  let level = new Map<string, Cube>()
  for (const d of [...on, ...dc]) level.set(`${full}|${d}`, { mask: full, val: d })
  const out: Cube[] = []
  while (level.size) {
    const next = new Map<string, Cube>(), used = new Set<string>()
    const arr = [...level.entries()]
    for (let i = 0; i < arr.length; i++)
      for (let j = i + 1; j < arr.length; j++) {
        const [ka, a] = arr[i], [kb, b] = arr[j]
        if (a.mask !== b.mask) continue
        const diff = a.val ^ b.val
        if (popcount(diff) !== 1) continue
        const m = a.mask & ~diff, c = { mask: m, val: a.val & m }
        next.set(`${c.mask}|${c.val}`, c); used.add(ka); used.add(kb)
      }
    for (const [k, c] of arr) if (!used.has(k)) out.push(c)
    level = next
  }
  const onSet = new Set(on)
  return out.filter(c => cubeCells(c, n).some(d => onSet.has(d)))
}

const cost = (cs: Cube[]) => cs.reduce((s, c) => s + literals(c), 0) * 64 + cs.length

/** Všetky najlacnejšie pokrytia: najmenej písmen, potom najmenej členov. */
export function minCovers(on: number[], dc: number[], n: number, limit = 12): Cube[][] {
  if (!on.length) return [[]]
  const ps = primes(on, dc, n)
  const by = new Map(on.map(d => [d, ps.filter(p => covers(p, d))]))
  let best = Infinity
  let sols = new Map<string, Cube[]>()
  let budget = 200000
  const rec = (chosen: Cube[], left: number[]) => {
    if (budget-- < 0) return
    const c = cost(chosen)
    if (c > best) return
    if (!left.length) {
      const key = chosen.map(q => `${q.mask}|${q.val}`).sort().join(',')
      if (c < best) { best = c; sols = new Map() }
      if (sols.size < limit) sols.set(key, chosen.slice())
      return
    }
    let pick = left[0]
    for (const d of left) if (by.get(d)!.length < by.get(pick)!.length) pick = d
    for (const p of by.get(pick)!.slice().sort((a, b) => literals(a) - literals(b)))
      rec([...chosen, p], left.filter(d => !covers(p, d)))
  }
  rec([], on)
  return [...sols.values()].map(s => sortCubes(s, n))
}
const sortCubes = (cs: Cube[], n: number) =>
  cs.slice().sort((a, b) => literals(a) - literals(b) || b.val - a.val || b.mask - a.mask || n)

export const onSet = (f: Tri[]) => range(f.length).filter(i => f[i] === 1)
export const offSet = (f: Tri[]) => range(f.length).filter(i => f[i] === 0)
export const dcSet = (f: Tri[]) => range(f.length).filter(i => f[i] === 2)
export const nVars = (f: Tri[]) => Math.round(Math.log2(f.length))
export const mdnf = (f: Tri[]) => minCovers(onSet(f), dcSet(f), nVars(f))
export const mknf = (f: Tri[]) => minCovers(offSet(f), dcSet(f), nVars(f)) // kocky núl

/* ---------- výpis v (podmnožine) LaTeXu ---------- */
export const texVar = (v: string) => v.replace(/^([A-Za-z]+)(\d+)$/, '$1_$2')
export const lit = (v: string, pos: boolean) => (pos ? texVar(v) : `\\bar{${texVar(v)}}`)
const lits = (c: Cube, vars: string[], flip = false) =>
  vars.flatMap((v, i) => {
    const b = 1 << (vars.length - 1 - i)
    return c.mask & b ? [lit(v, !!(c.val & b) !== flip)] : []
  })
export const productTex = (c: Cube, vars: string[]) => lits(c, vars).join(' ') || '1'
export const sumTex = (c: Cube, vars: string[]) => lits(c, vars, true).join(' + ') || '0'
export const dnfTex = (cs: Cube[], vars: string[]) => (cs.length ? cs.map(c => productTex(c, vars)).join(' + ') : '0')
export const knfTex = (cs: Cube[], vars: string[]) =>
  cs.length ? cs.map(c => (literals(c) > 1 && cs.length > 1 ? `(${sumTex(c, vars)})` : sumTex(c, vars))).join(' \\cdot ') : '1'

const grp = (ls: string[], op: string) => (ls.length > 1 ? `(${ls.join(` ${op} `)})` : ls[0])
const inv = (l: string) => (l.startsWith('\\bar{') ? l.slice(5, -1) : `\\bar{${l}}`)
export const FORMS = ['AND/OR', 'NOR/OR', 'NAND/NAND', 'OR/NAND', 'OR/AND', 'NAND/AND', 'NOR/NOR', 'AND/NOR'] as const
export type Form = (typeof FORMS)[number]
const UP = '\\uparrow', DN = '\\downarrow'
/** Osem normálnych foriem g1/g2 z P2 s. 37–39 (vstup: pokrytie jednotiek alebo núl). */
export function formTex(form: Form, dnf: Cube[], knf: Cube[], vars: string[]): string {
  const [g1, g2] = form.split('/')
  const fromDnf = FORMS.indexOf(form) < 4
  const cs = fromDnf ? dnf : knf
  if (!cs.length) return fromDnf ? '0' : '1'
  if (cs.some(c => !c.mask)) return fromDnf ? '1' : '0'
  const op2 = { OR: '+', AND: '\\cdot', NAND: UP, NOR: DN }[g2]!
  const op1 = { OR: '+', AND: '\\cdot', NAND: UP, NOR: DN }[g1]!
  // literály členu tak, ako stoja v DNF (súčin) resp. KNF (súčet)
  const terms = cs.map(c => lits(c, vars, !fromDnf))
  const negIn = g1 !== (fromDnf ? 'AND' : 'OR') && !(fromDnf ? g1 === 'NAND' : g1 === 'NOR')
  const outNeg = g2 === 'NAND' || g2 === 'NOR' // výstupný člen potrebuje negované členy
  const parts = terms.map(t => {
    if (t.length === 1) return outNeg ? inv(t[0]) : t[0]
    return grp(negIn ? t.map(inv) : t, op1)
  })
  if (parts.length === 1) return outNeg ? `\\bar{${parts[0].replace(/^\((.*)\)$/, '$1')}}` : parts[0]
  return parts.join(` ${op2} `)
}

/* ---------- parser ---------- */
export type Ast =
  | { t: 'var'; i: number } | { t: 'const'; v: Bit } | { t: 'not'; a: Ast }
  | { t: 'and' | 'or' | 'xor' | 'nand' | 'nor'; as: Ast[] }

/** Prijíma: x1' alebo !x1 (negácia), + , · * . alebo nič (súčin), ^ ⊕ , ↑ | (NAND), ↓ (NOR), zátvorky. */
export function parse(src: string, vars: string[]): Ast {
  let p = 0
  const s = src.replace(/\s+/g, '').replace(/\u0305/g, "'").replace(/[’´`]/g, "'")
  const names = vars.map((v, i) => ({ v, i })).sort((a, b) => b.v.length - a.v.length)
  const err = (m: string): never => { throw new Error(m) }
  const list = (sub: () => Ast, ops: string, t: 'or' | 'xor'): Ast => {
    const as = [sub()]
    while (p < s.length && ops.includes(s[p])) { p++; as.push(sub()) }
    return as.length > 1 ? { t, as } : as[0]
  }
  // ↑ a ↓ sú n-árne: a↑b↑c = NAND(a,b,c). Miešať bez zátvoriek sa nedá.
  const arrows = (): Ast => {
    const as = [sum()]
    let op = ''
    while (p < s.length && '↑↓|'.includes(s[p])) {
      const o = s[p] === '↓' ? 'nor' : 'nand'
      if (op && op !== o) err('↑ a ↓ treba oddeliť zátvorkami')
      op = o; p++; as.push(sum())
    }
    return op ? { t: op as 'nand' | 'nor', as } : as[0]
  }
  const sum = (): Ast => list(xor, '+∨', 'or')
  const xor = (): Ast => list(prod, '^⊕', 'xor')
  const prod = (): Ast => {
    const as = [unary()]
    while (p < s.length) {
      if ('.*·&∧'.includes(s[p])) { p++; as.push(unary()) }
      else if (/[A-Za-z(!~¬01]/.test(s[p])) as.push(unary())
      else break
    }
    return as.length > 1 ? { t: 'and', as } : as[0]
  }
  const unary = (): Ast => {
    if (p < s.length && '!~¬'.includes(s[p])) { p++; return { t: 'not', a: unary() } }
    let a: Ast
    if (s[p] === '(') {
      p++; a = arrows()
      if (s[p] !== ')') err('Chýba pravá zátvorka')
      p++
    } else if (s[p] === '0' || s[p] === '1') { a = { t: 'const', v: Number(s[p]) as Bit }; p++ }
    else {
      const low = s.slice(p).toLowerCase()
      const hit = names.find(q => s.startsWith(q.v, p)) ?? names.find(q => low.startsWith(q.v.toLowerCase()))
      if (!hit) return err(p >= s.length ? 'Výraz nie je dokončený' : `Neznámy znak „${s[p]}“. Premenné: ${vars.join(', ')}`)
      p += hit.v.length; a = { t: 'var', i: hit.i }
    }
    while (s[p] === "'") { p++; a = { t: 'not', a } }
    return a
  }
  if (!s) err('Zadaj výraz')
  const r = arrows()
  if (p < s.length) err(`Neočakávaný znak „${s[p]}“`)
  return r
}
export function evalAst(a: Ast, de: number, n: number): Bit {
  switch (a.t) {
    case 'var': return bitOf(de, a.i, n)
    case 'const': return a.v
    case 'not': return (1 - evalAst(a.a, de, n)) as Bit
    case 'and': return a.as.every(q => evalAst(q, de, n)) ? 1 : 0
    case 'nand': return a.as.every(q => evalAst(q, de, n)) ? 0 : 1
    case 'or': return a.as.some(q => evalAst(q, de, n)) ? 1 : 0
    case 'nor': return a.as.some(q => evalAst(q, de, n)) ? 0 : 1
    case 'xor': return (a.as.reduce((s, q) => s + evalAst(q, de, n), 0) % 2) as Bit
  }
}
export const table = (a: Ast, n: number): Bit[] => range(1 << n).map(d => evalAst(a, d, n))
export function astTex(a: Ast, vars: string[], prec = 0): string {
  const w = (s: string, p: number) => (p < prec ? `(${s})` : s)
  switch (a.t) {
    case 'var': return texVar(vars[a.i])
    case 'const': return String(a.v)
    case 'not': return `\\bar{${astTex(a.a, vars)}}`
    case 'and': return w(a.as.map(q => astTex(q, vars, 4)).join(' '), 3)
    case 'xor': return w(a.as.map(q => astTex(q, vars, 3)).join(' \\oplus '), 2)
    case 'or': return w(a.as.map(q => astTex(q, vars, 2)).join(' + '), 1)
    case 'nand': return w(a.as.map(q => astTex(q, vars, 1)).join(` ${UP} `), 0.5)
    case 'nor': return w(a.as.map(q => astTex(q, vars, 1)).join(` ${DN} `), 0.5)
  }
}
export const letters = (a: Ast): number =>
  a.t === 'var' ? 1 : a.t === 'const' ? 0 : a.t === 'not' ? letters(a.a) : a.as.reduce((s, q) => s + letters(q), 0)

const isLit = (a: Ast): boolean => a.t === 'var' || (a.t === 'not' && a.a.t === 'var')
const isTerm = (a: Ast, op: 'and' | 'or') => isLit(a) || a.t === 'const' || (a.t === op && a.as.every(isLit))
export const isDnf = (a: Ast) => isTerm(a, 'and') || (a.t === 'or' && a.as.every(q => isTerm(q, 'and')))
/** (a+b)(c+d) sa po zátvorkách parsuje ako and[or, or] */
export const isKnf = (a: Ast) => isTerm(a, 'or') || (a.t === 'and' && a.as.every(q => isTerm(q, 'or')))
/** Použité sú iba povolené operátory (negácie premenných sú dovolené – sú k dispozícii). */
export const onlyOps = (a: Ast, ok: string[]): boolean =>
  isLit(a) || a.t === 'const' || (a.t === 'not' ? ok.includes('not') && onlyOps(a.a, ok) : a.t !== 'var' && ok.includes(a.t) && a.as.every(q => onlyOps(q, ok)))
export const matches = (tab: Bit[], f: Tri[]) => f.every((v, i) => v === 2 || v === tab[i])

/** Členy DNF ako kocky (na porovnanie spoločných súčinov v skupinovej minimalizácii). */
export function dnfCubes(a: Ast, n: number): Cube[] {
  const one = (q: Ast): Cube | null => {
    const c = { mask: 0, val: 0 }
    for (const l of q.t === 'and' ? q.as : [q]) {
      if (l.t === 'const') { if (l.v) continue; return null }
      const i = l.t === 'var' ? l.i : (l as any).a.i, b = 1 << (n - 1 - i), v = l.t === 'var' ? b : 0
      if (c.mask & b && (c.val & b) !== v) return null
      c.mask |= b; c.val |= v
    }
    return c
  }
  return (a.t === 'or' ? a.as : [a]).map(one).filter((c): c is Cube => !!c)
}

/** Skupinová minimalizácia: najmenej logických členov (spoločné súčiny + výstupné súčty). */
export function groupMin(fs: Tri[][]): { covers: Cube[][]; gates: number } {
  const n = nVars(fs[0])
  // kandidáti: prosté implikanty všetkých súčinov funkcií (f1, f2, f1·f2, …)
  const cand = new Map<string, Cube>()
  for (let m = 1; m < 1 << fs.length; m++) {
    const sel = fs.filter((_, i) => (m >> i) & 1)
    const g: Tri[] = range(1 << n).map(d => (sel.some(f => f[d] === 0) ? 0 : sel.every(f => f[d] === 2) ? 2 : 1))
    const on = onSet(g)
    if (on.length) for (const p of primes(on, dcSet(g), n)) cand.set(`${p.mask}|${p.val}`, p)
  }
  const cs = [...cand.values()]
  const fits = cs.map(c => fs.map(f => cubeCells(c, n).every(d => f[d] !== 0)))
  const need: [number, number][] = fs.flatMap((f, k) => onSet(f).map(d => [k, d] as [number, number]))
  const opts = (k: number, d: number) => range(cs.length).filter(i => fits[i][k] && covers(cs[i], d))
  let best = Infinity, bestSel: Set<number>[] = [], budget = 60000
  const gate = (i: number) => (literals(cs[i]) > 1 ? 1 : 0)
  const total = (sel: Set<number>[]) => {
    const all = new Set(sel.flatMap(s => [...s]))
    let g = 0, l = 0
    for (const i of all) { g += gate(i); l += literals(cs[i]) }
    return (g + sel.filter(s => s.size > 1).length) * 10000 + sel.reduce((s, q) => s + q.size, 0) * 100 + l
  }
  const rec = (sel: Set<number>[], left: [number, number][]) => {
    if (budget-- < 0) return
    const t = total(sel)
    if (t >= best) return
    if (!left.length) { best = t; bestSel = sel.map(s => new Set(s)); return }
    let pick = left[0], po = opts(...pick)
    for (const q of left) { const o = opts(...q); if (o.length < po.length) { pick = q; po = o } }
    const used = new Set(sel.flatMap(s => [...s]))
    po.sort((a, b) => (used.has(a) ? 0 : 1) - (used.has(b) ? 0 : 1) || literals(cs[a]) - literals(cs[b]))
    for (const i of po) {
      const ns = sel.map((s, k) => (k === pick[0] ? new Set([...s, i]) : s))
      rec(ns, left.filter(([k, d]) => !(k === pick[0] && covers(cs[i], d))))
    }
  }
  rec(fs.map(() => new Set()), need)
  return { covers: bestSel.map(s => sortCubes([...s].map(i => cs[i]), n)), gates: Math.floor(best / 10000) }
}
/** Počet členov dvojstupňovej realizácie AND/OR so zdieľanými súčinmi (konvencia P3 s. 35–38). */
export function gateCount(cs: Cube[][]) {
  const prod = new Set(cs.flat().filter(c => literals(c) > 1).map(c => `${c.mask}|${c.val}`)).size
  const sums = cs.filter(c => c.length > 1).length
  return { prod, sums, total: prod + sums }
}
/** Počet členov NAND; negácie premenných sú k dispozícii (P5 s. 28 → 4, s. 31 → 3). */
export function nandCount(cs: Cube[][]) {
  const terms = new Set<string>()
  let g = 0
  for (const f of cs) {
    if (f.length === 1) { if (literals(f[0]) > 1) { terms.add(`${f[0].mask}|${f[0].val}`); g++ } continue }
    if (!f.length) continue
    g++
    for (const c of f) if (literals(c) > 1) terms.add(`${c.mask}|${c.val}`)
  }
  return g + terms.size
}
