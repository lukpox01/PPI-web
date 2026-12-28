import { describe, it, expect } from 'vitest'
import * as B from '../src/engine/bool'
import * as F from '../src/engine/fsm'
import * as N from '../src/engine/num'
import * as C4 from '../src/engine/cpu4'
import * as M from '../src/engine/micro'
import * as P from '../src/engine/pipe'
import * as A from '../src/engine/addr'

const D = (n: number, on: number[], dc: number[] = []): B.Tri[] => B.range(1 << n).map(i => (on.includes(i) ? 1 : dc.includes(i) ? 2 : 0))
const V3 = ['x1', 'x2', 'x3'], V4 = ['x1', 'x2', 'x3', 'x4'], ABCD = ['a', 'b', 'c', 'd']
let seed = 7
const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n }
const texToSrc = (t: string) => {
  // \bar{...} → !(...)
  let s = t.replace(/_/g, '').replace(/\\cdot/g, '.').replace(/\\uparrow/g, '↑').replace(/\\downarrow/g, '↓').replace(/\\oplus/g, '^')
  while (s.includes('\\bar{')) s = s.replace(/\\bar\{([^{}]*)\}/g, '!($1)')
  return s
}

describe('mapa a minimalizácia', () => {
  it('poradie políčok ako na slajdoch', () => {
    expect(B.colOrder(2)).toEqual([0, 2, 3, 1])
    expect(B.rowOrder(2)).toEqual([0, 1, 3, 2])
    const L = B.mapLayout(3)
    expect(L.rows.map((_, r) => L.cols.map((_, c) => L.de(r, c)))).toEqual([[0, 2, 3, 1], [4, 6, 7, 5]])
    const L4 = B.mapLayout(4)
    expect(L4.rows.map((_, r) => L4.de(r, 0))).toEqual([0, 4, 12, 8])
    // susedné políčka mapy sa líšia v jednom bite, aj cez okraj
    for (const n of [2, 3, 4, 5]) {
      const l = B.mapLayout(n)
      l.rows.forEach((_, r) => l.cols.forEach((_, c) => {
        expect(B.popcount(l.de(r, c) ^ l.de(r, (c + 1) % l.cols.length))).toBe(1)
        if (l.rows.length > 1) expect(B.popcount(l.de(r, c) ^ l.de((r + 1) % l.rows.length, c))).toBe(1)
      }))
    }
  })
  it('majorita P2 s. 18', () => expect(B.mdnf(D(3, [3, 5, 6, 7])).map(c => B.dnfTex(c, V3))).toEqual(['x_1 x_2 + x_1 x_3 + x_2 x_3']))
  it('dve ekvivalentné MDNF, P2 s. 33', () => {
    const s = B.mdnf(D(3, [0, 1, 3, 4, 6, 7]))
    expect(s.length).toBe(2)
    expect(s.every(c => c.length === 3)).toBe(true)
    expect(B.primes([0, 1, 3, 4, 6, 7], [], 3).length).toBe(6)
  })
  it('P3 s. 26: x̄1x̄2x̄3 + x2x3 + x3x4', () => {
    const f = D(4, [0, 1, 3, 6, 7, 14, 15, 11])
    expect(B.dnfTex(B.mdnf(f)[0], V4)).toBe('x_2 x_3 + x_3 x_4 + \\bar{x_1} \\bar{x_2} \\bar{x_3}')
  })
  it('ÚKNF P2 s. 35', () => {
    const f = D(3, [1, 2, 4, 6])
    const maxterms = B.offSet(f).map(v => ({ mask: 7, val: v }))
    expect(B.knfTex(maxterms, V3)).toContain('(x_1 + x_2 + x_3)')
    expect(B.table(B.parse("(x1+x2+x3)(x1+x2'+x3')(x1'+x2'+x3')(x1'+x2+x3')", V3), 3)).toEqual(f)
  })
  it('náhodné funkcie: MDNF, MKNF aj všetkých 8 foriem je ekvivalentných', () => {
    for (let k = 0; k < 250; k++) {
      const n = 2 + rnd(3), vars = V4.slice(0, n)
      const f = B.range(1 << n).map(() => (rnd(6) === 0 ? 2 : rnd(2)) as B.Tri)
      const d = B.mdnf(f), c = B.mknf(f)
      for (const form of B.FORMS) {
        const t = B.formTex(form, d[0], c[0], vars)
        const ast = B.parse(texToSrc(t), vars)
        expect(B.matches(B.table(ast, n), f), `${form}: ${t} pre ${f.join('')}`).toBe(true)
      }
      const a = B.parse(texToSrc(B.dnfTex(d[0], vars)), vars)
      expect(B.isDnf(a)).toBe(true)
      expect(B.letters(a)).toBe(d[0].reduce((s, q) => s + B.literals(q), 0))
      expect(B.isKnf(B.parse(texToSrc(B.knfTex(c[0], vars)), vars))).toBe(true)
    }
  })
  it('minimalizácia je naozaj minimálna: všetkých 256 funkcií 3 premenných hrubou silou', () => {
    const cubes: B.Cube[] = []
    for (let m = 1; m < 8; m++) for (let v = 0; v < 8; v++) if ((v & ~m) === 0) cubes.push({ mask: m, val: v })
    const cost = Array(256).fill(99); cost[0] = 0; cost[255] = 0
    for (let ch = true; ch;) { ch = false
      for (let f = 0; f < 255; f++) for (const c of cubes) {
        const g = f | B.cubeCells(c, 3).reduce((s, d) => s | (1 << d), 0), w = cost[f] + B.literals(c)
        if (w < cost[g]) { cost[g] = w; ch = true }
      } }
    for (let f = 0; f < 256; f++)
      expect(B.minCovers(B.range(8).filter(d => (f >> d) & 1), [], 3)[0].reduce((s, c) => s + B.literals(c), 0)).toBe(cost[f])
  })
  it('formy P2 s. 38–39', () => {
    const v = ['a', 'b', 'c', 'd']
    const d = B.dnfCubes(B.parse("a'b+ac'+d", v), 4)
    expect(B.formTex('NAND/NAND', d, [], v)).toBe('(\\bar{a} \\uparrow b) \\uparrow (a \\uparrow \\bar{c}) \\uparrow \\bar{d}')
    expect(B.formTex('NOR/OR', d, [], v)).toBe('(a \\downarrow \\bar{b}) + (\\bar{a} \\downarrow c) + d')
    expect(B.formTex('OR/NAND', d, [], v)).toBe('(a + \\bar{b}) \\uparrow (\\bar{a} + c) \\uparrow \\bar{d}')
  })
  it('parser', () => {
    expect(() => B.parse('a+', ABCD)).toThrow()
    expect(() => B.parse('a+(b', ABCD)).toThrow()
    expect(() => B.parse('q', ABCD)).toThrow()
    expect(() => B.parse('a↑b↓c', ABCD)).toThrow()
    expect(B.table(B.parse('a↑b↑c', ABCD), 4)).toEqual(B.table(B.parse("(abc)'", ABCD), 4))
    expect(B.table(B.parse('!a·b + !(c d)', ABCD), 4)).toEqual(B.table(B.parse("a'b+c'+d'", ABCD), 4))
    expect(B.table(B.parse('A+B', ['A', 'B']), 2)).toEqual([0, 1, 1, 1])
  })
  it('skupinová minimalizácia P3 s. 36: 8 členov namiesto 10', () => {
    // mapy zo slajdu: riadky b/a, stĺpce c/d
    const rows = (m: number[][]) => { const L = B.mapLayout(4), f: B.Tri[] = Array(16).fill(0); m.forEach((r, i) => r.forEach((v, j) => { f[L.de(i, j)] = v as B.Tri })); return f }
    const f1 = rows([[0, 0, 0, 1], [0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 1, 1]])
    const f2 = rows([[0, 0, 0, 0], [1, 1, 1, 1], [1, 1, 1, 1], [0, 1, 0, 0]])
    const f3 = rows([[0, 0, 0, 1], [1, 0, 0, 1], [1, 1, 1, 1], [0, 1, 1, 1]])
    const solo = [f1, f2, f3].map(f => B.mdnf(f)[0])
    expect(B.gateCount(solo).total).toBe(10)
    const g = B.groupMin([f1, f2, f3])
    expect(g.gates).toBe(8)
    ;[f1, f2, f3].forEach((f, i) => expect(B.range(16).every(d => g.covers[i].some(c => B.covers(c, d)) === (f[d] === 1))).toBe(true))
  })
})

