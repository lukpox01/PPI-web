// 4-bitový procesor z P7: OC(2) + ADR(2), pamäť programu a údajov po 4 slovách, 3 fázy.
import { addSub, type Flags } from './num'

export const OPS4 = ['LDA', 'ADD', 'STA', 'JMP'] as const
export type Phase = 0 | 1 | 2 // výber, dekódovanie, vykonanie
export const PHASES = ['Výber', 'Dekódovanie', 'Vykonanie']
export type Cpu4 = { pc: number; ir: number; acc: number; flags: Flags; prog: number[]; data: number[]; phase: Phase; step: number }
/** Čo sa v kroku rozsvietilo: bloky, vodiče, riadiace signály. */
export type Fx = { on: string[]; signals: string[]; text: string; rtl: string }

export const enc4 = (op: string, adr: number) => (OPS4.indexOf(op as any) << 2) | (adr & 3)
export const dis4 = (w: number) => `${OPS4[w >> 2]} ${w & 3}`
export const DEMO4 = { prog: [enc4('LDA', 0), enc4('ADD', 1), enc4('STA', 2), enc4('JMP', 3)], data: [3, 4, 0, 0] }
export const reset4 = (prog = DEMO4.prog, data = DEMO4.data): Cpu4 => ({
  pc: 0, ir: 0, acc: 0, flags: { Z: 0, N: 0, C: 0, V: 0 }, prog: prog.slice(), data: data.slice(), phase: 0, step: 0,
})
export function step4(s: Cpu4): { s: Cpu4; fx: Fx } {
  const n: Cpu4 = { ...s, data: s.data.slice(), step: s.step + 1, phase: ((s.phase + 1) % 3) as Phase }
  const op = s.ir >> 2, a = s.ir & 3
  if (s.phase === 0) {
    n.ir = s.prog[s.pc]
    return { s: n, fx: { on: ['pc', 'prog', 'ir', 'w-pc', 'w-prog', `p${s.pc}`], signals: ['čítaj pamäť programu', 'zápis IR'], rtl: 'IR ← Program[PC]', text: `Adresa z PC (${s.pc}) ide do pamäte programu, vráti sa ${n.ir.toString(2).padStart(4, '0')} a uloží sa do IR.` } }
  }
  if (s.phase === 1)
    return { s: n, fx: { on: ['cu', 'ir', 'w-ir', `p${s.pc}`], signals: [], rtl: `OC = ${(op).toString(2).padStart(2, '0')}, ADR = ${a.toString(2).padStart(2, '0')}`, text: `Riadiaca jednotka rozloží inštrukciu: ${OPS4[op]} s adresou ${a}. Nič sa nezapisuje.` } }
  const inc = () => { n.pc = (s.pc + 1) & 3 }
  switch (op) {
    case 0: n.acc = s.data[a]; inc()
      return { s: n, fx: { on: ['data', `d${a}`, 'alu', 'acc', 'w-b', 'w-out', 'w-acc-in'], signals: ['čítaj pamäť údajov', 'ALU: prenes B', 'zápis ACC', 'PC + 1'], rtl: `ACC ← M[${a}],  PC ← PC + 1`, text: `M[${a}] = ${n.acc} prejde cez ALU bez zmeny do akumulátora.` } }
    case 1: {
      const r = addSub(s.acc, s.data[a], false, 4); n.acc = r.r; n.flags = r.flags; inc()
      return { s: n, fx: { on: ['data', `d${a}`, 'alu', 'acc', 'flags', 'w-b', 'w-a', 'w-out', 'w-acc-in', 'w-flags'], signals: ['čítaj pamäť údajov', 'ALU: sčítaj', 'zápis ACC', 'zápis príznakov', 'PC + 1'], rtl: `ACC ← ACC + M[${a}],  príznaky,  PC ← PC + 1`, text: `ALU spočíta ${s.acc} + ${s.data[a]} = ${n.acc}${r.flags.C ? ' (vznikol prenos)' : ''} a nastaví príznaky.` } }
    }
    case 2: n.data[a] = s.acc; inc()
      return { s: n, fx: { on: ['acc', 'alu', 'data', `d${a}`, 'w-a', 'w-out', 'w-mem-in'], signals: ['ALU: prenes A', 'zápis do pamäte údajov', 'PC + 1'], rtl: `M[${a}] ← ACC,  PC ← PC + 1`, text: `ALU prenesie ACC = ${s.acc} na zbernicu a hodnota sa zapíše do M[${a}]. ACC sa nemení.` } }
    default: n.pc = a
      return { s: n, fx: { on: ['pc', 'cu', 'w-jmp'], signals: ['PC ← adresa'], rtl: `PC ← ${a}`, text: a === s.pc ? `Skok na tú istú adresu ${a}: program stojí na mieste, teda skončil.` : `Program pokračuje na adrese ${a}.` } }
  }
}
export const halted4 = (s: Cpu4) => s.phase === 0 && s.prog[s.pc] === ((3 << 2) | s.pc)
export function run4(s: Cpu4, max = 300) { let c = s; for (let i = 0; i < max && !(halted4(c) && i > 0); i++) c = step4(c).s; return c }
