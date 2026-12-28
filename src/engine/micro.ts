// Procesor s vnútornou zbernicou (P9 s. 8) riadený mikroprogramom (P9 s. 29).
// Slovo: 4 b operačný kód + 8 b adresa. Údaje v AX/BX sú 8-bitové.
import { alu, hex, type Flags, type AluOp } from './num'

export const SIG = ['MUX1', 'WR1', 'WR2', 'RD2', 'WR3', 'MUX2', 'WR4', 'WRAX', 'RDAX', 'ALU', 'RDALU', 'WRF', 'MEMRD#', 'MEMWR#'] as const
export type SigName = (typeof SIG)[number]
/** Hodnota chýba = kľud (0, pri # aktívnych v nule 1, pri MUX/ALU „x“). */
export type Sig = Partial<Record<Exclude<SigName, 'ALU'>, 0 | 1>> & { ALU?: AluOp }
export type Code = '10' | '01' | '00' | '11' // výkonná, skoková, dekódovacia, testovacia
export type Cond = 'N' | 'Z' | 'V' | 'C'
export type MI = { code: Code; cond?: Cond; sig: Sig; maddr?: number; note: string; op?: string }

export const CODE_NAME: Record<Code, string> = { '10': 'výkonná', '01': 'skoková', '00': 'dekódovacia', '11': 'testovacia' }
export const COND_CODE: Record<Cond, string> = { N: '00', Z: '01', V: '10', C: '11' }

/** Mikrooperácie a ich riadiace signály (P9 s. 9). */
export const UOPS: Record<string, { rtl: string; sig: Sig }> = {
  PC_TO_MAR: { rtl: 'MAR ← PC', sig: { MUX1: 0, WR1: 1 } },
  INC_PC: { rtl: 'PC ← PC + 1', sig: { MUX2: 0, WR4: 1 } },
  MEM_RD: { rtl: 'MBR ← Pamäť[MAR]', sig: { 'MEMRD#': 0 } },
  MBR_TO_IR: { rtl: 'IR ← MBR', sig: { RD2: 1, WR3: 1 } },
  IR_TO_MAR: { rtl: 'MAR ← IR.ADR', sig: { MUX1: 1, WR1: 1 } },
  MBR_TO_AX: { rtl: 'AX ← MBR', sig: { RD2: 1, WRAX: 1 } },
  AX_TO_MBR: { rtl: 'MBR ← AX', sig: { RDAX: 1, WR2: 1 } },
  MEM_WR: { rtl: 'Pamäť[MAR] ← MBR', sig: { 'MEMWR#': 0 } },
  IR_TO_PC: { rtl: 'PC ← IR.ADR', sig: { MUX2: 1, WR4: 1 } },
  ALU_ADD: { rtl: 'AX ← AX + BX', sig: { ALU: 'ADD', RDALU: 1, WRAX: 1, WRF: 1 } },
}
const u = (...n: string[]): Sig => Object.assign({}, ...n.map(q => UOPS[q].sig))
export const MICRO: MI[] = [
  { code: '10', sig: u('PC_TO_MAR', 'INC_PC'), note: 'výber: PC_TO_MAR, INC_PC', op: 'výber' },
  { code: '10', sig: u('MEM_RD'), note: 'MEM_RD', op: 'výber' },
  { code: '10', sig: u('MBR_TO_IR'), note: 'MBR_TO_IR', op: 'výber' },
  { code: '00', sig: {}, note: 'dekódovanie', op: 'výber' },
  { code: '10', sig: u('IR_TO_MAR'), note: 'MOV AX, ADDR: IR_TO_MAR', op: 'MOV AX, ADDR' },
  { code: '10', sig: u('MEM_RD'), note: 'MEM_RD', op: 'MOV AX, ADDR' },
  { code: '01', sig: u('MBR_TO_AX'), maddr: 0, note: 'MBR_TO_AX, späť na výber', op: 'MOV AX, ADDR' },
  { code: '10', sig: u('IR_TO_MAR', 'AX_TO_MBR'), note: 'MOV ADDR, AX: IR_TO_MAR, AX_TO_MBR', op: 'MOV ADDR, AX' },
  { code: '01', sig: u('MEM_WR'), maddr: 0, note: 'MEM_WR, späť na výber', op: 'MOV ADDR, AX' },
  { code: '01', sig: u('ALU_ADD'), maddr: 0, note: 'ADD AX, BX', op: 'ADD AX, BX' },
  { code: '01', sig: u('IR_TO_PC'), maddr: 0, note: 'JMP ADDR: IR_TO_PC', op: 'JMP ADDR' },
  { code: '11', cond: 'Z', sig: {}, maddr: 0, note: 'JZ: pri Z = 0 späť na výber', op: 'JZ ADDR' },
  { code: '01', sig: u('IR_TO_PC'), maddr: 0, note: 'pri Z = 1: IR_TO_PC', op: 'JZ ADDR' },
  // JNC je na slajde 31 ako otázka; toto je riešenie, ktoré znovu použije riadok 10
  { code: '11', cond: 'C', sig: {}, maddr: 10, note: 'JNC: pri C = 0 na riadok 10 (IR_TO_PC)', op: 'JNC ADDR' },
  { code: '01', sig: {}, maddr: 0, note: 'pri C = 1 späť na výber', op: 'JNC ADDR' },
]
export const ISA = [
  { name: 'MOV AX, ADDR', rtl: 'AX ← Pamäť[ADDR]', start: 4 },
  { name: 'MOV ADDR, AX', rtl: 'Pamäť[ADDR] ← AX', start: 7 },
  { name: 'ADD AX, BX', rtl: 'AX ← AX + BX, príznaky', start: 9 },
  { name: 'JMP ADDR', rtl: 'PC ← ADDR', start: 10 },
  { name: 'JZ ADDR', rtl: 'ak Z = 1: PC ← ADDR', start: 11 },
  { name: 'JNC ADDR', rtl: 'ak C = 0: PC ← ADDR', start: 13 },
]
export const MEM = 32
export type M = {
  mpc: number; pc: number; mar: number; mbr: number; ir: number; ax: number; bx: number; flags: Flags
  mem: number[]; t: number; instr: number
}
export const newM = (mem: number[] = [], bx = 0): M => ({
  mpc: 0, pc: 0, mar: 0, mbr: 0, ir: 0, ax: 0, bx, flags: { Z: 0, N: 0, C: 0, V: 0 },
  mem: Array.from({ length: MEM }, (_, i) => mem[i] ?? 0), t: 0, instr: 0,
})
export type MFx = { on: string[]; bus: number | null; error?: string; rtl: string[] }
const act = (s: Sig, k: Exclude<SigName, 'ALU'>) => (k.endsWith('#') ? s[k] === 0 : s[k] === 1)

