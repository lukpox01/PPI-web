// Päťfázová linka MIPS: IF ID EX MEM WB. Zápis v 1. polovici taktu, čítanie v 2. polovici.
export type Op = 'add' | 'sub' | 'and' | 'or' | 'slt' | 'addi' | 'lw' | 'sw' | 'beq' | 'nop'
export type Ins = { op: Op; rd?: number; rs?: number; rt?: number; imm: number; label?: string; target?: number; text: string }
export type Mode = 'none' | 'stall' | 'fwd'
export const STAGES = ['IF', 'ID', 'EX', 'MEM', 'WB'] as const

export function parseMips(src: string): { prog: Ins[]; errors: string[] } {
  const prog: Ins[] = [], errors: string[] = [], labels = new Map<string, number>()
  const reg = (s: string) => { const m = s.match(/^\$(\d+)$/); return m && Number(m[1]) < 32 ? Number(m[1]) : NaN }
  src.split('\n').forEach((raw, ln) => {
    let t = raw.replace(/[#;].*$/, '').trim()
    const lb = t.match(/^([A-Za-z_]\w*)\s*:/)
    if (lb) { labels.set(lb[1].toLowerCase(), prog.length); t = t.slice(lb[0].length).trim() }
    if (!t) return
    const [op, ...rest] = t.toLowerCase().split(/\s+/)
    const a = rest.join('').split(',').filter(Boolean), text = t.toLowerCase().replace(/\s+/g, ' ').replace(/,\s*/g, ', ')
    const bad = (m: string) => { errors.push(`Riadok ${ln + 1}: ${m}`); prog.push({ op: 'nop', imm: 0, text }) }
    const mem = (s = '') => s.match(/^(-?\d+)\((\$\d+)\)$/)
    let i: Ins
    if (op === 'nop') i = { op, imm: 0, text }
    else if (['add', 'sub', 'and', 'or', 'slt'].includes(op)) i = { op: op as Op, rd: reg(a[0] ?? ''), rs: reg(a[1] ?? ''), rt: reg(a[2] ?? ''), imm: 0, text }
    else if (op === 'addi') i = { op, rd: reg(a[0] ?? ''), rs: reg(a[1] ?? ''), imm: Number(a[2] ?? NaN), text }
    else if (op === 'lw' || op === 'sw') {
      const m = mem(a[1])
      if (!m) return bad(`čakám zápis ako ${op} $2, 8($1)`)
      i = op === 'lw' ? { op, rd: reg(a[0]), rs: reg(m[2]), imm: Number(m[1]), text } : { op, rt: reg(a[0]), rs: reg(m[2]), imm: Number(m[1]), text }
    } else if (op === 'beq') i = { op, rs: reg(a[0] ?? ''), rt: reg(a[1] ?? ''), imm: 0, label: a[2], text }
    else return bad(`neznáma inštrukcia „${op}“`)
    if ([i.rd, i.rs, i.rt, i.imm].some(v => v !== undefined && Number.isNaN(v))) return bad('chybné operandy, registre píš ako $0 až $31')
    prog.push(i)
  })
  for (const i of prog) if (i.op === 'beq') {
    const t = labels.get(i.label ?? '')
    if (t === undefined) errors.push(`Návestie „${i.label ?? ''}“ v programe nie je.`)
    i.target = t ?? prog.length
  }
  return { prog, errors }
}
export const reads = (i: Ins) => [i.rs, i.rt].filter((r): r is number => !!r) // $0 je vždy nula
export const writes = (i: Ins) => (i.rd ? i.rd : undefined)

export type Row = { idx: number; text: string; cells: Record<number, string>; flushed: boolean }
export type Ev = { cycle: number; kind: 'stale' | 'fwd' | 'stall' | 'flush'; text: string; from?: number; to?: number }
export type Sim = { rows: Row[]; cycles: number; events: Ev[]; regs: number[]; mem: Map<number, number>; done: number; stopped: boolean }
type L = { i: Ins; row: number; pc: number; a: number; b: number; r: number } | null
const calc = (op: Op, a: number, b: number) =>
  op === 'sub' || op === 'beq' ? (a - b) | 0 : op === 'and' ? a & b : op === 'or' ? a | b : op === 'slt' ? +(a < b) : (a + b) | 0

export function simulate(prog: Ins[], mode: Mode, init: { regs?: Record<number, number>; mem?: Record<number, number> } = {}, max = 200): Sim {
  const regs = Array(32).fill(0)
  for (const [k, v] of Object.entries(init.regs ?? {})) regs[Number(k)] = v
  regs[0] = 0
  const mem = new Map(Object.entries(init.mem ?? {}).map(([k, v]) => [Number(k), v]))
  const rows: Row[] = [], events: Ev[] = []
  let IF: L = null, ID: L = null, EX: L = null, ME: L = null, WB: L = null
  let pc = 0, cycle = 0, done = 0, stall = false
  const mark = (l: L, st: string) => { if (l) rows[l.row].cells[cycle] = st }
  while (cycle < max) {
    // posun linky na hrane hodín
    WB = ME; ME = EX
    if (stall) EX = null
    else { EX = ID; ID = IF; IF = null }
    // EX v minulom takte rozhodol skok
    if (ME && ME.i.op === 'beq' && ME.r === 0 && ME.i.target !== undefined) {
      for (const l of [ID, EX]) if (l) { rows[l.row].flushed = true; events.push({ cycle: cycle + 1, kind: 'flush', text: `„${l.i.text}“ sa zahodí, lebo skok sa vykonal.` }) }
      ID = null; EX = null; IF = null; pc = ME.i.target; stall = false
    }
    if (!IF && !stall && pc < prog.length) {
      rows.push({ idx: pc, text: prog[pc].text, cells: {}, flushed: false })
      IF = { i: prog[pc], row: rows.length - 1, pc, a: 0, b: 0, r: 0 }; pc++
    }
    if (!IF && !ID && !EX && !ME && !WB) break
    cycle++
    // 1. polovica taktu: WB
    if (WB) { mark(WB, 'WB'); const w = writes(WB.i); if (w) regs[w] = WB.r; done++ }
    if (ME) {
      mark(ME, 'MEM')
    }
    // EX s obchádzaním (výsledky z registrov EX/MEM a MEM/WB)
    if (EX) {
      mark(EX, 'EX')
      if (mode === 'fwd') {
        const f = (r: number | undefined, v: number): number => {
          if (!r) return v
          const src = ME && writes(ME.i) === r && ME.i.op !== 'lw' ? ME : WB && writes(WB.i) === r ? WB : null
          if (!src) return v
          events.push({ cycle, kind: 'fwd', text: `$${r} ide z ${src === ME ? 'EX/MEM' : 'MEM/WB'} („${src.i.text}“) rovno do EX pre „${EX!.i.text}“.`, from: src.row, to: EX!.row })
          return src.r
        }
        EX.a = f(EX.i.rs, EX.a); EX.b = f(EX.i.rt, EX.b)
      }
      EX.r = calc(EX.i.op, EX.a, ['addi', 'lw', 'sw'].includes(EX.i.op) ? EX.i.imm : EX.b)
    }
    if (ME) {
      if (ME.i.op === 'lw') ME.r = mem.get(ME.r) ?? 0
      else if (ME.i.op === 'sw') mem.set(ME.r, ME.b)
    }
    // 2. polovica: ID číta registre
    stall = false
    if (ID) {
      const need = reads(ID.i), wEX = EX && writes(EX.i), wME = ME && writes(ME.i)
      const dep = (w: number | null | undefined) => !!w && need.includes(w)
      if (mode === 'stall' && (dep(wEX) || dep(wME))) stall = true
      if (mode === 'fwd' && EX?.i.op === 'lw' && dep(wEX)) stall = true
      mark(ID, 'ID')
      if (stall) events.push({ cycle, kind: 'stall', text: `„${ID.i.text}“ čaká v ID na $${dep(wEX) ? wEX : wME}.`, to: ID.row })
      else {
        ID.a = regs[ID.i.rs ?? 0]; ID.b = regs[ID.i.rt ?? 0]
        if (mode === 'none') for (const [w, src] of [[wEX, EX], [wME, ME]] as const)
          if (dep(w)) events.push({ cycle, kind: 'stale', text: `„${ID.i.text}“ číta starú hodnotu $${w}, „${src!.i.text}“ ju ešte nezapísala.`, from: src!.row, to: ID.row })
      }
    }
    if (IF) mark(IF, 'IF')
  }
  return { rows, cycles: cycle, events, regs, mem, done, stopped: cycle >= max }
}
/** Referenčné sekvenčné vykonanie. */
export function sequential(prog: Ins[], init: { regs?: Record<number, number>; mem?: Record<number, number> } = {}, max = 2000) {
  const regs = Array(32).fill(0), mem = new Map(Object.entries(init.mem ?? {}).map(([k, v]) => [Number(k), v]))
  for (const [k, v] of Object.entries(init.regs ?? {})) regs[Number(k)] = v
  regs[0] = 0
  let pc = 0, n = 0
  while (pc < prog.length && n++ < max) {
    const i = prog[pc++], a = regs[i.rs ?? 0], b = regs[i.rt ?? 0]
    if (i.op === 'lw') { if (i.rd) regs[i.rd] = mem.get(a + i.imm) ?? 0 }
    else if (i.op === 'sw') mem.set(a + i.imm, b)
    else if (i.op === 'beq') { if (a === b) pc = i.target! }
    else if (i.op !== 'nop' && i.rd) regs[i.rd] = calc(i.op, a, i.op === 'addi' ? i.imm : b)
  }
  return { regs, mem, n }
}
/** Vloží minimálny počet NOP (medzi zápisom a čítaním aspoň dve inštrukcie). Pre program bez skokov dozadu. */
export function insertNops(prog: Ins[]): { prog: Ins[]; nops: number } {
  const out: Ins[] = []
  let nops = 0
  for (const i of prog) {
    const near = () => out.slice(-2).some(p => { const w = writes(p); return !!w && reads(i).includes(w) })
    while (near()) { out.push({ op: 'nop', imm: 0, text: 'nop' }); nops++ }
    out.push(i)
  }
  return { prog: out, nops }
}
export const cyclesNo = (n: number, k: number) => n * k
export const cyclesPipe = (n: number, k: number) => k + n - 1