describe('automaty', () => {
  it('Mealy a Moore na slovo 010101 (P4 s. 18)', () => {
    const w = [0, 1, 0, 1, 0, 1]
    expect(F.run(F.LIB.mealy4, w).map(t => t.y)).toEqual([0, 1, 1, 0, 0, 1])
    const mo = F.run(F.LIB.moore4, w)
    expect([...mo.map(t => t.y), F.outOf(F.LIB.moore4, mo[5].n, 0)]).toEqual([0, 0, 1, 1, 0, 0, 1])
  })
  it('požiadavky susednosti P5 s. 24', () => {
    const r = F.adjacency(F.LIB.synt).map(q => `${q.a + 1}${q.b + 1}`).sort()
    expect(r).toEqual(['12', '13', '14', '23', '24'])
    const phi1 = [0b00, 0b11, 0b01, 0b10]
    expect(F.adjacency(F.LIB.synt).filter(q => F.adjacent(phi1, q)).length).toBe(4)
    expect(F.adjacency(F.LIB.synt).filter(q => F.adjacent(F.bestCode(F.LIB.synt), q)).length).toBe(4)
  })
  it('syntéza z P5 s. 27–31', () => {
    const phi1 = [0b00, 0b11, 0b01, 0b10]
    const d = F.synth(F.LIB.synt, phi1, 2, 'D')
    expect(d.ff.map(f => B.dnfTex(f.cover, d.vars))).toEqual(['\\bar{x}', 'z_1 + \\bar{z_2} \\bar{x}'])
    expect(B.dnfTex(d.Y[0].cover, d.vars)).toBe('z_1 \\bar{z_2} x')
    expect(d.nand).toBe(4)
    const jk = F.synth(F.LIB.synt, phi1, 2, 'JK')
    expect(jk.ff.map(f => B.dnfTex(f.cover, jk.vars))).toEqual(['\\bar{x}', 'x', 'z_1 + \\bar{x}', '\\bar{z_1}'])
    expect(jk.nand).toBe(3)
  })
  it('detektor 101, P6 s. 10', () => {
    const s = F.synth(F.LIB.d101, [0b00, 0b10, 0b11, 0b01], 2, 'D')
    expect(B.dnfTex(s.Y[0].cover, s.vars)).toBe('\\bar{z_1} z_2')
    expect(B.dnfTex(s.ff[0].cover, s.vars)).toBe('z_1 \\bar{z_2} + \\bar{z_1} x')
    expect(B.dnfTex(s.ff[1].cover, s.vars)).toBe('z_1 z_2 x + z_1 \\bar{z_2} \\bar{x}')
  })
  it('každý navrhnutý obvod sa správa ako automat, pre každý PO a viac kódov', () => {
    for (const m of Object.values(F.LIB)) for (const ff of ['D', 'JK', 'T', 'SR'] as F.FF[]) {
      const k = F.bitsFor(m.states.length)
      for (const codes of [F.bestCode(m), B.range(m.states.length), B.range(m.states.length).map(i => (1 << k) - 1 - i)])
        expect(F.verify(m, codes, F.synth(m, codes, k, ff), ff), `${m.name} ${ff}`).toBe(true)
    }
  })
  it('inverzná prechodová funkcia sedí s ffNext', () => {
    for (const ff of ['D', 'JK', 'T', 'SR'] as F.FF[]) for (const [tr, inp] of Object.entries(F.INV[ff])) {
      const w = inp.length, ok = new Set<string>()
      for (const v of B.range(1 << w)) { const b = B.range(w).map(i => B.bitOf(v, i, w)); if (F.ffNext(ff, Number(tr[0]) as B.Bit, b) === Number(tr[1])) ok.add(b.join('')) }
      const want = new Set(B.range(1 << w).map(v => B.toBin(v, w)).filter(s => inp.every((q, i) => q === 2 || String(q) === s[i])))
      expect(ok).toEqual(want)
    }
  })
  it('súbehy P6 s. 19 a fundamentálnosť s. 14–16', () => {
    const r = F.races(F.ASO.next, 2, F.ASO.codes).filter(q => q.race).map(q => `${q.from + 1}${q.to + 1}${q.critical ? 'K' : 'N'}`).sort()
    expect(r).toEqual(['24K', '31K'])
    expect(F.FUND.map(f => { const q = F.fundamental(f.next, 1); return q.ok ? q.r : 'nie' })).toEqual([1, 2, 'nie', 'nie'])
    expect(F.fundamental(F.ASO.next, 2)).toMatchObject({ ok: true, r: 1 })
  })
})

