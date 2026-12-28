// Okruh 2 a skupinová minimalizácia z okruhu 3
import { useMemo, useState, type ReactNode } from 'react'
import * as B from '../engine/bool'
import { Bits, Btn, complete, cx, ExprInput, Fig, Lamp, Note, Pick, rint, Scroll, Seg } from '../ui/core'
import { I, T } from '../ui/md'
import { Dot, G, KMap, LoopKey, Svg, Tx, W } from '../ui/svg'

export const V = (n: number) => B.range(n).map(i => `x${i + 1}`)
export const fromD = (n: number, on: number[], dc: number[] = []): B.Tri[] => B.range(1 << n).map(i => (on.includes(i) ? 1 : dc.includes(i) ? 2 : 0))
export const numD = (f: B.Tri[]) => `D(${B.onSet(f).join(', ') || '∅'}${B.dcSet(f).length ? `; \\{${B.dcSet(f).join(', ')}\\}` : ''})`
export const numK = (f: B.Tri[]) => `K(${B.offSet(f).join(', ') || '∅'}${B.dcSet(f).length ? `; \\{${B.dcSet(f).join(', ')}\\}` : ''})`
export const vec = (f: B.Tri[]) => `(${f.map(v => (v === 2 ? 'x' : v)).join('')})`
export const randF = (n: number, dc = 0): B.Tri[] => { for (;;) { const f = B.range(1 << n).map(() => (Math.random() < dc ? 2 : rint(0, 1)) as B.Tri); const o = B.onSet(f).length, z = B.offSet(f).length; if (o > 1 && z > 1) { const m = B.mdnf(f)[0]; if (m.length > 1 || B.literals(m[0]) > 1) return f } } }

const PRE: { t: string; n: number; f: B.Tri[] }[] = [
  { t: 'majorita (P2)', n: 3, f: fromD(3, [3, 5, 6, 7]) }, { t: 'majorita, 000 a 111 nenastanú (P2)', n: 3, f: fromD(3, [3, 5, 6], [0, 7]) }, { t: 'dve rovnocenné MDNF (P2)', n: 3, f: fromD(3, [0, 1, 3, 4, 6, 7]) },
  { t: 'príklad zo syntézy (P3)', n: 4, f: fromD(4, [0, 1, 3, 6, 7, 11, 14, 15]) }, { t: 'XOR', n: 2, f: [0, 1, 1, 0] }, { t: 'nepárna parita', n: 4, f: B.range(16).map(d => (B.popcount(d) % 2) as B.Tri) },
]
function Workbench() {
  const [n, setN] = useState(3), [f, setF] = useState<B.Tri[]>(PRE[0].f), [ex, setEx] = useState(''), [tab, setTab] = useState<'dnf' | 'knf'>('dnf'), [sol, setSol] = useState(0)
  const vars = V(n), d = useMemo(() => B.mdnf(f), [f]), k = useMemo(() => B.mknf(f), [f])
  const cur = tab === 'dnf' ? d : k, s = cur[Math.min(sol, cur.length - 1)]
  const load = (m: number, g: B.Tri[]) => { setN(m); setF(g); setSol(0) }
  const min = (g: B.Tri[], on: boolean) => { const L = (on ? B.onSet(g) : B.offSet(g)).map(v => ({ mask: (1 << n) - 1, val: v })); return on ? B.dnfTex(L, vars) : B.knfTex(L, vars) }
  let bad = false; try { if (ex.trim()) B.parse(ex, vars) } catch { bad = true }
  return <Fig wide id="workbench" title="Prevodník B-funkcie" how="Klikni na políčko: 0 → 1 → x. Všetky ostatné zápisy sa prepočítajú.">
    <div className="row"><Seg label="Počet premenných" value={n} onChange={m => load(m, B.range(1 << m).map(() => 0))} opts={[2, 3, 4, 5].map(v => ({ v, t: `${v} premenné`.replace('5 premenné', '5 premenných') }))} />
      <Pick label="Príklad" value={PRE.findIndex(p => p.f.join() === f.join())} onChange={i => i >= 0 && load(PRE[i].n, PRE[i].f)} opts={[{ v: -1, t: 'vlastná funkcia' }, ...PRE.map((p, i) => ({ v: i, t: p.t }))]} /></div>
    <div className="two">
      <KMap vars={vars} f={f} loops={s.map((cube, c) => ({ cube, c }))} onCell={de => { setF(f.map((v, i) => (i === de ? ((v + 1) % 3) as B.Tri : v))); setSol(0) }} />
      <div className="stack">
        <Seg label="Forma" value={tab} onChange={v => { setTab(v); setSol(0) }} opts={[{ v: 'dnf', t: 'MDNF, pokry 1' }, { v: 'knf', t: 'MKNF, pokry 0' }]} />
        <p className="big"><T s={`f = ${tab === 'dnf' ? B.dnfTex(s, vars) : B.knfTex(s, vars)}`} /></p>
        <ul className="terms">{s.map((c, i) => <li key={i}><LoopKey c={i} /><T s={tab === 'dnf' ? B.productTex(c, vars) : B.sumTex(c, vars)} /><span className="muted">{B.cubeCells(c, n).length} políčok, rád {B.literals(c)}</span></li>)}</ul>
        {cur.length > 1 && <Btn onClick={() => setSol((sol + 1) % cur.length)}>Iné rovnocenné riešenie ({Math.min(sol, cur.length - 1) + 1} z {cur.length})</Btn>}
      </div>
    </div>
    <dl className="defs"><dt>jednotky</dt><dd><T s={`f = ${numD(f)}`} /></dd><dt>nuly</dt><dd><T s={`f = ${numK(f)}`} /></dd><dt>vektor</dt><dd className="mono">{vec(f)}</dd>
      {n < 5 && <><dt>ÚDNF</dt><dd><T s={min(f, true)} /></dd><dt>ÚKNF</dt><dd><T s={min(f, false)} /></dd></>}</dl>
    <details><summary>Načítať funkciu z výrazu</summary><ExprInput vars={vars} value={ex} onChange={setEx} label="$f$ =" /><div className="row"><Btn disabled={bad || !ex.trim()} onClick={() => load(n, B.table(B.parse(ex, vars), n))}>Vykresliť mapu</Btn></div></details>
  </Fig>
}

