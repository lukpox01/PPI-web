import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DRILLS } from '../src/data/drills'
import { OPEN, QUIZ } from '../src/data/quiz'
import { mdHtml, parseDoc, tex } from '../src/ui/md'
import { WIDGETS } from '../src/widgets'
import { NEPR, STT, walk } from '../src/widgets/fsm'
import { checkInstr, TASKS } from '../src/widgets/micro'
import { bestNops, legal } from '../src/widgets/sys'
import * as F from '../src/engine/fsm'
import * as M from '../src/engine/micro'
import * as P from '../src/engine/pipe'

const docs = Array.from({ length: 11 }, (_, i) => readFileSync(`materialy/okruhy/okruh-${String(i).padStart(2, '0')}.md`, 'utf8'))
const junk = /undefined|NaN|\[object|\\[a-z]{2,}|Infinity/

describe('generované úlohy', () => {
  for (const [id, d] of Object.entries(DRILLS)) it(`${id}: 400 zadaní má platné riešenie`, () => {
    for (let k = 0; k < 400; k++) {
      const t = d.gen()
      expect(t.fields.length).toBeGreaterThan(0)
      for (const f of t.fields) {
        expect(f.ok.a, `${id}: pole „${f.label}“ nemá vzor`).toBeTypeOf('string')
        expect(f.ok(f.ok.a!), `${id}: ${t.q}\nvzor ${f.ok.a}\n${t.sol}`).toBe(true)
        if (f.k === 'pick') { expect(f.opts).toContain(f.ok.a); expect(f.opts.filter(o => f.ok(o) === true)).toHaveLength(1); expect(new Set(f.opts).size).toBe(f.opts.length) }
        else for (const bad of ['', '999', 'zzz', '(', "a'+"]) { let r: unknown; try { r = f.ok(bad) } catch (e) { r = (e as Error).message; expect(e).toBeInstanceOf(Error) } expect(r === true && bad !== f.ok.a, `${id} prijalo „${bad}“`).toBe(false) }
      }
      for (const s of [t.q, t.sol, t.hint ?? '']) expect(mdHtml(s).replace(/<[^>]+>/g, ''), s).not.toMatch(junk)
    }
  })
  it('číselné odpovede stoja aj v zobrazenom riešení', () => {
    for (const [id, d] of Object.entries(DRILLS)) if (!['prevody', 'zapis', 'ea', 'budiace'].includes(id)) for (let k = 0; k < 150; k++) {
      const t = d.gen(), s = t.sol.replace(/−/g, '-').replace(/,(?=\d)/g, '.')
      for (const f of t.fields) if (f.k === 'text' && !f.ok.a!.includes(', ')) expect(s.includes(f.ok.a!) || s.includes(String(Number(f.ok.a))), `${id}: ${f.label} = ${f.ok.a}\n${t.sol}`).toBe(true)
    }
  })
})
describe('otázky a texty', () => {
  it('otázky patria k existujúcej časti a majú rôzne odpovede', () => {
    for (let o = 0; o <= 10; o++) {
      const n = parseDoc(docs[o]).sections.length
      expect(n).toBeGreaterThan(0)
      for (const q of QUIZ[o]) { expect(q.s).toBeLessThan(n); expect(new Set(q.a).size).toBe(q.a.length); expect(q.a.length).toBeGreaterThanOrEqual(3); expect(q.e.length).toBeGreaterThan(5) }
      const have = new Set([...QUIZ[o], ...(OPEN[o] ?? [])].map(q => q.s))
      expect([...have].length, `okruh ${o}: každá časť má otázku`).toBe(n)
      for (const q of OPEN[o] ?? []) { expect(q.s).toBeLessThan(n); expect(q.p.length).toBeGreaterThanOrEqual(3) }
    }
  })
  it('každý prvok a úloha z textov existuje a každý existujúci sa používa', () => {
    const w = new Set<string>(), d = new Set<string>()
    for (const s of docs) for (const m of s.matchAll(/<!-- (widget|drill):([\w-]+) -->/g)) (m[1] === 'widget' ? w : d).add(m[2])
    expect([...w].filter(x => !WIDGETS[x])).toEqual([]); expect([...d].filter(x => !DRILLS[x])).toEqual([])
    expect(Object.keys(WIDGETS).filter(x => !w.has(x))).toEqual([]); expect(Object.keys(DRILLS).filter(x => !d.has(x))).toEqual([])
  })
  it('texty sa vykreslia bez zvyškov značenia', () => {
    for (const s of [...docs, ...Object.values(QUIZ).flat().flatMap(q => [q.q, ...q.a, q.e]), ...Object.values(OPEN).flat().flatMap(q => [q.q, q.m, ...q.p])]) expect(mdHtml(s).replace(/<[^>]+>/g, '')).not.toMatch(junk)
    for (const f of readdirSync('materialy/okruhy')) expect(readFileSync(`materialy/okruhy/${f}`, 'utf8')).toMatch(/^# /)
  })
  it('registre MIPS nie sú matematika', () => {
    expect(mdHtml('add $3, $4, $5')).toContain('add $3, $4, $5'); expect(mdHtml('lw $2, 8($1)')).toContain('$2, 8($1)')
    expect(mdHtml('kód $2^n$')).toContain('<sup>n</sup>'.replace('n', '<i>n</i>')); expect(tex('a')).toContain('class="m"')
  })
})
describe('súbehy, P6 s. 19 až 21', () => {
  const perms = (n: number): number[][] => n === 1 ? [[0]] : perms(n - 1).flatMap(p => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]))
  const all = (A: { next: number[][]; codes: number[] }, k: number) => F.ASO.next.flatMap((r, s) => r.map((t, x) => ({ s, x, t }))).filter(q => q.t >= 0 && q.t !== q.s).map(q => ({ ...q, ends: perms(k).map(o => walk(A.next, A.codes, k, q.s, q.x, o).end) }))
  it('pôvodný kód má kritický súbeh pri 2 → 4 a 3 → 1', () => { const bad = all(F.ASO, 2).filter(q => q.ends.some(e => e !== q.t)).map(q => `${q.s + 1}→${q.t + 1}`); expect([...new Set(bad)].sort()).toEqual(['2→4', '3→1']) })
  it('nepriamy kód aj STT vždy skončia správne', () => { for (const A of [NEPR, STT]) for (const q of all(A, 3)) expect(q.ends.every(e => e === q.t), `${q.s + 1} → ${q.t + 1} pri ${q.x}: ${q.ends}`).toBe(true) })
  it('nepriamy kód nemá žiadny súbeh', () => { for (const q of all(NEPR, 3)) { const p = walk(NEPR.next, NEPR.codes, 3, q.s, q.x, [0, 1, 2]).path; let s = q.s; while (s !== q.t) { const n = NEPR.next[s][q.x], d = NEPR.codes[s] ^ NEPR.codes[n]; expect(d & (d - 1)).toBe(0); s = n } expect(p.length).toBeGreaterThan(1) } })
})
describe('vlastné inštrukcie', () => {
  const u = (...k: string[]) => Object.assign({}, ...k.map(x => M.UOPS[x].sig)), row = (sig: M.Sig, code: '10' | '01' | '11', maddr = 0, cond?: M.Cond) => ({ code, sig, maddr, cond, note: '' }) as M.MI
  const sub: M.Sig = { ALU: 'SUB', RDALU: 1, WRAX: 1, WRF: 1 }
  const S: Record<string, M.MI[]> = {
    load: [row(u('IR_TO_MAR'), '10'), row(u('MEM_RD'), '10'), row(u('MBR_TO_AX'), '01')], store: [row(u('IR_TO_MAR', 'AX_TO_MBR'), '10'), row(u('MEM_WR'), '01')],
    jmp: [row(u('IR_TO_PC'), '01')], sub: [row(sub, '01')], stsum: [row({ ...u('IR_TO_MAR'), ALU: 'ADD', RDALU: 1, WR2: 1 }, '10'), row(u('MEM_WR'), '01')],
    jz: [row({}, '11', 0, 'Z'), row(u('IR_TO_PC'), '01')], jnc: [row({}, '11', 10, 'C'), row({}, '01')],
    ind: [row(u('IR_TO_MAR'), '10'), row(u('MEM_RD'), '10'), row(u('MBR_TO_IR'), '10'), row({ ...u('IR_TO_MAR') }, '10'), row(u('MEM_RD'), '10'), row(u('MBR_TO_AX'), '01')],
  }
  for (const t of TASKS) it(`${t.name} sa dá zostaviť na uvádzaný počet taktov`, () => { const r = checkInstr(t, S[t.id]); expect(r.t).toBe(''); expect(r.ok).toBe(true); expect(r.clocks).toBe(t.best) })
  it('nesprávne riešenia neprejdú', () => { for (const t of TASKS) { expect(checkInstr(t, [row({}, '01')]).ok).toBe(false); expect(checkInstr(t, [row(u('MBR_TO_AX', 'AX_TO_MBR'), '01')]).ok).toBe(false) } })
})
it('preusporiadanie: P11 s. 18 klesne zo 4 NOP na 1', () => {
  const pr = P.parseMips('lw $2, 0($1)\nadd $3, $2, $4\nlw $5, 4($1)\nadd $6, $5, $4').prog
  expect(P.insertNops(pr).nops).toBe(4); expect(bestNops(pr)).toBe(1); expect(legal(pr, [0, 2, 1, 3])).toBe(true); expect(legal(pr, [1, 0, 2, 3])).toBe(false)
})