describe('čísla a príznaky', () => {
  it('sčítačka so všetkými dvojicami 4 bitov', () => {
    for (const a of B.range(16)) for (const b of B.range(16)) for (const sub of [false, true]) {
      const { r, flags } = N.addSub(a, b, sub, 4)
      const s = N.signed(a, 4) + (sub ? -1 : 1) * N.signed(b, 4)
      expect(r).toBe(((sub ? a - b : a + b) + 16) % 16)
      expect(flags.V).toBe(s < -8 || s > 7 ? 1 : 0)
      expect(flags.C).toBe((sub ? a >= b : a + b > 15) ? 1 : 0)
      expect(flags.Z).toBe(r === 0 ? 1 : 0)
      expect(flags.N).toBe(r > 7 ? 1 : 0)
    }
  })
  it('prevody', () => {
    expect(N.parseNum('0xFF', 16)).toBe(255); expect(N.parseNum('0b101', 2)).toBe(5); expect(N.parseNum('1012', 2)).toBe(null)
    expect(N.parseNum('B1', 16)).toBe(177); expect(N.parseNum('0b1', 16)).toBe(177); expect(N.parseNum('0b', 16)).toBe(11); expect(N.parseNum('', 10)).toBe(null)
    expect(N.divSteps(13, 2).map(s => s.r).reverse().join('')).toBe('1101')
    for (const x of B.range(16)) expect(N.encode(N.signed(x, 4), 4)).toBe(x)
  })
})