/* ---------- algebra ---------- */
const RULES = ['distributívnosť', 'de Morgan', 'dvojitá negácia', 'komplement', 'agresívnosť', 'neutrálnosť', 'spojovanie', 'absorpcia', 'absorpcia negácie', 'konsenzus', 'opakovanie']
const PROOFS: { t: string; steps: [string, string][] }[] = [
  { t: 'P2 s. 28', steps: [['x y + \\bar{x} y \\bar{z} + y z', ''], ['y (x + \\bar{x} \\bar{z} + z)', 'distributívnosť'], ['y (x + \\bar{z} + z)', 'absorpcia negácie'], ['y (x + 1)', 'komplement'], ['y · 1', 'agresívnosť'], ['y', 'neutrálnosť']] },
  { t: 'Z DNF na NAND', steps: [['a b + c d', ''], ['\\overline{\\overline{a b + c d}}', 'dvojitá negácia'], ['\\overline{\\overline{a b} · \\overline{c d}}', 'de Morgan']] },
  { t: 'Dôkaz spojovania', steps: [['A B + \\bar{A} B', ''], ['B (A + \\bar{A})', 'distributívnosť'], ['B · 1', 'komplement'], ['B', 'neutrálnosť']] },
  { t: 'Zmiešaný', steps: [['\\overline{\\bar{a} + b} + a b + a b c', ''], ['a \\bar{b} + a b + a b c', 'de Morgan'], ['a + a b c', 'spojovanie'], ['a', 'absorpcia']] },
]
function Algebra() {
  const [p, setP] = useState(0), [i, setI] = useState(1), [bad, setBad] = useState<string | null>(null), P = PROOFS[p], fin = i >= P.steps.length
  const go = (n: number) => { setP(n); setI(1); setBad(null) }
  return <Fig id="algebra" title="Ktoré pravidlo to bolo?" how="Vidíš výraz pred úpravou a po nej. Pomenuj použité pravidlo.">
    <Seg label="Príklad" value={p} onChange={go} opts={PROOFS.map((q, v) => ({ v, t: q.t }))} />
    <ol className="proof">{P.steps.slice(0, i + 1).map(([e, r], k) => <li key={k}><T s={`${k ? '= ' : ''}${e}`} />{k > 0 && k < i && <span className="muted">{r}</span>}{k === i && <b className="q">?</b>}</li>)}</ol>
    {!fin ? <div className="chips">{RULES.map(r => <Btn key={r} onClick={() => { if (r === P.steps[i][1]) { setBad(null); setI(i + 1); if (i + 1 === P.steps.length) complete(`w:algebra-${p}`, 8, 1) } else setBad(r) }}>{r}</Btn>)}</div> : <Note ok>Celá úprava je hotová.</Note>}
    {bad && <Note ok={false}>{bad} to nie je. Porovnaj, čo z výrazu zmizlo alebo sa zmenilo.</Note>}
  </Fig>
}
function Equiv() {
  const [a, setA] = useState("ab + a'c + bc"), [b, setB] = useState("ab + a'c"), vars = ['a', 'b', 'c', 'd']
  const r = useMemo(() => { try { const x = B.table(B.parse(a, vars), 4), y = B.table(B.parse(b, vars), 4), d = x.findIndex((v, i) => v !== y[i]); return { d, x, y } } catch { return null } }, [a, b])
  return <Fig id="equiv" title="Sú dva výrazy rovnocenné?" how="Over si vlastnú úpravu. Predvyplnený je konsenzus.">
    <div className="two"><ExprInput label="Prvý výraz" vars={vars} value={a} onChange={setA} /><ExprInput label="Druhý výraz" vars={vars} value={b} onChange={setB} /></div>
    {r ? r.d < 0 ? <Note ok>Áno. Hodnoty sa zhodujú vo všetkých 16 bodoch.</Note> : <Note ok={false}>Nie. Napríklad pre <T s={`a b c d = ${B.toBin(r.d, 4)}`} /> dá prvý {r.x[r.d]} a druhý {r.y[r.d]}.</Note> : <Note>Doplň oba výrazy.</Note>}
  </Fig>
}

