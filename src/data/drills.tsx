import type { ReactNode } from 'react'
import * as B from '../engine/bool'
import * as F from '../engine/fsm'
import * as N from '../engine/num'
import * as P from '../engine/pipe'
import * as M from '../engine/micro'
import * as A from '../engine/addr'
import { eqNum, eqStr, pick, ref, rint, shuffle, type Check, type DrillDef, type Field, type Task } from '../ui/core'
import { KMap } from '../ui/svg'
import { V, numD, numK, randF, vec } from '../widgets/bool'
import { FsmTable } from '../widgets/fsm'

const bin = N.toBin, r = B.range
const txt = (label: string, ok: Check, ph?: string): Field => ({ k: 'text', label, ok, ph })
const opt = (label: string, opts: string[], a: string): Field => ({ k: 'pick', label, opts, ok: ref(a, v => v === a) })
/** číslo v danej sústave bez ohľadu na úvodné nuly a medzery */
const inBase = (n: number, b: 2 | 10 | 16) => ref(n.toString(b), v => { const q = N.parseNum(v, b); return q === null ? `To nie je zápis v sústave so základom ${b}.` : q === n })
const setEq = (a: number[]) => ref(a.join(', '), v => { const g = (v.match(/\d+/g) ?? []).map(Number); return new Set(g).size === a.length && a.every(q => g.includes(q)) })
/** výraz v zápise, ktorý sa dá napísať do poľa: súčet súčinov (dnf) alebo súčin súčtov (knf) */
const lit = (c: B.Cube, vars: string[], k: 'dnf' | 'knf') => vars.flatMap((x, i) => { const m = 1 << (vars.length - 1 - i); return c.mask & m ? [x + (!!(c.val & m) === (k === 'dnf') ? '' : "'")] : [] })
const asc = (cs: B.Cube[], vars: string[], k: 'dnf' | 'knf') => k === 'dnf' ? cs.map(c => lit(c, vars, k).join(' ') || '1').join(' + ') || '0' : cs.map(c => `(${lit(c, vars, k).join(' + ')})`).join('')
const neg = (l: string) => (l.endsWith("'") ? l.slice(0, -1) : `${l}'`)
const asc1 = (cs: B.Cube[], vars: string[], nor: boolean) => { const o = nor ? '↓' : '↑'; return cs.map(c => lit(c, vars, nor ? 'knf' : 'dnf')).map(l => (l.length > 1 ? `(${l.join(o)})` : neg(l[0]))).join(o) }
const cond = (...c: [boolean, string][]) => { for (const [ok, m] of c) if (!ok) return m; return true }
const lits = (cs: B.Cube[]) => cs.reduce((s, c) => s + B.literals(c), 0)
const Mp = (f: B.Tri[], cubes: B.Cube[] = []): ReactNode => <KMap small vars={V(B.nVars(f))} f={f} loops={cubes.map((cube, c) => ({ cube, c }))} />