export function busSources(s: Sig) {
  return [act(s, 'RD2') && 'MBR', act(s, 'RDAX') && 'AX', act(s, 'RDALU') && 'ALU'].filter(Boolean) as string[]
}
/** Jeden takt: signály platia od začiatku taktu, registre zapíšu až na hrane → všade staré hodnoty. */
export function step(m: M, rows: MI[], isa = ISA): { m: M; fx: MFx } {
  const mi = rows[m.mpc], n: M = { ...m, mem: m.mem.slice(), t: m.t + 1 }
  const fx: MFx = { on: [], bus: null, rtl: [] }
  const fail = (error: string) => ({ m, fx: { ...fx, error } })
  if (!mi) return fail(`Mikroprogram nemá riadok ${m.mpc}. Posledná mikroinštrukcia musí skočiť na adresu 0.`)
  const s = mi.sig, adr = m.ir & 0xff
  const src = busSources(s)
  if (src.length > 1) return fail(`Skrat: na zbernicu vysielajú naraz ${src.join(' a ')}.`)
  const r = alu(s.ALU ?? 'ADD', m.ax, m.bx, 8)
  if (src[0] === 'ALU' && !s.ALU) return fail('ALU nemá určenú operáciu (signál ALU).')
  const bus = src[0] === 'MBR' ? m.mbr : src[0] === 'AX' ? m.ax : src[0] === 'ALU' ? r.r : null
  fx.bus = bus
  if (src[0]) fx.on.push({ MBR: 'mbr', AX: 'ax', ALU: 'alu' }[src[0]]!, 'bus', { MBR: 'rd2', AX: 'rdax', ALU: 'rdalu' }[src[0]]!)
  const need = (what: string) => (bus === null ? `${what} zapisuje zo zbernice, ale nikto na ňu nevysiela (stav Z).` : '')
  if (act(s, 'WR1')) {
    if (s.MUX1 === undefined) return fail('WR1 = 1, ale MUX1 nie je nastavený.')
    n.mar = (s.MUX1 ? adr : m.pc) % MEM
    fx.on.push('mar', 'mux1', s.MUX1 ? 'ir' : 'pc', s.MUX1 ? 'w-ir-mar' : 'w-pc-mar'); fx.rtl.push(s.MUX1 ? 'MAR ← IR.ADR' : 'MAR ← PC')
  }
  if (act(s, 'WR4')) {
    if (s.MUX2 === undefined) return fail('WR4 = 1, ale MUX2 nie je nastavený.')
    n.pc = (s.MUX2 ? adr : m.pc + 1) % MEM
    fx.on.push('pc', 'mux2'); fx.rtl.push(s.MUX2 ? 'PC ← IR.ADR' : 'PC ← PC + 1')
  }
  if (act(s, 'WR2')) {
    if (act(s, 'MEMRD#')) return fail('Do MBR by naraz zapisovala pamäť aj vnútorná zbernica.')
    if (need('MBR')) return fail(need('MBR'))
    n.mbr = bus!; fx.on.push('mbr', 'wr2'); fx.rtl.push(`MBR ← ${src[0] === 'ALU' ? `AX ${OPC[s.ALU!]} BX` : src[0]}`)
  }
  if (act(s, 'WR3')) { if (need('IR')) return fail(need('IR')); n.ir = bus!; fx.on.push('ir', 'wr3'); fx.rtl.push(`IR ← ${src[0]}`) }
  if (act(s, 'WRAX')) {
    if (need('AX')) return fail(need('AX'))
    n.ax = bus! & 0xff; fx.on.push('ax', 'wrax'); fx.rtl.push(`AX ← ${src[0] === 'ALU' ? `AX ${OPC[s.ALU!]} BX` : src[0]}`)
  }
  if (act(s, 'WRF')) {
    if (!s.ALU) return fail('WRF = 1, ale ALU nemá určenú operáciu.')
    n.flags = r.flags; fx.on.push('flags', 'alu'); fx.rtl.push('príznaky')
  }
  if (act(s, 'MEMRD#') && act(s, 'MEMWR#')) return fail('Pamäť nemôže naraz čítať aj zapisovať.')
  if (act(s, 'MEMRD#')) { n.mbr = m.mem[m.mar]; fx.on.push('mem', 'mbr', 'mar', 'addr', 'data', `m${m.mar}`); fx.rtl.push('MBR ← Pamäť[MAR]') }
  if (act(s, 'MEMWR#')) { n.mem[m.mar] = m.mbr; fx.on.push('mem', 'mbr', 'mar', 'addr', 'data', `m${m.mar}`); fx.rtl.push('Pamäť[MAR] ← MBR') }
  // sekvencer: MUX3 podľa CODE
  if (mi.code === '10') n.mpc = m.mpc + 1
  else if (mi.code === '01') n.mpc = mi.maddr ?? 0
  else if (mi.code === '00') {
    const op = isa[m.ir >> 8]
    if (!op) return fail(`Operačný kód ${hex(m.ir >> 8)} neexistuje. PC zrejme zašiel do údajov.`)
    n.mpc = op.start; fx.on.push('cu', 'ir'); fx.rtl.push(`MPC ← začiatok „${op.name}“ (${op.start})`)
  } else {
    const f = m.flags[mi.cond ?? 'Z']
    n.mpc = f ? m.mpc + 1 : mi.maddr ?? 0
    fx.on.push('flags', 'cu'); fx.rtl.push(`${mi.cond} = ${f} → MPC ← ${n.mpc}`)
  }
  if (n.mpc === 0) n.instr++
  return { m: n, fx }
}
export const OPC: Record<AluOp, string> = { ADD: '+', SUB: '−', AND: 'AND', OR: 'OR' }