/* ---------- osem foriem ---------- */
const FEX = ["a'b + ac' + d", "ab' + c'd", 'ab + bc + ac', "a'b' + abc"]
function Forms() {
  const [e, setE] = useState(0), [fm, setFm] = useState<B.Form>('NAND/NAND'), vars = ['a', 'b', 'c', 'd']
  const f = B.table(B.parse(FEX[e], vars), 4), d = B.mdnf(f)[0], k = B.mknf(f)[0], isD = B.FORMS.indexOf(fm) < 4
  const dt = B.dnfTex(d, vars), kt = B.knfTex(k, vars), out = B.formTex(fm, d, k, vars)
  const nn = isD ? `\\overline{\\overline{${dt}}}` : `\\overline{\\overline{${kt}}}`
  const inner = isD ? d.map(c => (B.literals(c) > 1 ? `\\overline{${B.productTex(c, vars)}}` : `\\bar{${B.productTex(c, vars)}}`.replace(/^\\bar\{\\bar\{(.)\}\}$/, '$1'))).join(' · ') : k.map(c => (B.literals(c) > 1 ? `\\overline{${B.sumTex(c, vars)}}` : `\\bar{${B.sumTex(c, vars)}}`.replace(/^\\bar\{\\bar\{(.)\}\}$/, '$1'))).join(' + ')
  return <Fig id="forms" title="Jedna funkcia, osem foriem" how="Prvé hradlo tvorí členy, druhé výstup.">
    <Seg label="Funkcia" value={e} onChange={setE} opts={FEX.map((x, v) => ({ v, t: `$${B.astTex(B.parse(x, vars), vars)}$` }))} />
    <div className="forms8"><span className="muted">z DNF</span>{B.FORMS.slice(0, 4).map(x => <Btn key={x} on={fm === x} onClick={() => setFm(x)}>{x}</Btn>)}<span className="muted">z KNF</span>{B.FORMS.slice(4).map(x => <Btn key={x} on={fm === x} onClick={() => setFm(x)}>{x}</Btn>)}</div>
    <Scroll label="Odvodenie"><ol className="proof"><li><T s={`f = ${isD ? dt : kt}`} /><span className="muted">{isD ? 'MDNF' : 'MKNF'}</span></li>
      {fm !== 'AND/OR' && fm !== 'OR/AND' && (fm === 'NAND/NAND' || fm === 'NOR/NOR' || fm === 'OR/NAND' || fm === 'AND/NOR'
        ? <><li><T s={`= ${nn}`} /><span className="muted">dvojitá negácia</span></li><li><T s={`= \\overline{${inner}}`} /><span className="muted">de Morgan na vnútornú negáciu</span></li>{(fm === 'OR/NAND' || fm === 'AND/NOR') && <li><span>členy uprav ešte raz de Morganom</span></li>}</>
        : <li><span>každý {isD ? 'súčin' : 'súčet'} dvakrát zneguj a vnútornú negáciu rozdeľ de Morganom</span></li>)}
      <li className="big"><T s={`f = ${out}`} /></li></ol></Scroll>
    <Note>Počet členov: {(isD ? d : k).filter(c => B.literals(c) > 1).length + ((isD ? d : k).length > 1 ? 1 : 0)}. Všetky premenné majú k dispozícii aj negáciu.</Note>
  </Fig>
}