function prevody(): Task {
  const v = rint(17, 250), k = rint(0, 5), f = N.group4(bin(v, 8)), w = r(8).filter(i => (v >> i) & 1).reverse().map(i => 2 ** i).join(' + ')
  const s = `$${v} = ${w}$, dvojkovo **${f}**, šestnástkovo **${N.hex(v, 2)}** (${bin(v >> 4, 4)} = ${N.hex(v >> 4)}, ${bin(v & 15, 4)} = ${N.hex(v & 15)}).`
  const Q: [string, 2 | 10 | 16][] = [[`Preveď ${f} (bin) do desiatkovej sústavy.`, 10], [`Preveď ${v} (dec) do dvojkovej sústavy.`, 2], [`Preveď ${f} (bin) do šestnástkovej sústavy.`, 16], [`Preveď ${N.hex(v)} (hex) do dvojkovej sústavy.`, 2], [`Preveď ${N.hex(v)} (hex) do desiatkovej sústavy.`, 10], [`Preveď ${v} (dec) do šestnástkovej sústavy.`, 16]]
  return { q: Q[k][0], fields: [txt('Výsledok', inBase(v, Q[k][1]))], sol: s, hint: k === 1 || k === 5 ? 'Deľ základom a zvyšky čítaj odspodu.' : 'Hex číslica zodpovedá presne štyrom bitom.' }
}
function doplnok(): Task {
  const w = pick([4, 5, 8]), x = -rint(1, 2 ** (w - 1)), e = N.encode(x, w)
  if (Math.random() < 0.5) return { q: `Zapíš číslo **−${-x}** v ${w}-bitovom doplnkovom kóde.`, fields: [txt(`${w} bitov`, ref(bin(e, w), v => { const t = v.replace(/\s/g, ''); return t.length !== w ? `Zapíš presne ${w} bitov.` : t === bin(e, w) }))], hint: 'Kladná hodnota, inverzia všetkých bitov, plus 1.', sol: `${bin(-x, w)} → inverzia ${bin(N.mask(w) + x, w)} → plus 1 → **${bin(e, w)}**` }
  return { q: `Aké číslo predstavuje ${bin(e, w)} v ${w}-bitovom doplnkovom kóde?`, fields: [txt('Desiatkovo', eqNum(x), 'napr. -5')], hint: `Najvyšší bit má váhu −${2 ** (w - 1)}.`, sol: `$-${2 ** (w - 1)} + ${e - 2 ** (w - 1)} = ${x}$` }
}
function priznaky(): Task {
  const sub = Math.random() < 0.4, a = rint(0, 15), b = rint(0, 15), { r: s, flags: f, bits } = N.addSub(a, b, sub, 4), k = ['Z', 'N', 'C', 'V'] as const
  return {
    q: `Štvorbitová ALU vykoná **${bin(a, 4)} ${sub ? '−' : '+'} ${bin(b, 4)}**. Urči výsledok a príznaky.${sub ? ' Odčíta sa ako $A + \\bar{B} + 1$, C je priamo prenos zo sčítačky.' : ''}`,
    fields: [txt('Výsledok (4 bity)', eqStr(bin(s, 4))), ...k.map(q => opt(q, ['0', '1'], String(f[q])))], hint: 'C hovorí o číslach bez znamienka, V o číslach so znamienkom.',
    sol: `${sub ? `${bin(a, 4)} + ${bin(15 - b, 4)} + 1` : `${bin(a, 4)} + ${bin(b, 4)}`} = ${f.C}${bin(s, 4)}, výsledok **${bin(s, 4)}**.\n\n- Z = ${f.Z}\n- N = ${f.N}, najvyšší bit výsledku\n- C = ${f.C}, prenos z najvyššieho bitu\n- V = ${f.V}: prenos do najvyššieho bitu je ${bits[3].cin}, z neho ${bits[3].cout}. So znamienkom: ${N.signed(a, 4)} ${sub ? '−' : '+'} (${N.signed(b, 4)}) = ${N.signed(a, 4) + (sub ? -1 : 1) * N.signed(b, 4)}, rozsah je −8 až 7.`,
  }
}
function zapis(): Task {
  const n = pick([3, 3, 4]), f = randF(n, 0.12), k = rint(0, 2), on = B.onSet(f), of = B.offSet(f), dc = B.dcSet(f), xs = dc.length ? ` a nedefinované body` : ''
  const sol = `$f = ${numD(f)} = ${numK(f)}$, vektor ${vec(f)}`
  const F0: Field[] = dc.length ? [txt('Nedefinované body', setEq(dc), 'napr. 0, 7')] : []
  if (k === 0) return { q: `Z mapy zapíš číselne body s hodnotou 1${xs}.`, view: <KMap small vars={V(n)} f={f} codes={false} />, fields: [txt('D(…)', setEq(on), 'napr. 1, 2, 5'), ...F0], sol, hint: 'Prvá premenná má najvyššiu váhu. Stĺpce mapy idú 00, 10, 11, 01.' }
  if (k === 1) return { q: `Funkcia ${n} premenných je $f = ${numD(f)}$. Zapíš ju pomocou núl, $f = K(…)$.`, fields: [txt('K(…)', setEq(of))], sol, hint: `Všetky body od 0 do ${2 ** n - 1}, ktoré nie sú v D ani medzi x.` }
  return { q: `Funkcia ${n} premenných je $f = ${numD(f)}$. Zapíš ju vektorovo.`, fields: [txt(`${2 ** n} znakov 0, 1, x`, ref(vec(f).slice(1, -1), v => { const t = v.replace(/[\s()]/g, '').toLowerCase(); return t.length !== 2 ** n ? `Vektor má mať ${2 ** n} znakov, máš ${t.length}.` : t === vec(f).slice(1, -1) }))], sol, hint: 'Prvý znak je hodnota v bode 0.' }
}
export const exprDnf = (f: B.Tri[], vars: string[]) => { const n = vars.length, m = B.mdnf(f)[0]; return ref(asc(m, vars, 'dnf'), v => { const a = B.parse(v, vars); return cond([B.isDnf(a), 'Zapíš výraz ako súčet súčinov (DNF).'], [B.matches(B.table(a, n), f), 'Výraz nezodpovedá mape.'], [B.letters(a) <= lits(m), `Sedí s mapou, ale dá sa kratšie: máš ${B.letters(a)} písmen, stačí ${lits(m)}.`]) }) }
function mdnf(): Task {
  const n = pick([3, 4, 4]), f = randF(n, 0.12), s = B.mdnf(f)
  return { q: 'Nájdi minimálnu DNF.', view: Mp(f), fields: [{ k: 'expr', label: '$f$ =', vars: V(n), ops: ["'", '+'], ok: exprDnf(f, V(n)) }], hint: 'Pokry jednotky čo najväčšími konfiguráciami. Nezabudni na okraje mapy a na x.', sol: s.map(c => `$f = ${B.dnfTex(c, V(n))}$`).join('\n\nalebo\n\n') }
}
function mknf(): Task {
  const n = pick([3, 4]), f = randF(n, 0.1), s = B.mknf(f), m = s[0]
  return { q: 'Nájdi minimálnu KNF.', view: Mp(f), fields: [{ k: 'expr', label: '$f$ =', vars: V(n), ops: ["'", '+', '(', ')'], ok: ref(asc(m, V(n), 'knf'), v => { const a = B.parse(v, V(n)); return cond([B.isKnf(a), 'Zapíš výraz ako súčin súčtov (KNF), súčty daj do zátvoriek.'], [B.matches(B.table(a, n), f), 'Výraz nezodpovedá mape.'], [B.letters(a) <= lits(m), `Sedí s mapou, ale dá sa kratšie: máš ${B.letters(a)} písmen, stačí ${lits(m)}.`]) }) }], hint: 'Pokry nuly. Premenná s hodnotou 0 ide do súčtu priamo, s hodnotou 1 negovaná.', sol: s.map(c => `$f = ${B.knfTex(c, V(n))}$`).join('\n\nalebo\n\n') }
}
function nand(): Task {
  const nor = Math.random() < 0.4, vars = ['a', 'b', 'c', 'd']
  let f: B.Tri[], cs: B.Cube[]
  do { f = B.range(16).map(() => rint(0, 1) as B.Tri); cs = nor ? B.mknf(f)[0] : B.mdnf(f)[0] } while (cs.length < 2 || cs.length > 3)
  const form = nor ? 'NOR/NOR' : 'NAND/NAND', op = nor ? 'nor' : 'nand'
  return { q: `Prepíš funkciu len pomocou členov ${nor ? 'NOR' : 'NAND'}. Negácie premenných sú k dispozícii.\n\n$f = ${nor ? B.knfTex(cs, vars) : B.dnfTex(cs, vars)}$`, fields: [{ k: 'expr', label: '$f$ =', vars, ops: ["'", nor ? '↓' : '↑', '(', ')'], ok: ref(asc1(cs, vars, nor), v => { const a = B.parse(v, vars); return cond([B.onlyOps(a, [op]) && a.t === op, `Použi len ${nor ? '↓' : '↑'}, zátvorky a negácie premenných.`], [B.matches(B.table(a, 4), f), 'Hodnoty nesedia. Skontroluj jednopísmenové členy, tie treba negovať.']) }) }], hint: `Celý výraz dvakrát zneguj a na jednu negáciu použi de Morgana.`, sol: `$f = ${B.formTex(form, cs, cs, vars)}$` }
}
function analyza(): Task {
  const vars = ['A', 'B', 'C'], ops: [string, string, (p: string, q: string) => string][] = [['AND', '\\cdot', (p, q) => `(${p})(${q})`], ['OR', '+', (p, q) => `((${p})+(${q}))`], ['XOR', '\\oplus', (p, q) => `((${p})^(${q}))`], ['NAND', '\\uparrow', (p, q) => `((${p})↑(${q}))`], ['NOR', '\\downarrow', (p, q) => `((${p})↓(${q}))`]]
  for (;;) {
    const [o1, o2, o3] = [pick(ops), pick(ops), pick(ops)], [x, y] = shuffle(vars), z = pick(vars.filter(q => q !== x)), w = vars.find(q => q !== x && q !== y)!
    const e1 = o1[2](x, y), e2 = o2[2](z, w), e = o3[2](e1, e2)
    if (z === w) continue
    const f = B.table(B.parse(e, vars), 3), on = B.onSet(f)
    if (on.length < 2 || on.length > 6) continue
    return { q: `Obvod má tri členy:\n\n- $Z_1 = ${x} ${o1[1]} ${y}$ (${o1[0]})\n- $Z_2 = ${z} ${o2[1]} ${w}$ (${o2[0]})\n- $F = Z_1 ${o3[1]} Z_2$ (${o3[0]})\n\nUrči funkciu číselne, $DE = A·4 + B·2 + C$.`, fields: [txt('F = D(…)', setEq(on), 'napr. 1, 4, 6'), { k: 'expr', label: '$F$ v tvare DNF =', vars, ops: ["'", '+'], ok: ref(asc(B.mdnf(f)[0], vars, 'dnf'), v => { const a = B.parse(v, vars); return cond([B.isDnf(a), 'Zapíš súčet súčinov.'], [B.matches(B.table(a, 3), f), 'Nezodpovedá obvodu.']) }) }], hint: 'Najprv si urob tabuľku Z₁ a Z₂ pre všetkých osem vstupov.', sol: `$F = D(${on.join(', ')}) = ${B.dnfTex(B.mdnf(f)[0], vars)}$` }
  }
}
function automat(): Task {
  const m = F.LIB[pick(['mealy4', 'moore4', 'kod', 'd101', 'd101p'])], w = r(6).map(() => rint(0, 1)), t = F.run(m, w), end = t[5].n, moore = m.type === 'moore'
  const outs = [...t.map(q => q.y), ...(moore ? [F.outOf(m, end, 0)] : [])].join('')
  return { q: `Automat ${moore ? 'Moore' : 'Mealy'} začína v stave 1. Na vstup príde slovo **${w.join('')}**. ${moore ? 'Zapíš výstup v každom stave vrátane začiatočného (7 znakov).' : 'Zapíš výstupné slovo (6 znakov).'}`, view: <FsmTable m={m} />, fields: [txt('Výstup', eqStr(outs)), txt('Konečný stav', eqStr(m.states[end]))], hint: 'V riadku aktuálneho stavu nájdi stĺpec vstupu. Hodnota v ňom je ďalší stav.', sol: `Stavy: ${[...t.map(q => m.states[q.s]), m.states[end]].join(' → ')}. Výstup: **${outs}**.` }
}
function inverz(): Task {
  const ff = pick(['JK', 'SR', 'T', 'JK', 'D'] as F.FF[]), tr = pick(['00', '01', '10', '11']), v = F.INV[ff][tr], nm = F.FF_INPUTS[ff]
  return { q: `Aké vstupy potrebuje **PO-${ff}**, aby nastal prechod **${tr[0]} → ${tr[1]}**?`, fields: nm.map((q, i) => opt(q, ['0', '1', 'x'], v[i] === 2 ? 'x' : String(v[i]))), hint: 'Vypíš všetky kombinácie vstupov, pri ktorých prechod nastane. Kde sa vstup líši, napíš x.', sol: `${nm.join(' ')} = **${v.map(q => (q === 2 ? 'x' : q)).join(' ')}**` }
}
function detektor(): Task {
  const pat = pick(['101', '110', '011', '111', '100', '010']), ov = Math.random() < 0.5
  // stav = najdlhší prefix vzoru
  const step = (s: number, c: string) => { let h = pat.slice(0, s) + c; if (s === 3 && !ov) h = c; for (let k = Math.min(3, h.length); k > 0; k--) if (h.endsWith(pat.slice(0, k)) && (k < 3 || s >= 2)) return k; return 0 }
  const nm = ['1', '2', '3', '4'], s = rint(1, 3), a = step(s, '0'), b = step(s, '1')
  return { q: `Navrhuješ detektor trojice **${pat}** ako automat Moore, ${ov ? '**s prekrývaním**' : '**bez prekrývania**'}. Stavy: 1 = nič, 2 = mám „${pat[0]}“, 3 = mám „${pat.slice(0, 2)}“, 4 = mám „${pat}“. Kam vedú hrany zo stavu **${nm[s]}**?`, fields: [opt('pri x = 0', nm, nm[a]), opt('pri x = 1', nm, nm[b])], hint: 'Pripíš nový bit a hľadaj najdlhší koniec, ktorým sa vzor začína.', sol: `Pri 0 do stavu **${nm[a]}**, pri 1 do stavu **${nm[b]}**.${s === 3 ? (ov ? ' Koniec nájdenej trojice môže byť začiatkom ďalšej.' : ' Bez prekrývania sa po nájdení začína odznova, ráta sa len nový bit.') : ''}` }
}
function kodovanie(): Task {
  if (Math.random() < 0.4) { const n = pick([3, 5, 6, 7, 9, 12, 16, 17, 20, 33]), k = F.bitsFor(n); return { q: `Automat má ${n} stavov. Koľko stavových premenných najmenej potrebuje a koľko kódov ostane nevyužitých?`, fields: [txt('k', eqNum(k)), txt('nevyužité kódy', eqNum(2 ** k - n))], hint: 'Hľadaj najmenšie $k$, pre ktoré $2^k ≥ |S|$.', sol: `$2^${k} = ${2 ** k} ≥ ${n}$, teda $k = ${k}$ a ostane ${2 ** k - n}.` } }
  const m = F.LIB[pick(['synt', 'd101', 'mealy4', 'd101p'])], cd = shuffle([0, 1, 2, 3]), rq = F.adjacency(m), s = rq.filter(q => F.adjacent(cd, q))
  return { q: `Stavy sú zakódované 1 = ${bin(cd[0], 2)}, 2 = ${bin(cd[1], 2)}, 3 = ${bin(cd[2], 2)}, 4 = ${bin(cd[3], 2)}. Požiadavky na susednosť sú ${rq.map(q => `(${q.a + 1}, ${q.b + 1})`).join(', ')}. Koľko z nich kód splní?`, view: <FsmTable m={m} />, fields: [txt('Počet', eqNum(s.length))], hint: 'Susedné kódy sa líšia práve v jednom bite.', sol: `Splnené: ${s.map(q => `(${q.a + 1}, ${q.b + 1})`).join(', ') || 'žiadna'}, teda **${s.length}**.` }
}
function budiace(): Task {
  const m = F.LIB[pick(['synt', 'd101', 'd101p', 'moore4', 'kod'])], ff = pick(['D', 'JK', 'JK', 'T'] as F.FF[]), cd = F.bestCode(m), sy = F.synth(m, cd, 2, ff), fn = pick(sy.ff), i = Number(fn.name.slice(-1)) - 1
  const nm = fn.name.replace(/(\d)$/, '_$1')
  if (!fn.cover.length || !fn.cover[0].mask) return budiace()
  return { q: `Navrhuješ obvod s **PO-${ff}**. Odvoď minimálnu DNF pre vstup $${nm}$.`, view: <><FsmTable m={m} codes={cd} k={2} /><div className="maps"><KMap small name={`Z${i + 1}`} vars={sy.vars} f={sy.Z[i].f} nRow={2} codes={false} /></div></>, fields: [{ k: 'expr', label: `$${nm}$ =`, vars: sy.vars, ops: ["'", '+'], ok: exprDnf(fn.f, sy.vars) }], hint: ff === 'D' ? 'Pri PO-D platí $D_i = Z_i$.' : `V každom políčku porovnaj starú hodnotu $z_${i + 1}$ (z riadka) s novou $Z_${i + 1}$ a použi inverznú funkciu PO-${ff}.`, sol: `Mapa ${fn.name} po riadkoch 00, 01, 11, 10: ${[0, 1, 3, 2].map(q => [0, 1].map(x => fn.f[q * 2 + x]).map(v => (v === 2 ? 'x' : v)).join('')).join(' / ')}.\n\n$${nm} = ${B.dnfTex(fn.cover, sy.vars)}$` }
}
function synchronizacia(): Task {
  const p1 = rint(2, 5), p2 = p1 + rint(1, 4), k1 = rint(2, 5), k2 = k1 + rint(3, 12), E = p2 + k2
  return { q: `$P_{min} = ${p1}$ ns, $P_{max} = ${p2}$ ns, $K_{min} = ${k1}$ ns, $K_{max} = ${k2}$ ns. Urči najkratšiu periódu, najvyššiu frekvenciu a najväčšiu šírku impulzu.`, fields: [txt('E (ns)', eqNum(E)), txt('f (MHz)', ref((1000 / E).toFixed(1), v => Math.abs(Number(v.replace(',', '.')) - 1000 / E) < 0.06), 'na jedno desatinné miesto'), txt('Š najviac (ns)', eqNum(p1 + k1))], hint: 'Perióda závisí od najdlhších oneskorení, šírka impulzu od najkratších.', sol: `$E = P_{max} + K_{max} = ${p2} + ${k2} = ${E}$ ns, $f = 1/E = ${(1000 / E).toFixed(1).replace('.', ',')}$ MHz, $Š ≤ P_{min} + K_{min} = ${p1 + k1}$ ns` }
}
function stabil(): Task {
  const X = pick([...F.FUND.map(f => ({ ...f, mi: 1 })), { name: '', next: F.ASO.next, mi: 2 }]), nx = 1 << X.mi, st = X.next.flatMap((q, s) => r(nx).filter(x => q[x] === s).map(x => [s, x])), f = F.fundamental(X.next, X.mi)
  const cols = B.colOrder(X.mi), tb = `| stav | ${cols.map(c => bin(c, X.mi)).join(' | ')} |\n|---|${cols.map(() => '---').join('|')}|\n${X.next.map((q, s) => `| ${s + 1} | ${cols.map(c => (q[c] < 0 ? 'x' : q[c] + 1)).join(' | ')} |`).join('\n')}`
  return { q: `V tabuľke je nasledujúci stav, stĺpce sú vstupy.\n\n${tb}\n\nKoľko je v nej stabilných stavov (krúžkov) a aký je automat?`, fields: [txt('počet krúžkov', eqNum(st.length)), opt('Automat', ['fundamentálny, r = 1', 'fundamentálny, r = 2', 'nie je fundamentálny'], f.ok ? `fundamentálny, r = ${f.r}` : 'nie je fundamentálny')], hint: 'Krúžok je tam, kde sa číslo v políčku rovná číslu riadka.', sol: `Krúžky: ${st.map(([s, x]) => `stav ${s + 1} pri ${bin(x, X.mi)}`).join(', ')}, spolu **${st.length}**. ${f.ok ? `Je fundamentálny, **r = ${f.r}**.` : 'Nie je fundamentálny.'} ${f.why}` }
}
/** Konsenzus dvoch súčinov, ak existuje. */
const consensus = (a: B.Cube, b: B.Cube): B.Cube | null => { const d = (a.val ^ b.val) & a.mask & b.mask; if (B.popcount(d) !== 1) return null; const m = (a.mask | b.mask) & ~d; return { mask: m, val: (a.val | b.val) & m } }
function hazard(): Task {
  for (;;) {
    const f = randF(3), c = B.mdnf(f)[0]
    if (c.length !== 2) continue
    const k = consensus(c[0], c[1]), v = V(3)
    if (!k || c.some(q => (k.mask & q.mask) === q.mask && (k.val & q.mask) === q.val)) { if (Math.random() < 0.85) continue; return { q: `Má obvod $f = ${B.dnfTex(c, v)}$ statický hazard?`, view: Mp(f, c), fields: [opt('', ['má hazard', 'nemá hazard'], 'nemá hazard')], sol: 'Nemá. Každé dve susedné jednotky pokrýva spoločná konfigurácia.', hint: 'Hľadaj susedné jednotky v rôznych konfiguráciách.' } }
    return { q: `Obvod $f = ${B.dnfTex(c, v)}$ má statický hazard. Ktorý súčin treba doplniť, aby bola forma bezhazardná?`, view: Mp(f, c), fields: [{ k: 'expr', label: 'Doplnený súčin', vars: v, ops: ["'"], ok: ref(asc([k], v, 'dnf'), s => { const a = B.parse(s, v); const q = B.isDnf(a) && a.t !== 'or' ? B.dnfCubes(a, 3)[0] : null; return !q ? 'Zapíš jediný súčin.' : q.mask === k.mask && q.val === k.val }) }], hint: 'Je to spoločná konfigurácia pre dve susedné jednotky, ktoré dnes patria do rôznych skupín (konsenzus).', sol: `Dopĺňa sa $${B.productTex(k, v)}$, teda $f = ${B.dnfTex([...c, k], v)}$.` }
  }
}
function mux(): Task {
  const f = randF(3), D = r(4).map(i => (f[2 * i] === f[2 * i + 1] ? String(f[2 * i]) : f[2 * i + 1] ? '$x_3$' : '$\\bar{x_3}$')), O = ['0', '1', '$x_3$', '$\\bar{x_3}$']
  return { q: `Realizuj $f(x_1, x_2, x_3) = ${numD(f)}$ multiplexorom 4 → 1. Na adrese sú $A_1 = x_1$, $A_0 = x_2$. Čo privedieš na údajové vstupy?`, fields: D.map((d, i) => opt(`$D_${i}$`, O, d)), hint: 'Vstup $D_i$ zodpovedá dvojici bodov $2i$ a $2i + 1$, ktoré sa líšia len v $x_3$.', sol: r(4).map(i => `- $D_${i}$: body ${2 * i} a ${2 * i + 1} majú hodnoty ${f[2 * i]}, ${f[2 * i + 1]}, teda **${D[i]}**`).join('\n') }
}
function instrukcia(): Task {
  const op = pick(['LDA', 'ADD', 'STA', 'JMP']), a = rint(0, 3), oc = bin(['LDA', 'ADD', 'STA', 'JMP'].indexOf(op), 2), w = oc + bin(a, 2), k = rint(0, 2)
  if (k === 0) return { q: `Zakóduj inštrukciu **${op} ${a}** pre 4-bitový procesor (OC 2 bity, ADR 2 bity).`, fields: [txt('4 bity', eqStr(w))], hint: 'LDA 00, ADD 01, STA 10, JMP 11.', sol: `OC = ${oc}, ADR = ${bin(a, 2)}, teda **${w}**` }
  if (k === 1) return { q: `V IR je **${w}**. Aká je to inštrukcia?`, fields: [opt('Operácia', ['LDA', 'ADD', 'STA', 'JMP'], op), txt('Adresa (dec)', eqNum(a))], sol: `${op} ${a}`, hint: 'Prvé dva bity sú operačný kód.' }
  const acc = rint(0, 15), m = r(4).map(() => rint(0, 15)), pc = rint(0, 3), n = { acc: op === 'LDA' ? m[a] : op === 'ADD' ? (acc + m[a]) & 15 : acc, pc: op === 'JMP' ? a : (pc + 1) & 3, ma: op === 'STA' ? acc : m[a] }
  return { q: `ACC = ${acc}, PC = ${pc}, pamäť údajov [${m.join(', ')}]. Vykoná sa **${op} ${a}**. Aký je stav po inštrukcii? Procesor je štvorbitový, PC dvojbitový.`, fields: [txt('ACC', eqNum(n.acc)), txt('PC', eqNum(n.pc)), txt(`M[${a}]`, eqNum(n.ma))], hint: 'Výsledky sú modulo 16, PC modulo 4.', sol: `ACC = ${n.acc}, PC = ${n.pc}, M[${a}] = ${n.ma}` }
}
const SL = ['MUX1 = 0', 'MUX1 = 1', 'WR1', 'WR2', 'RD2', 'WR3', 'MUX2 = 0', 'MUX2 = 1', 'WR4', 'WRAX', 'RDAX', 'RDALU', 'WRF', 'MEMRD# = 0', 'MEMWR# = 0']
const sigNames = (s: M.Sig) => Object.entries(s).filter(([k]) => k !== 'ALU').map(([k, v]) => (k.startsWith('MUX') || k.endsWith('#') ? `${k} = ${v}` : k))
function signaly(): Task {
  const u = M.UOPS[pick(Object.keys(M.UOPS))], a = sigNames(u.sig), ops = shuffle([...a, ...shuffle(SL.filter(q => !a.includes(q))).slice(0, 6 - a.length)])
  return { q: `Ktoré riadiace signály vyvolajú mikrooperáciu **${u.rtl}**?${u.sig.ALU ? ' (Operácia ALU = ADD je už nastavená.)' : ''} Pri každom signáli rozhodni, či je aktívny.`, fields: ops.map(o => opt(o, ['áno', 'nie'], a.includes(o) ? 'áno' : 'nie')), hint: 'Kto vysiela na zbernicu, dostane RD. Kto prijíma, dostane WR. Multiplexor len tam, kde za ním niekto zapisuje. 1 = MAR, 2 = MBR, 3 = IR, 4 = PC.', sol: `Aktívne: **${a.join(', ')}**${u.sig.ALU ? ', ALU = ADD' : ''}` }
}
function takty(): Task {
  const k = rint(0, 2)
  if (k === 0) { const w = rint(1, 5), t = pick([10, 20, 25, 50]); return { q: `Čítanie zo zbernice trvá bez čakania 2 takty, takt trvá ${t} ns. Pamäť si vyžiada ${w} čakacích taktov. Koľko taktov a koľko ns trvá čítanie?`.replace('1 čakacích taktov', '1 čakací takt').replace(/([2-4]) čakacích taktov/, '$1 čakacie takty'), fields: [txt('takty', eqNum(2 + w)), txt('čas (ns)', eqNum((2 + w) * t))], sol: `$2 + ${w} = ${2 + w}$ taktov, $${2 + w} · ${t} = ${(2 + w) * t}$ ns` } }
  if (k === 1) { const o: [string, number, string][] = [['MOV AX, ADDR', 7, '3 výber + 1 dekódovanie + 3 vykonanie'], ['MOV ADDR, AX', 6, '3 + 1 + 2'], ['ADD AX, BX', 5, '3 + 1 + 1'], ['JMP ADDR', 5, '3 + 1 + 1'], ['JZ ADDR pri Z = 0', 5, '3 + 1 + testovacia'], ['JZ ADDR pri Z = 1', 6, '3 + 1 + testovacia + IR_TO_PC']], q = pick(o); return { q: `Koľko taktov trvá inštrukcia **${q[0]}** v mikroprogramovom procesore z P9 (vrátane výberu a dekódovania)?`, fields: [txt('takty', eqNum(q[1]))], hint: 'Výber má tri mikroinštrukcie, dekódovanie jednu.', sol: `**${q[1]}** (${q[2]})` } }
  const t = pick([20, 25, 40]), acc = rint(2, 6) * t + pick([0, 5, 10]), w = Math.max(0, Math.ceil(acc / t) - 1)
  return { q: `Takt trvá ${t} ns. Od konca T1 musí údaj prísť najneskôr na konci T2, inak treba čakacie takty. Pamäť potrebuje na údaj ${acc} ns od konca T1. Koľko taktov Tw procesor vloží?`, fields: [txt('Tw', eqNum(w))], hint: 'Celkový čas zaokrúhli nahor na celé takty a jeden z nich je T2.', sol: `⌈${acc} / ${t}⌉ = ${Math.ceil(acc / t)} taktov, z toho jeden je T2, teda **${w}** × Tw` }
}
function ea(): Task {
  const md = pick(A.MODES.filter(q => q.id !== 'reg')), n = rint(1, 9), R1 = rint(2, 12), RI = rint(1, 6), pc = rint(3, 12), mem = r(24).map(() => rint(0, 23)), e = A.resolve(md.id, n, { R: { R1, RI }, pc, mem })
  return { q: `R1 = ${R1}, RI = ${RI}, PC = ${pc}. Vykoná sa **${md.ex(n)}** (${md.name} adresovanie). Čo bude v AX?\n\n| adresa | ${r(12).join(' | ')} |\n|---|${r(12).map(() => '---').join('|')}|\n| obsah | ${mem.slice(0, 12).join(' | ')} |\n\n| adresa | ${r(12).map(i => i + 12).join(' | ')} |\n|---|${r(12).map(() => '---').join('|')}|\n| obsah | ${mem.slice(12).join(' | ')} |`, fields: [...(e.ea === null ? [] : [txt('EA', eqNum(e.ea))]), txt('AX', eqNum(e.val)), txt('počet čítaní operandu', eqNum(e.reads))], hint: md.formula, sol: e.steps.map(s => `- ${s}`).join('\n') + `\n- čítaní pamäte: ${e.reads}` }
}
function zasobnik(): Task {
  let s: A.Stk = { sp: pick([32, 64, 100]), mem: {} }; const sp0 = s.sp, L: string[] = []; let top = 0
  for (let i = 0; i < rint(4, 6); i++) { if (s.sp < sp0 && Math.random() < 0.4) { const [t, v] = A.pop(s); s = t; L.push('POP AX'); top = v } else { const v = rint(1, 30); s = A.push(s, v); L.push(`PUSH ${v}`) } }
  L.push('POP AX'); if (s.sp === sp0) { s = A.push(s, 9); L.splice(-1, 0, 'PUSH 9') } const [t, v] = A.pop(s); void top
  return { q: `SP = ${sp0}, zásobník rastie k nižším adresám. Vykoná sa:\n\n${L.join(', ')}\n\nAký je SP a čo je v AX na konci?`, fields: [txt('SP', eqNum(t.sp)), txt('AX', eqNum(v))], hint: 'PUSH: SP klesne o 1 a zapíše sa. POP: prečíta sa a SP stúpne o 1.', sol: `SP = **${t.sp}**, AX = **${v}**. PUSH bolo ${L.filter(q => q[1] === 'U').length}, POP ${L.filter(q => q[1] === 'O').length}.` }
}
function zrychlenie(): Task {
  const k = pick([4, 5, 5, 6, 7]), n = pick([4, 10, 20, 50, 100]), a = n * k, b = k + n - 1
  if (Math.random() < 0.3) { const t = r(5).map(() => rint(8, 30) * 10), m = Math.max(...t); return { q: `Fázy linky trvajú ${t.join(', ')} ps, register medzi fázami pridá 20 ps. Aký je najkratší takt a za aký čas prejde linkou jedna inštrukcia?`, fields: [txt('takt (ps)', eqNum(m + 20)), txt('jedna inštrukcia (ps)', eqNum(5 * (m + 20)))], hint: 'Takt určí najpomalšia fáza.', sol: `${m} + 20 = **${m + 20} ps**, 5 · ${m + 20} = **${5 * (m + 20)} ps**` } }
  return { q: `Program má ${n} inštrukcií, linka ${k} fáz a hazardy nenastanú. Koľko taktov trvá bez linky, s linkou a aké je zrýchlenie?`, fields: [txt('bez linky', eqNum(a)), txt('s linkou', eqNum(b)), txt('zrýchlenie S', ref((a / b).toFixed(2), v => Math.abs(Number(v.replace(',', '.')) - a / b) < 0.011), 'na 2 desatinné miesta')], hint: 'Prvá inštrukcia trvá $k$ taktov, každá ďalšia pridá jeden.', sol: `$n·k = ${a}$, $k + n - 1 = ${b}$, $S = ${a}/${b} = ${(a / b).toFixed(2).replace('.', ',')}$` }
}
function nop(): Task {
  for (;;) {
    const L = r(4).map(() => { const g = () => `$${rint(1, 6)}`, o = pick(['add', 'sub', 'or', 'lw', 'sw']); return o === 'lw' || o === 'sw' ? `${o} ${g()}, ${rint(0, 3) * 4}(${g()})` : `${o} ${g()}, ${g()}, ${g()}` }), pr = P.parseMips(L.join('\n')).prog, x = P.insertNops(pr)
    if (x.nops < 1 || x.nops > 5) continue
    return { q: 'Linka má päť fáz a nemá obchádzanie. Koľko inštrukcií NOP treba vložiť a koľko taktov program potrvá?', view: <pre className="code">{L.join('\n')}</pre>, fields: [txt('počet NOP', eqNum(x.nops)), txt('takty spolu', eqNum(4 + 4 + x.nops))], hint: 'Medzi zápisom a čítaním toho istého registra musia byť aspoň dve inštrukcie. $0 sa nepočíta.', sol: `\`\`\`\n${x.prog.map(i => i.text).join('\n')}\n\`\`\`\n\nNOP: **${x.nops}**. Takty: $5 + (${4 + x.nops} - 1) = ${8 + x.nops}$` }
  }
}
function warp(): Task {
  if (Math.random() < 0.5) { const t = rint(3, 60) * 16 + rint(1, 15), w = Math.ceil(t / 32); return { q: `Na GPU treba spustiť ${t} vlákien. Koľko warpov po 32 vlákien vznikne a koľko vlákien má posledný?`, fields: [txt('warpy', eqNum(w)), txt('vlákien v poslednom', eqNum(t - (w - 1) * 32))], hint: 'Deľ 32 a zaokrúhli nahor.', sol: `⌈${t} / 32⌉ = **${w}**, v poslednom ${t} − ${w - 1} · 32 = **${t - (w - 1) * 32}**` } }
  const a = rint(1, 7) * 4, x = rint(2, 6), y = rint(2, 6)
  return { q: `Warp má 32 vlákien. Vetvu IF (${x} inštrukcií) vykoná ${a} vlákien, vetvu ELSE (${y} inštrukcií) ostatné. Koľko krokov vetvenie trvá a aké je využitie ALU v percentách?`, fields: [txt('kroky', eqNum(x + y)), txt('využitie (%)', ref(((100 * (a * x + (32 - a) * y)) / (32 * (x + y))).toFixed(1), v => Math.abs(Number(v.replace(',', '.').replace('%', '')) - (100 * (a * x + (32 - a) * y)) / (32 * (x + y))) < 0.6))], hint: 'Vetvy idú po sebe. Užitočná práca je súčet vlákna × inštrukcie v každej vetve.', sol: `$${x} + ${y} = ${x + y}$ krokov. Využitie $(${a}·${x} + ${32 - a}·${y}) / (32·${x + y}) = ${((100 * (a * x + (32 - a) * y)) / (32 * (x + y))).toFixed(1).replace('.', ',')}$ %` }
}
const D = (id: string, title: string, gen: () => Task): DrillDef => ({ id, title, gen })
export const DRILLS: Record<string, DrillDef> = Object.fromEntries([
  D('prevody', 'Precvič si prevody', prevody), D('doplnok', 'Precvič si doplnkový kód', doplnok), D('priznaky', 'Precvič si príznaky', priznaky), D('zapis', 'Precvič si zápisy funkcie', zapis), D('mdnf', 'Precvič si MDNF', mdnf), D('mknf', 'Precvič si MKNF', mknf), D('nand', 'Precvič si prevod na NAND a NOR', nand), D('analyza', 'Precvič si analýzu obvodu', analyza),
  D('automat', 'Precvič si reakciu automatu', automat), D('inverz', 'Precvič si inverznú funkciu', inverz), D('detektor', 'Precvič si návrh detektora', detektor), D('kodovanie', 'Precvič si kódovanie stavov', kodovanie), D('budiace', 'Precvič si budiace funkcie', budiace), D('synchronizacia', 'Precvič si časovanie', synchronizacia), D('stabil', 'Precvič si stabilné stavy a rád', stabil), D('hazard', 'Precvič si odstránenie hazardu', hazard), D('mux', 'Precvič si funkciu v multiplexore', mux),
  D('instrukcia', 'Precvič si inštrukcie', instrukcia), D('signaly', 'Precvič si riadiace signály', signaly), D('takty', 'Precvič si počítanie taktov', takty), D('ea', 'Precvič si efektívnu adresu', ea), D('zasobnik', 'Precvič si zásobník', zasobnik), D('zrychlenie', 'Precvič si zrýchlenie linky', zrychlenie), D('nop', 'Precvič si vkladanie NOP', nop), D('warp', 'Precvič si warpy', warp),
].map(d => [d.id, d]))