describe('4-bitový procesor', () => {
  it('program 3 + 4 zo slajdov 33–45', () => {
    let s = C4.reset4()
    const acc: number[] = []
    for (let i = 0; i < 12; i++) { s = C4.step4(s).s; if (i % 3 === 2) acc.push(s.acc) }
    expect(acc).toEqual([3, 7, 7, 7]); expect(s.data).toEqual([3, 4, 7, 0]); expect(s.pc).toBe(3); expect(C4.halted4(s)).toBe(true)
    expect(C4.DEMO4.prog.map(w => B.toBin(w, 4))).toEqual(['0000', '0101', '1010', '1111'])
  })
})

describe('mikroprogramový procesor', () => {
  const runP = (i: number, patch: Record<number, number> = {}) => {
    const p = M.PROGRAMS[i], a = M.assemble(p.src)
    expect(a.errors).toEqual([])
    for (const [k, v] of Object.entries(patch)) a.mem[Number(k)] = v
    const r = M.runM(M.newM(a.mem, p.bx)); expect(r.error).toBeUndefined(); expect(r.done).toBe(true); return r.m
  }
  it('vzorové programy', () => {
    expect(runP(0).mem[21]).toBe(7)
    for (const n of [1, 3, 9]) expect(runP(1, { 20: n }).mem[21]).toBe(0)
    for (const n of [0, 7, 9, 10, 11, 200]) expect(runP(2, { 20: n }).mem[21], String(n)).toBe(n >= 10 ? 1 : 0)
  })
  it('počty taktov ako na slajdoch: JZ 5 alebo 6, STORE 6', () => {
    const count = (src: string, z: 0 | 1) => {
      let m = M.newM(M.assemble(src).mem); m = { ...m, flags: { ...m.flags, Z: z } }
      do m = M.step(m, M.MICRO).m; while (m.mpc !== 0)
      return m.t
    }
    expect(count('JZ 5', 0)).toBe(5); expect(count('JZ 5', 1)).toBe(6)
    expect(count('MOV 5, AX', 0)).toBe(6); expect(count('MOV AX, 5', 0)).toBe(7); expect(count('JMP 3', 0)).toBe(5)
  })
  it('skrat, prázdna zbernica a zlý kód hlásia chybu', () => {
    const r = (sig: M.Sig) => M.step(M.newM(), [{ code: '01', maddr: 0, sig, note: '' }]).fx.error
    expect(r({ RD2: 1, RDAX: 1, WR3: 1 })).toMatch(/Skrat/)
    expect(r({ WRAX: 1 })).toMatch(/nevysiela/)
    expect(r({ WR1: 1 })).toMatch(/MUX1/)
    expect(r({ 'MEMRD#': 0, 'MEMWR#': 0 })).toMatch(/naraz/)
    expect(M.step({ ...M.newM(), mpc: 3, ir: 15 << 8 }, M.MICRO).fx.error).toMatch(/Operačný kód/)
  })
  it('asembler hlási chyby', () => {
    expect(M.assemble('FOO').errors.length).toBe(1)
    expect(M.assemble('MOV AX, 99').errors.length).toBe(1)
    expect(M.assemble('JMP nikam').errors.length).toBe(1)
    expect(M.assemble('a: JMP a\na: JMP a').errors.length).toBe(1)
    expect(M.disasm(M.assemble('MOV 7, AX').mem[0])).toBe('MOV 7, AX')
  })
})