/* ---------- analýza obvodu ---------- */
function Analysis() {
  const [c, setC] = useState(0), [x, setX] = useState(4), [open, setOpen] = useState(0)
  const a = (x >> 3) & 1, b = (x >> 2) & 1, q = (x >> 1) & 1, d = x & 1
  const z1 = a ^ b, z3 = 1 - q, z2 = z1 & z3, z4 = 1 - z1, F = z2 | d, H = q & z4
  const m = 1 - (a & b), k = 1 - (a & m), l = 1 - (m & b), y = 1 - (k & l), z = 1 - (l & q)
  const steps = c === 0
    ? ['Z_1 = A \\oplus B,\\ Z_3 = \\bar{C},\\ Z_4 = \\overline{Z_1}', 'Z_2 = Z_1 Z_3,\\ F = Z_2 + D,\\ G = C Z_4', 'F = (A \\oplus B)\\bar{C} + D = \\bar{A}B\\bar{C} + A\\bar{B}\\bar{C} + D', 'G = C · \\overline{A \\oplus B} = \\bar{A}\\bar{B}C + A B C = D(2,3,14,15)']
    : ['M = \\overline{A B},\\ K = \\overline{A M},\\ L = \\overline{M B}', 'K = \\bar{A} + A B = \\bar{A} + B,\\ L = \\bar{B} + A B = \\bar{B} + A', 'Y = \\overline{K L} = \\bar{K} + \\bar{L} = A\\bar{B} + \\bar{A}B = A \\oplus B', 'Z = \\overline{L C} = \\bar{L} + \\bar{C} = \\bar{A}B + \\bar{C}']
  return <Fig id="analysis" title="Od schémy k funkcii" how="Prepínaj vstupy a sleduj vnútorné signály. Potom si postupne odkry výpočet.">
    <Seg label="Obvod" value={c} onChange={v => { setC(v); setOpen(0) }} opts={[{ v: 0, t: 'P2 s. 42' }, { v: 1, t: 'P2 s. 44, len NAND' }]} />
    <Bits v={c ? x >> 1 : x} w={c ? 3 : 4} onChange={v => setX(c ? v << 1 : v)} label="Vstupy" names={c ? ['A', 'B', 'C'] : ['A', 'B', 'C', 'D']} />
    {c === 0 ? <Svg w={350} h={214} label="Obvod s výstupmi F a G">
      {['A', 'B', 'C', 'D'].map((s, i) => <Tx key={s} x={8} y={[30, 50, 118, 78][i]} s={s} size={15} />)}
      <W d="M18 30H60" v={a} /><W d="M18 50H60" v={b} /><G x={60} y={20} s="=1" v={z1} name="Z1" />
      <W d="M94 40H170" v={z1} /><Dot x={120} y={40} v={z1} /><W d="M120 40V176H170" v={z1} /><G x={170} y={156} s="1" neg v={z4} name="Z4" />
      <W d="M18 118H60" v={q} /><Dot x={40} y={118} v={q} /><G x={60} y={98} s="1" neg v={z3} name="Z3" /><W d="M102 118H146V60H170" v={z3} />
      <G x={170} y={30} s="&" v={z2} name="Z2" /><W d="M204 50H256" v={z2} /><W d="M18 78H30V90H232V66H256" v={d} /><G x={256} y={36} s="1" v={F} /><W d="M290 56H326" v={F} /><Tx x={338} y={56} s="F" size={16} />
      <W d="M212 176H256" v={z4} /><W d="M40 118V206H236V190H256" v={q} /><G x={256} y={160} s="&" v={H} /><W d="M290 180H326" v={H} /><Tx x={338} y={180} s="G" size={16} />
    </Svg> : <Svg w={350} h={214} label="Obvod z členov NAND s výstupmi Y a Z">
      <Tx x={8} y={26} s="A" size={15} /><Tx x={8} y={126} s="B" size={15} /><Tx x={8} y={196} s="C" size={15} />
      <W d="M18 26H150" v={a} /><Dot x={40} y={26} v={a} /><W d="M40 26V66H60" v={a} /><W d="M18 126H150" v={b} /><Dot x={40} y={126} v={b} /><W d="M40 126V86H60" v={b} /><G x={60} y={56} s="&" neg v={m} name="M" />
      <W d="M102 76H124V44H150" v={m} /><Dot x={124} y={76} v={m} /><W d="M124 76V108H150" v={m} /><G x={150} y={15} s="&" neg v={k} name="K" /><G x={150} y={97} s="&" neg v={l} name="L" />
      <W d="M192 35H222V62H250" v={k} /><W d="M192 117H222V82H250" v={l} /><Dot x={222} y={117} v={l} /><W d="M222 117V166H250" v={l} /><W d="M18 196H236V186H250" v={q} />
      <G x={250} y={52} s="&" neg v={y} /><G x={250} y={156} s="&" neg v={z} /><W d="M292 72H326" v={y} /><W d="M292 176H326" v={z} /><Tx x={338} y={72} s="Y" size={16} /><Tx x={338} y={176} s="Z" size={16} />
    </Svg>}
    <div className="lamps">{(c === 0 ? [['Z_1', z1], ['Z_2', z2], ['Z_3', z3], ['Z_4', z4], ['F', F], ['G', H]] : [['M', m], ['K', k], ['L', l], ['Y', y], ['Z', z]]).map(([s, v]) => <Lamp key={s as string} label={s as string} v={v as number} />)}</div>
    <ol className="proof">{steps.slice(0, open).map(s => <li key={s}><T s={s} /></li>)}</ol>
    {open < steps.length && <div className="row"><Btn onClick={() => setOpen(open + 1)}>{open ? 'Ďalší krok výpočtu' : 'Odkryť výpočet'}</Btn></div>}
  </Fig>
}