/* ---------- asembler ---------- */
export type Asm = { mem: number[]; errors: string[]; lines: (number | null)[] }
/** Syntax: MOV AX, 20 · MOV 21, AX · ADD AX, BX · JMP slučka · návestie: · DB 5 · .ORG 20 */
export function assemble(src: string, isa = ISA): Asm {
  const errors: string[] = [], labels = new Map<string, number>(), lines: (number | null)[] = []
  type It = { at: number; ln: number; text: string }
  const items: It[] = []
  let at = 0
  src.split('\n').forEach((raw, ln) => {
    let t = raw.replace(/;.*$/, '').trim()
    lines[ln] = null
    const lb = t.match(/^([\p{L}_][\p{L}\d_]*)\s*:/u)
    if (lb) { if (labels.has(lb[1].toLowerCase())) errors.push(`Riadok ${ln + 1}: návestie „${lb[1]}“ už existuje.`); labels.set(lb[1].toLowerCase(), at); t = t.slice(lb[0].length).trim() }
    if (!t) return
    const org = t.match(/^\.?ORG\s+(\d+)$/i)
    if (org) { at = Number(org[1]); return }
    if (at >= MEM) { errors.push(`Riadok ${ln + 1}: program sa nezmestí do ${MEM} slov pamäte.`); return }
    items.push({ at, ln, text: t }); lines[ln] = at; at++
  })
  const mem = Array(MEM).fill(0)
  for (const { at, ln, text } of items) {
    const bad = (m: string) => { errors.push(`Riadok ${ln + 1}: ${m}`) }
    const val = (s: string): number => {
      const t = s.replace(/[[\]\s]/g, '').toLowerCase()
      if (labels.has(t)) return labels.get(t)!
      const v = /^(0x[0-9a-f]+|-?\d+)$/.test(t) ? Number(t) : NaN
      if (Number.isNaN(v)) bad(`nerozumiem adrese „${s.trim()}“.`)
      return Number.isNaN(v) ? 0 : v
    }
    const adr = (s: string) => { const v = val(s); if (v < 0 || v >= MEM) bad(`adresa ${v} je mimo 0 až ${MEM - 1}.`); return v & 0xff }
    const op = (name: string) => isa.findIndex(q => q.name === name) << 8
    let m: RegExpMatchArray | null
    if ((m = text.match(/^DB\s+(.+)$/i))) mem[at] = val(m[1]) & 0xff
    else if ((m = text.match(/^MOV\s+AX\s*,\s*(.+)$/i))) mem[at] = op('MOV AX, ADDR') | adr(m[1])
    else if ((m = text.match(/^MOV\s+(.+?)\s*,\s*AX$/i))) mem[at] = op('MOV ADDR, AX') | adr(m[1])
    else if (/^ADD\s+AX\s*,\s*BX$/i.test(text)) mem[at] = op('ADD AX, BX')
    else if ((m = text.match(/^(JMP|JZ|JNC)\s+(.+)$/i))) mem[at] = op(`${m[1].toUpperCase()} ADDR`) | adr(m[2])
    else bad(`neznáma inštrukcia „${text}“.`)
  }
  return { mem, errors, lines }
}
export function disasm(w: number, isa = ISA) {
  const i = isa[w >> 8]
  return i ? i.name.replace('ADDR', String(w & 0xff)) : `DB ${w}`
}
/** Program skončil, keď je na začiatku výberu a pod PC je skok sám na seba. */
export const haltedM = (m: M) => m.mpc === 0 && m.mem[m.pc] === ((3 << 8) | m.pc)
export function runM(m: M, rows = MICRO, max = 5000): { m: M; error?: string; done: boolean } {
  let c = m
  for (let i = 0; i < max; i++) {
    if (haltedM(c)) return { m: c, done: true }
    const r = step(c, rows)
    if (r.fx.error) return { m: c, error: r.fx.error, done: false }
    c = r.m
  }
  return { m: c, done: false }
}