describe('linka MIPS', () => {
  const p = (s: string) => { const r = P.parseMips(s); expect(r.errors).toEqual([]); return r.prog }
  it('takty bez hazardov = k + n − 1', () => {
    expect(P.simulate(p('add $1,$2,$3\nadd $4,$5,$6\nadd $7,$8,$9'), 'none').cycles).toBe(7)
  })
  it('príklady hazardov P11 s. 16–22', () => {
    const src = 'add $1,$2,$3\nsub $4,$1,$5\nand $6,$1,$7'
    expect(P.simulate(p(src), 'none').events.filter(e => e.kind === 'stale').length).toBe(2)
    expect(P.simulate(p(src), 'stall').cycles).toBe(9)
    const f = P.simulate(p(src), 'fwd'); expect(f.cycles).toBe(7); expect(f.events.filter(e => e.kind === 'fwd').length).toBe(2)
    expect(P.insertNops(p('lw $2,0($1)\nadd $3,$2,$2\nsw $3,4($1)')).nops).toBe(4)
    expect(P.insertNops(p('lw $2,0($1)\nadd $3,$2,$4\nlw $5,4($1)\nadd $6,$5,$4')).nops).toBe(4)
    expect(P.insertNops(p('lw $2,0($1)\nlw $5,4($1)\nadd $3,$2,$4\nadd $6,$5,$4')).nops).toBe(1)
  })
  it('stall aj forwarding dávajú správny výsledok na náhodných programoch', () => {
    for (let k = 0; k < 300; k++) {
      const L: string[] = []
      const len = 4 + rnd(8)
      for (let i = 0; i < len; i++) {
        const r = () => '$' + (1 + rnd(5))
        const q = rnd(7)
        L.push(q < 3 ? `${['add', 'sub', 'or'][q]} ${r()}, ${r()}, ${r()}` : q === 3 ? `lw ${r()}, ${rnd(4) * 4}($0)` : q === 4 ? `sw ${r()}, ${rnd(4) * 4}($0)` : q === 5 ? `addi ${r()}, ${r()}, ${rnd(9)}` : `beq ${r()}, ${r()}, L`)
      }
      const prog = p(L.join('\n') + '\nL: add $6, $1, $2')
      const init = { regs: { 1: 5, 2: 5, 3: 2, 4: 9, 5: 1 }, mem: { 0: 5, 4: 7, 8: 2, 12: 5 } }
      const ref = P.sequential(prog, init)
      for (const mode of ['stall', 'fwd'] as const) {
        const s = P.simulate(prog, mode, init)
        expect(s.regs, L.join('\n')).toEqual(ref.regs); expect([...s.mem].sort()).toEqual([...ref.mem].sort())
      }
      if (!L.some(q => q.startsWith('beq'))) {
        const n = P.insertNops(prog), s = P.simulate(n.prog, 'none', init)
        expect(s.regs).toEqual(ref.regs); expect(s.events.length).toBe(0)
        expect(s.cycles).toBe(P.simulate(prog, 'stall', init).cycles)
      }
    }
  })
  it('chyby v programe', () => {
    expect(P.parseMips('add $1, $2').errors.length).toBe(1)
    expect(P.parseMips('beq $1, $2, X').errors.length).toBe(1)
    expect(P.parseMips('lw $1, $2').errors.length).toBe(1)
    expect(P.parseMips('mul $1, $2, $3').errors.length).toBe(1)
    expect(P.parseMips('add $99, $2, $3').errors.length).toBe(1)
  })
})

describe('adresovanie a zásobník', () => {
  it('EA', () => {
    const mem = B.range(32).map(i => (i * 7 + 3) % 32), c = { R: { R1: 8, RI: 3 }, pc: 5, mem }
    expect(A.resolve('imm', 6, c)).toMatchObject({ ea: null, val: 6, reads: 0 })
    expect(A.resolve('ind', 6, c)).toMatchObject({ ea: mem[6], val: mem[mem[6]], reads: 2 })
    expect(A.resolve('disp', 6, c).ea).toBe(14); expect(A.resolve('idx', 6, c).ea).toBe(9); expect(A.resolve('rel', 6, c).ea).toBe(11)
  })
  it('zásobník a arbiter', () => {
    let s: A.Stk = { sp: 32, mem: {} }
    s = A.push(A.push(s, 1), 2); expect(s.sp).toBe(30)
    const [t, v] = A.pop(s); expect(v).toBe(2); expect(t.sp).toBe(31)
    expect(A.arbitrate([true, true, false], 'fixed', 0)).toBe(0); expect(A.arbitrate([true, true, false], 'rr', 0)).toBe(1)
    expect(A.arbitrate([false, false], 'rr', 0)).toBe(-1)
  })
})