/* ---------- hľadanie konfigurácií ---------- */
function KmapGame() {
  const [n, setN] = useState(4), [dual, setDual] = useState(false), [f, setF] = useState<B.Tri[]>(PRE[3].f), [sel, setSel] = useState<Set<number>>(new Set()), [cs, setCs] = useState<B.Cube[]>([]), [msg, setMsg] = useState<{ ok: boolean | null; t: ReactNode }>({ ok: null, t: 'Vyber políčka jednej konfigurácie a pridaj ju.' })
  const vars = V(n), want: B.Tri = dual ? 0 : 1, tgt = B.range(1 << n).filter(d => f[d] === want), word = dual ? 'nuly' : 'jednotky'
  const opt = useMemo(() => B.minCovers(tgt, B.dcSet(f), n)[0], [f, dual])
  const left = tgt.filter(d => !cs.some(c => B.covers(c, d))), done = !left.length
  const reset = (g = f, m = n, q = dual) => { setF(g); setN(m); setDual(q); setSel(new Set()); setCs([]); setMsg({ ok: null, t: 'Vyber políčka jednej konfigurácie a pridaj ju.' }) }
  const add = () => {
    const a = [...sel]; if (!a.length) return
    if (a.some(d => f[d] === 1 - want)) return setMsg({ ok: false, t: `Vo výbere je aj ${dual ? 'jednotka' : 'nula'}. Smú v ňom byť len ${word} a x.` })
    const and = a.reduce((s, d) => s & d), or = a.reduce((s, d) => s | d), mask = ((1 << n) - 1) & ~(and ^ or), c = { mask, val: and & mask }
    if (B.cubeCells(c, n).length !== a.length) return setMsg({ ok: false, t: `Toto nie je pravidelná konfigurácia. Musí mať 1, 2, 4, 8… políčok a každé v nej musí mať rovnaký počet susedov.` })
    const prime = B.primes(tgt, B.dcSet(f), n).some(p => p.mask === c.mask && p.val === c.val), nc = [...cs, c]
    setCs(nc); setSel(new Set())
    const rest = tgt.filter(d => !nc.some(q => B.covers(q, d))), t = <T s={dual ? B.sumTex(c, vars) : B.productTex(c, vars)} />
    if (rest.length) return setMsg({ ok: prime, t: <>Člen {t}. {prime ? 'Je to prostý implikant.' : 'Dá sa ešte zväčšiť, nie je prostý.'} Ostáva pokryť: {rest.length}.</> })
    const L = (z: B.Cube[]) => z.reduce((s, q) => s + B.literals(q), 0), min = L(nc) === L(opt) && nc.length === opt.length
    if (min) complete('w:kmap', 15, 4)
    setMsg({ ok: min, t: min ? <>Pokryté a minimálne: {nc.length} členov, {L(nc)} písmen.</> : <>Všetko je pokryté, ale nie minimálne: máš {nc.length} členov a {L(nc)} písmen, dá sa {opt.length} a {L(opt)}. Odober členy a skús väčšie konfigurácie.</> })
  }
  return <Fig wide id="kmap" title="Vyznač konfigurácie" how={`Pokry všetky ${word} čo najmenším počtom čo najväčších skupín.`}>
    <div className="row"><Seg label="Premenné" value={n} onChange={m => reset(randF(m, 0.12), m)} opts={[{ v: 3, t: '3 premenné' }, { v: 4, t: '4 premenné' }]} /><Seg label="Forma" value={dual ? 1 : 0} onChange={v => reset(f, n, !!v)} opts={[{ v: 0, t: 'DNF' }, { v: 1, t: 'KNF' }]} /></div>
    <div className="two"><KMap vars={vars} f={f} sel={sel} loops={cs.map((cube, c) => ({ cube, c }))} onCell={d => { const s = new Set(sel); s.has(d) ? s.delete(d) : s.add(d); setSel(s) }} />
      <div className="stack"><p className="big"><T s={`f = ${cs.length ? (dual ? B.knfTex(cs, vars) : B.dnfTex(cs, vars)) : '\\ ?'}`} /></p>
        <ul className="terms">{cs.map((c, i) => <li key={i}><LoopKey c={i} /><T s={dual ? B.sumTex(c, vars) : B.productTex(c, vars)} /><Btn kind="ghost" label={`Odobrať člen ${i + 1}`} onClick={() => { setCs(cs.filter((_, k) => k !== i)); setMsg({ ok: null, t: 'Člen je odobratý.' }) }}>Odobrať</Btn></li>)}</ul>
        <Note ok={msg.ok}>{msg.t}</Note>
        <div className="row"><Btn kind="main" disabled={!sel.size || done} onClick={add}>Pridať konfiguráciu ({sel.size})</Btn></div>
        <div className="row"><Btn onClick={() => { setCs(opt); setSel(new Set()); setMsg({ ok: null, t: 'Toto je jedno z minimálnych riešení.' }) }}>Ukázať riešenie</Btn><Btn onClick={() => reset(randF(n, 0.12))}>Nová funkcia</Btn></div></div></div>
  </Fig>
}

