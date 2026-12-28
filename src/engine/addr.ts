// Spôsoby adresovania a zásobník (okruh 8).
export type AMode = 'imm' | 'reg' | 'dir' | 'ind' | 'regind' | 'disp' | 'idx' | 'rel'
export type Ctx = { R: Record<string, number>; pc: number; mem: number[] }
export type Eff = { ea: number | null; val: number; steps: string[]; reads: number; touch: number[]; regs: string[] }
export const MODES: { id: AMode; name: string; ex: (n: number) => string; formula: string; use: string }[] = [
  { id: 'imm', name: 'bezprostredné', ex: n => `MOV AX, #${n}`, formula: 'operand = číslo v inštrukcii', use: 'konštanty' },
  { id: 'reg', name: 'registrové', ex: () => 'MOV AX, R1', formula: 'operand = R1', use: 'najrýchlejšie, medzivýsledky' },
  { id: 'dir', name: 'priame', ex: n => `MOV AX, [${n}]`, formula: 'EA = ADR', use: 'globálna premenná' },
  { id: 'ind', name: 'nepriame cez pamäť', ex: n => `MOV AX, [[${n}]]`, formula: 'EA = Pamäť[ADR]', use: 'smerník uložený v pamäti' },
  { id: 'regind', name: 'nepriame cez register', ex: () => 'MOV AX, [R1]', formula: 'EA = R1', use: 'prechod cez smerník' },
  { id: 'disp', name: 'bázové s posunom', ex: n => `MOV AX, [R1 + ${n}]`, formula: 'EA = R1 + posun', use: 'položka štruktúry, lw $2, 8($1)' },
  { id: 'idx', name: 'indexové', ex: n => `MOV AX, [${n} + RI]`, formula: 'EA = ADR + RI', use: 'prvok poľa a[i]' },
  { id: 'rel', name: 'relatívne', ex: n => `MOV AX, [PC + ${n}]`, formula: 'EA = PC + posun', use: 'skoky, premiestniteľný kód' },
]
export function resolve(mode: AMode, n: number, c: Ctx): Eff {
  const at = (ea: number, steps: string[], extra: number[] = [], regs: string[] = []): Eff => ({
    ea, val: c.mem[ea], steps: [...steps, `operand = Pamäť[${ea}] = ${c.mem[ea]}`], reads: 1 + extra.length, touch: [...extra, ea], regs })
  switch (mode) {
    case 'imm': return { ea: null, val: n, steps: [`operand = ${n}, je priamo v inštrukcii`], reads: 0, touch: [], regs: [] }
    case 'reg': return { ea: null, val: c.R.R1, steps: [`operand = R1 = ${c.R.R1}`], reads: 0, touch: [], regs: ['R1'] }
    case 'dir': return at(n, [`EA = ${n}`])
    case 'ind': return at(c.mem[n], [`EA = Pamäť[${n}] = ${c.mem[n]}`], [n])
    case 'regind': return at(c.R.R1, [`EA = R1 = ${c.R.R1}`], [], ['R1'])
    case 'disp': return at(c.R.R1 + n, [`EA = R1 + ${n} = ${c.R.R1} + ${n} = ${c.R.R1 + n}`], [], ['R1'])
    case 'idx': return at(n + c.R.RI, [`EA = ${n} + RI = ${n} + ${c.R.RI} = ${n + c.R.RI}`], [], ['RI'])
    case 'rel': return at(c.pc + n, [`EA = PC + ${n} = ${c.pc} + ${n} = ${c.pc + n}`], [], ['PC'])
  }
}
/** Zásobník rastie k nižším adresám: PUSH najprv zníži SP, POP najprv číta. */
export type Stk = { sp: number; mem: Record<number, number> }
export const push = (s: Stk, v: number): Stk => ({ sp: s.sp - 1, mem: { ...s.mem, [s.sp - 1]: v } })
export const pop = (s: Stk): [Stk, number] => [{ ...s, sp: s.sp + 1 }, s.mem[s.sp]]

/** Arbitráž: kto dostane zbernicu. last = naposledy obslúžený modul. */
export function arbitrate(req: boolean[], policy: 'fixed' | 'rr', last: number): number {
  const n = req.length
  for (let k = 0; k < n; k++) {
    const i = policy === 'fixed' ? k : (last + 1 + k) % n
    if (req[i]) return i
  }
  return -1
}