export const PROGRAMS: { name: string; bx: number; src: string; goal: string }[] = [
  { name: 'Súčet a uloženie', bx: 4, goal: 'Pamäť[20] = 3, BX = 4. Výsledok 7 skončí v Pamäť[21].', src: `MOV AX, 20   ; AX = 3
ADD AX, BX   ; AX = 3 + 4
MOV 21, AX   ; ulož výsledok
koniec: JMP koniec
.ORG 20
DB 3
DB 0` },
  { name: 'Odpočítavanie s JZ', bx: 255, goal: 'BX = 255 je −1 v doplnkovom kóde. Cyklus beží, kým AX neklesne na 0.', src: `MOV AX, 20
cyklus: ADD AX, BX   ; AX = AX - 1
JZ hotovo            ; Z = 1, keď AX = 0
JMP cyklus
hotovo: MOV 21, AX
koniec: JMP koniec
.ORG 20
DB 3
DB 99` },
  { name: 'Porovnanie s JNC', bx: 246, goal: 'BX = −10. Ak AX ≥ 10, vznikne prenos (C = 1) a skok sa nevykoná.', src: `MOV AX, 20
ADD AX, BX      ; AX - 10
JNC mensie      ; C = 0 znamená AX < 10
MOV AX, 23      ; 1 = AX bolo aspoň 10
JMP uloz
mensie: MOV AX, 22   ; 0
uloz: MOV 21, AX
koniec: JMP koniec
.ORG 20
DB 7
DB 99
DB 0
DB 1` },
]