/* ---------- skupinová minimalizácia ---------- */
const mapOf = (rows: number[][]) => { const L = B.mapLayout(4), f: B.Tri[] = Array(16).fill(0); rows.forEach((r, i) => r.forEach((v, j) => { f[L.de(i, j)] = v as B.Tri })); return f }
const GR = [
  { t: 'P3 s. 34', vars: V(3), f: [fromD(3, [3, 5, 6, 7]), fromD(3, [3, 5, 6, 0])], start: ["x1x2 + x1x3 + x2x3", "x1x2x3' + x1x2'x3 + x1'x2x3 + x1'x2'x3'"] },
  { t: 'P3 s. 35–38', vars: ['a', 'b', 'c', 'd'], f: [mapOf([[0, 0, 0, 1], [0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 1, 1]]), mapOf([[0, 0, 0, 0], [1, 1, 1, 1], [1, 1, 1, 1], [0, 1, 0, 0]]), mapOf([[0, 0, 0, 1], [1, 0, 0, 1], [1, 1, 1, 1], [0, 1, 1, 1]])], start: ["bc + b'c'd + ab'd", "b + acd'", "c'd + ac + bc'"] },
]
function GroupMin() {
  const [g, setG] = useState(1), [ex, setEx] = useState(GR[1].start), E = GR[g], n = E.vars.length
  const best = useMemo(() => B.groupMin(E.f), [g])
  const pr = ex.map((s, i) => { try { const a = B.parse(s, E.vars); return { ok: B.matches(B.table(a, n), E.f[i]), dnf: B.isDnf(a), cs: B.isDnf(a) ? B.dnfCubes(a, n) : [] } } catch { return { ok: false, dnf: false, cs: [] as B.Cube[] } } })
  const all = pr.every(p => p.ok && p.dnf), cnt = B.gateCount(pr.map(p => p.cs)), keys = [...new Set(pr.flatMap(p => p.cs.map(c => `${c.mask}|${c.val}`)))]
  const shared = keys.filter(k => pr.filter(p => p.cs.some(c => `${c.mask}|${c.val}` === k)).length > 1 && B.popcount(Number(k.split('|')[0])) > 1)
  const win = all && cnt.total <= best.gates
  return <Fig wide id="groupmin" title="Zdieľaj súčiny" how="Prepíš výrazy tak, aby sa súčiny opakovali vo viacerých funkciách. Rovnaký súčin má v mapách rovnakú farbu.">
    <Seg label="Príklad" value={g} onChange={v => { setG(v); setEx(GR[v].start) }} opts={GR.map((q, v) => ({ v, t: q.t }))} />
    <div className="maps">{E.f.map((f, i) => <div key={i} className="stack"><KMap small name={`f${i + 1}`} vars={E.vars} f={f} codes={false} loops={pr[i].cs.map(cube => ({ cube, c: keys.indexOf(`${cube.mask}|${cube.val}`) }))} /><ExprInput label={`$f_${i + 1}$ =`} vars={E.vars} ops={["'", '+']} value={ex[i]} onChange={s => setEx(ex.map((q, k) => (k === i ? s : q)))} /><Note ok={pr[i].ok && pr[i].dnf}>{pr[i].ok ? (pr[i].dnf ? 'Sedí s mapou.' : 'Hodnoty sedia, ale zapíš to ako DNF.') : 'Nezodpovedá mape.'}</Note></div>)}</div>
    <Note ok={win ? true : null}>{all ? <><p>Rôznych súčinov: <b>{cnt.prod}</b>, výstupných súčtov: <b>{cnt.sums}</b>, spolu <b>{cnt.total}</b> členov. Zdieľané súčiny: {shared.length}.</p><p>{win ? 'Lepšie sa to v tvare DNF nedá.' : `Cieľ je ${best.gates} členov.`}</p></> : 'Počet členov sa zobrazí, keď budú sedieť všetky funkcie.'}</Note>
    <div className="row"><Btn kind="main" disabled={!win} onClick={() => complete(`w:groupmin-${g}`, 20, 0)}>{win ? 'Započítať riešenie' : 'Ešte nie je minimálne'}</Btn><Btn onClick={() => setEx(best.covers.map(c => c.map(q => E.vars.flatMap((v, i) => { const b = 1 << (n - 1 - i); return q.mask & b ? [q.val & b ? v : `${v}'`] : [] }).join('')).join(' + ')))}>Ukázať riešenie</Btn><Btn kind="ghost" onClick={() => setEx(E.start)}>Začiatok</Btn></div>
  </Fig>
}
void cx; void I
export const bool: Record<string, () => ReactNode> = {
  workbench: () => <Workbench />, algebra: () => <Algebra />, equiv: () => <Equiv />, forms: () => <Forms />, analysis: () => <Analysis />, kmap: () => <KmapGame />, groupmin: () => <GroupMin />,
}
