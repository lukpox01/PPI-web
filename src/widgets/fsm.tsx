// Okruhy 3 až 5: automaty, preklápacie obvody, syntéza, asynchrónne obvody, bloky
import { useMemo, useState, type ReactNode } from 'react'
import * as B from '../engine/bool'
import * as F from '../engine/fsm'
import { Bits, Btn, complete, cx, ExprInput, Fig, Lamp, Note, Ok, Pick, Range, Scroll, Seg } from '../ui/core'
import { I, T } from '../ui/md'
import { act, Box, Defs, KMap, Svg, Tx, W } from '../ui/svg'

const outS = (m: F.Fsm, y: number) => (y < 0 ? 'x' : B.toBin(y, m.outputs.length))
export function Graph({ m, cur, edge }: { m: F.Fsm; cur?: number; edge?: [number, number] }) {
  const n = m.states.length, cxx = 170, cy = 140, R = 88, r = 23, nx = 1 << m.inputs.length
  const P = B.range(n).map(i => { const a = -Math.PI / 2 - Math.PI / 4 * (n === 4 ? 1 : 0) + (2 * Math.PI * i) / n; return { x: cxx + R * 1.1 * Math.cos(a), y: cy + R * Math.sin(a), a } })
  const E = new Map<string, string[]>()
  for (const s of B.range(n)) for (const x of B.range(nx)) { const t = m.next[s][x]; if (t < 0) continue; const k = `${s},${t}`, l = B.toBin(x, m.inputs.length) + (m.type === 'mealy' ? `/${outS(m, m.out[s][x])}` : ''); E.set(k, [...(E.get(k) ?? []), l]) }
  return <Svg w={340} h={282} label={`Graf automatu ${m.name}`}><Defs />
    {[...E].map(([k, ls]) => {
      const [s, t] = k.split(',').map(Number), a = P[s], b = P[t], on = edge?.[0] === s && edge?.[1] === t
      if (s === t) {
        const ux = Math.cos(a.a), uy = Math.sin(a.a), bx = a.x + ux * r, by = a.y + uy * r, px = -uy, py = ux
        return <g key={k} className={cx('ge', on && 'on')}><path d={`M${bx + px * 9} ${by + py * 9}C${bx + ux * 34 + px * 24} ${by + uy * 34 + py * 24} ${bx + ux * 34 - px * 24} ${by + uy * 34 - py * 24} ${bx - px * 9} ${by - py * 9}`} markerEnd={`url(#a${on ? 'on' : ''})`} /><Tx x={a.x + ux * (r + 34)} y={a.y + uy * (r + 33)} s={ls.join(', ')} size={13} /></g>
      }
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, two = E.has(`${t},${s}`), bend = two ? 20 : 8
      const mx = (a.x + b.x) / 2 - uy * bend, my = (a.y + b.y) / 2 + ux * bend
      const e = (p: { x: number; y: number }) => { const d = Math.hypot(mx - p.x, my - p.y); return [p.x + ((mx - p.x) / d) * r, p.y + ((my - p.y) / d) * r] }
      const [x1, y1] = e(a), [x2, y2] = e(b)
      // popis je bližšie k začiatku hrany, aby sa krížiace hrany neprekryli
      const q = 0.36, lx = (1 - q) ** 2 * x1 + 2 * q * (1 - q) * mx + q * q * x2 - uy * 10, ly = (1 - q) ** 2 * y1 + 2 * q * (1 - q) * my + q * q * y2 + ux * 10
      return <g key={k} className={cx('ge', on && 'on')}><path d={`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`} markerEnd={`url(#a${on ? 'on' : ''})`} /><text className="halo" x={lx} y={ly} textAnchor="middle" dominantBaseline="central" fontSize="13">{m.type === 'moore' && ls.length > 2 ? 'vždy' : ls.join(', ')}</text></g>
    })}
    {P.map((p, i) => <g key={i} className={cx('gn', cur === i && 'on')}><circle cx={p.x} cy={p.y} r={r} /><Tx x={p.x} y={p.y} s={m.type === 'moore' ? `${m.states[i]}/${outS(m, m.out[i][0])}` : m.states[i]} size={15} /></g>)}
  </Svg>
}
export function FsmTable({ m, cur, x, codes, k }: { m: F.Fsm; cur?: number; x?: number; codes?: number[]; k?: number }) {
  const cols = F.inputCols(m), w = m.inputs.length
  return <Scroll label="Tabuľka automatu"><table className="tb"><thead><tr><th>stav</th>{codes && <th>kód</th>}{cols.map(c => <th key={c}>{m.inputs.join('')} = {B.toBin(c, w)}</th>)}{m.type === 'moore' && <th>{m.outputs.join('')}</th>}</tr></thead>
    <tbody>{m.states.map((s, i) => <tr key={i} className={cx(cur === i && 'hl')}><th>{s}</th>{codes && <td>{B.toBin(codes[i], k!)}</td>}{cols.map(c => <td key={c} className={cx(cur === i && x === c && 'on')}>{m.next[i][c] < 0 ? 'x' : m.states[m.next[i][c]]}{m.type === 'mealy' && `/${outS(m, m.out[i][c])}`}</td>)}{m.type === 'moore' && <td>{outS(m, m.out[i][0])}</td>}</tr>)}</tbody></table></Scroll>
}
function FsmSim() {
  const ids = ['mealy4', 'moore4', 'mealy3', 'd101', 'd101p', 'kod'], [id, setId] = useState('mealy4'), m = F.LIB[id], [w, setW] = useState<number[]>([]), nx = 1 << m.inputs.length
  const tr = F.run(m, w), last = tr[tr.length - 1], s = last ? last.n : m.start
  const go = (v: string) => { setId(v); setW([]) }
  return <Fig wide id="fsm" title="Krokuj automat" how="Vyber automat a posielaj mu vstupy. Mealy dá výstup na hrane, Moore v stave.">
    <Pick label="Automat" value={id} onChange={go} opts={ids.map(v => ({ v, t: F.LIB[v].name }))} />
    <div className="two"><Graph m={m} cur={s} edge={last && [last.s, last.n]} />
      <div className="stack"><FsmTable m={m} cur={last ? last.s : s} x={last?.x} />
        <div className="chips">{B.range(nx).map(x => <Btn key={x} kind="main" disabled={w.length >= 24} onClick={() => setW([...w, x])}>{m.inputs.join('')} = {B.toBin(x, m.inputs.length)}</Btn>)}</div>
        <div className="row"><Btn onClick={() => setW(w.slice(0, -1))} disabled={!w.length}>Krok späť</Btn><Btn onClick={() => setW([])} disabled={!w.length}>Od začiatku</Btn>{nx === 2 && <Btn onClick={() => setW([0, 1, 0, 1, 0, 1])}>Slovo 010101</Btn>}</div></div></div>
    <Scroll label="Priebeh"><table className="tb trace"><tbody>
      <tr><th>vstup</th>{tr.map((t, i) => <td key={i}>{B.toBin(t.x, m.inputs.length)}</td>)}<td /></tr>
      <tr><th>stav</th>{tr.map((t, i) => <td key={i}>{m.states[t.s]}</td>)}<td className="on">{m.states[s]}</td></tr>
      <tr><th>výstup</th>{tr.map((t, i) => <td key={i}>{outS(m, t.y)}</td>)}<td>{m.type === 'moore' ? outS(m, m.out[s][0]) : ''}</td></tr></tbody></table></Scroll>
  </Fig>
}

/* ---------- preklápacie obvody ---------- */
function FlipFlop() {
  const [ff, setFf] = useState<F.FF>('JK'), [inp, setInp] = useState(2), [q, setQ] = useState<B.Bit>(0), [h, setH] = useState<{ i: string; q: number }[]>([]), nm = F.FF_INPUTS[ff], w = nm.length
  const bits = B.range(w).map(i => B.bitOf(inp, i, w)), nx = F.ffNext(ff, q, bits)
  const what = nx === null ? 'S = R = 1 je zakázaná kombinácia.' : ff === 'D' ? `Q dostane hodnotu D = ${bits[0]}.` : nx !== q && (ff === 'T' || inp === 3) ? 'Preklopí sa na opačnú hodnotu.' : inp === 0 ? 'Pamätá si starú hodnotu.' : ff === 'T' ? 'Preklopí sa.' : bits[0] ? 'Nastaví sa na 1.' : 'Nastaví sa na 0.'
  return <Fig id="ff" title="Preklápací obvod pod rukou" how="Nastav vstupy a pošli hodinový impulz. Bez impulzu sa Q nezmení.">
    <Seg label="Typ" value={ff} onChange={v => { setFf(v); setInp(0); setQ(0); setH([]) }} opts={(['D', 'JK', 'T', 'SR'] as F.FF[]).map(v => ({ v, t: `PO-${v}` }))} />
    <div className="ffrow"><Bits v={inp} w={w} names={nm} label="Vstupy" onChange={setInp} /><Btn kind="main" disabled={nx === null} onClick={() => { setQ(nx!); setH([...h.slice(-9), { i: bits.join(''), q: nx! }]) }}>Hodinový impulz</Btn><Lamp label="Q" v={q} /><Lamp label="\bar{Q}" v={1 - q} /></div>
    <Note ok={nx === null ? false : null}>{what} {nx !== null && <>Prechod by bol {q} → {nx}.</>}</Note>
    <Scroll label="História"><table className="tb trace"><tbody><tr><th>{nm.join(' ')}</th>{h.map((t, i) => <td key={i}>{t.i}</td>)}</tr><tr><th>Q po impulze</th>{h.map((t, i) => <td key={i} className={cx(t.q && 'on')}>{t.q}</td>)}</tr></tbody></table></Scroll>
  </Fig>
}
function Vending() {
  const m = F.LIB.vend, [s, setS] = useState(0), [log, setLog] = useState<string[]>([]), [e, setE] = useState<[number, number] | undefined>()
  const go = (x: number, t: string) => { const n = m.next[s][x]; setE([s, n]); setS(n); setLog([...log.slice(-4), `${t}: stav ${m.states[s]} → ${m.states[n]}`]) }
  const y = m.out[s][0]
  return <Fig wide id="vending" title="Predajný automat ako automat" how="Tovar stojí 3 €. Stav je suma, ktorú si obvod pamätá.">
    <div className="two"><Graph m={m} cur={s} edge={e} />
      <div className="stack"><div className="chips"><Btn kind="main" onClick={() => go(2, '1 €')}>Vhodiť 1 €</Btn><Btn kind="main" onClick={() => go(1, '2 €')}>Vhodiť 2 €</Btn><Btn onClick={() => go(0, 'bez mince')}>Takt bez mince</Btn></div>
        <div className="kv"><span>vhodená suma</span><b>{s} €</b><span>predaj P</span><b>{y >> 1}</b><span>výdaj V</span><b>{y & 1}</b></div>
        <Note ok={y ? true : null}>{y === 3 ? 'Zaplatené 4 €: vydaj tovar aj 1 €. V ďalšom takte sa začne odznova.' : y === 2 ? 'Zaplatené presne 3 €: vydaj tovar.' : 'Čaká na ďalšie mince. Bez mince ostáva v tom istom stave.'}</Note>
        <ul className="log">{log.map((l, i) => <li key={i}>{l}</li>)}</ul></div></div>
  </Fig>
}

/* ---------- štruktúrna syntéza ---------- */
const ffName = (s: string) => `$${s.replace(/(\d)$/, '_$1')}$`
function Synth() {
  const [id, setId] = useState('synt'), m = F.LIB[id], n = m.states.length, k = F.bitsFor(n)
  const [codes, setCodes] = useState([0b00, 0b11, 0b01, 0b10]), [ff, setFf] = useState<F.FF>('D'), [mode, setMode] = useState<'show' | 'try'>('show'), [ans, setAns] = useState<Record<string, string>>({})
  const uniq = new Set(codes).size === n
  const reqs = useMemo(() => F.adjacency(m), [id]), sat = reqs.filter(r => F.adjacent(codes, r)).length
  const sy = useMemo(() => (uniq ? F.synth(m, codes, k, ff) : null), [id, codes, ff, uniq])
  const load = (v: string) => { setId(v); const M = F.LIB[v]; setCodes(v === 'synt' ? [0, 3, 1, 2] : v === 'd101' ? [0, 2, 3, 1] : F.bestCode(M)); setAns({}) }
  const fns = sy ? [...sy.ff, ...sy.Y] : []
  const st = (f: F.Fn) => { const a = ans[f.name]; if (!a?.trim()) return null; try { return B.matches(B.table(B.parse(a, sy!.vars), sy!.vars.length), f.f) } catch { return null } }
  const all = fns.length > 0 && fns.every(f => st(f) === true)
  return <Fig wide id="synth" title="Štruktúrna syntéza krok za krokom" how="Zmeň kód alebo preklápací obvod a sleduj, ako sa zmenia mapy a počet členov.">
    <div className="row"><Pick label="Automat" value={id} onChange={load} opts={['synt', 'd101', 'd101p', 'kod', 'moore4', 'vend'].map(v => ({ v, t: F.LIB[v].name }))} /><Seg label="Preklápací obvod" value={ff} onChange={v => { setFf(v); setAns({}) }} opts={(['D', 'JK', 'T', 'SR'] as F.FF[]).map(v => ({ v, t: `PO-${v}` }))} /></div>
    <h4>1. Kódovanie stavov</h4>
    <div className="codes">{m.states.map((s, i) => <label key={i}>stav {s}<select value={codes[i]} aria-label={`kód stavu ${s}`} onChange={e => { setCodes(codes.map((c, q) => (q === i ? Number(e.target.value) : c))); setAns({}) }}>{B.range(1 << k).map(c => <option key={c} value={c}>{B.toBin(c, k)}</option>)}</select></label>)}<Btn onClick={() => { setCodes(F.bestCode(m)); setAns({}) }}>Najlepší kód</Btn></div>
    <ul className="reqs">{reqs.map((r, i) => <li key={i}><Ok ok={F.adjacent(codes, r)} />({m.states[r.a]}, {m.states[r.b]}) <span className="muted">pravidlo {r.rule}: {r.why}</span></li>)}</ul>
    {!uniq || !sy ? <Note ok={false}>Dva stavy majú rovnaký kód. Každý stav potrebuje vlastný.</Note> : <>
      <p>Splnené požiadavky: <b>{sat} z {reqs.length}</b></p>
      <h4>2. Tabuľka s kódmi a budiace funkcie</h4>
      <FsmTable m={m} codes={codes} k={k} />
      <div className="maps">{sy.Z.map(z => <KMap key={z.name} small name={z.name} vars={sy.vars} f={z.f} nRow={k} codes={false} />)}</div>
      <h4>3. {ff === 'D' ? 'Vstupy PO-D sú priamo Z' : `Vstupy PO-${ff} cez inverznú funkciu`} a výstup</h4>
      <Seg label="Režim" value={mode} onChange={setMode} opts={[{ v: 'show', t: 'Ukázať výrazy' }, { v: 'try', t: 'Odvodím sám' }]} />
      <div className="maps">{fns.map(f => <div key={f.name} className="stack"><KMap small name={f.name} vars={sy.vars} f={f.f} nRow={k} codes={false} loops={mode === 'show' || st(f) ? f.cover.map((cube, c) => ({ cube, c })) : []} />
        {mode === 'show' ? <p><T s={`${f.name.replace(/(\d)$/, '_$1')} = ${B.dnfTex(f.cover, sy.vars)}`} /></p> : <><ExprInput label={`${ffName(f.name)} =`} vars={sy.vars} ops={["'", '+', '(', ')', '↑']} value={ans[f.name] ?? ''} onChange={v => setAns({ ...ans, [f.name]: v })} />{st(f) !== null && <Note ok={!!st(f)}>{st(f) ? 'Sedí s mapou.' : 'Nezodpovedá mape.'}</Note>}</>}</div>)}</div>
      <Note ok={all && mode === 'try' ? true : null}>{mode === 'show' || all ? <>Realizácia: {k} × PO-{ff} a <b>{sy.nand}</b> × NAND. Negácie premenných sú k dispozícii. {F.verify(m, codes, sy, ff) && 'Simulácia obvodu súhlasí s automatom vo všetkých stavoch.'}</> : 'Vyplň výrazy pod mapami. Nemusia byť minimálne, stačí, že sedia s mapou.'}</Note>
      {mode === 'try' && <div className="row"><Btn kind="main" disabled={!all} onClick={() => complete('w:synth', 25, 5)}>{all ? 'Započítať syntézu' : 'Chýbajú správne výrazy'}</Btn></div>}</>}
  </Fig>
}
function Timing() {
  const [v, setV] = useState({ p1: 4, p2: 7, k1: 3, k2: 12, s: 5, e: 22 }), up = (k: keyof typeof v) => (x: number) => setV({ ...v, [k]: x, ...(k === 'p1' && x > v.p2 ? { p2: x } : {}), ...(k === 'p2' && x < v.p1 ? { p1: x } : {}), ...(k === 'k1' && x > v.k2 ? { k2: x } : {}), ...(k === 'k2' && x < v.k1 ? { k1: x } : {}) })
  const smin = 2, okE = v.e >= v.p2 + v.k2, okS = v.s <= v.p1 + v.k1, okM = v.s >= smin, X = (t: number) => 14 + t * 6.4
  return <Fig wide id="timing" title="Zmestí sa zmena do taktu?" how="Všetky časy sú v ns. Hľadaj najkratšiu periódu, pri ktorej obvod ešte pracuje správne.">
    <div className="ranges"><Range label="$P_{min}$" v={v.p1} min={1} max={12} onChange={up('p1')} unit=" ns" /><Range label="$P_{max}$" v={v.p2} min={1} max={14} onChange={up('p2')} unit=" ns" /><Range label="$K_{min}$" v={v.k1} min={1} max={12} onChange={up('k1')} unit=" ns" /><Range label="$K_{max}$" v={v.k2} min={1} max={20} onChange={up('k2')} unit=" ns" /><Range label="šírka impulzu Š" v={v.s} min={1} max={20} onChange={up('s')} unit=" ns" /><Range label="perióda E" v={v.e} min={8} max={44} onChange={up('e')} unit=" ns" /></div>
    <Scroll label="Časový diagram"><Svg w={340} h={150} label="Hodiny, najkratšia a najdlhšia cesta" max={560} min={320}>
      <Tx x={14} y={10} a="start" s="h" size={14} /><path className="wave" d={`M8 48H${X(0)}V22H${X(v.s)}V48H${X(v.e)}V22H${Math.min(X(v.e + v.s), 336)}V48H336`} />
      <rect className="tm p" x={X(0)} y="64" width={v.p1 * 6.4} height="18" /><rect className="tm k" x={X(v.p1)} y="64" width={v.k1 * 6.4} height="18" /><Tx x={X(v.p1 + v.k1) + 6} y={73} a="start" s="najkratšia cesta" size={13} c="mut" />
      <rect className="tm p" x={X(0)} y="96" width={v.p2 * 6.4} height="18" /><rect className="tm k" x={X(v.p2)} y="96" width={v.k2 * 6.4} height="18" /><Tx x={Math.min(X(v.p2 + v.k2) + 6, 240)} y={v.p2 + v.k2 > 33 ? 124 : 105} a="start" s="najdlhšia cesta" size={13} c="mut" />
      <path className="lim" d={`M${X(v.s)} 22V88`} /><path className="lim" d={`M${X(v.e)} 22V120`} /><Tx x={X(v.e)} y={134} s="ďalší impulz" size={13} /></Svg></Scroll>
    <Note ok={okE}><p><T s="E ≥ P_{max} + K_{max}" />: {v.e} {okE ? '≥' : '<'} {v.p2 + v.k2}. {okE ? `Najvyššia frekvencia je 1/${v.p2 + v.k2} ns = ${(1000 / (v.p2 + v.k2)).toFixed(1).replace('.', ',')} MHz.` : 'Najpomalšia zmena nestihne doraziť pred ďalším impulzom, zapíše sa nesprávny stav.'}</p></Note>
    <Note ok={okS && okM}><p><T s="Š_{min} ≤ Š ≤ P_{min} + K_{min}" />: {smin} ≤ {v.s} {okS ? '≤' : '>'} {v.p1 + v.k1}. {!okM ? 'Impulz je kratší než katalógová hodnota (tu 2 ns), PO ho nezaregistruje.' : okS ? 'Nový stav sa nevráti na vstup počas toho istého impulzu.' : 'Impulz trvá príliš dlho: rýchla zmena obehne slučku a obvod sa preklopí dvakrát.'}</p></Note>
  </Fig>
}

/* ---------- asynchrónne obvody ---------- */
function ATable({ next, mi, sel, onSel, reveal, hot }: { next: number[][]; mi: number; sel?: Set<string>; onSel?: (k: string) => void; reveal?: boolean; hot?: string }) {
  const cols = B.colOrder(mi)
  return <Scroll label="Tabuľka prechodov"><table className="tb"><thead><tr><th>stav</th>{cols.map(c => <th key={c}>{mi === 1 ? 'x = ' : <>x₁x₂<br /></>}{B.toBin(c, mi)}</th>)}</tr></thead><tbody>{next.map((r, s) => <tr key={s}><th>{s + 1}</th>{cols.map(c => {
    const k = `${s},${c}`, st = r[c] === s, on = sel?.has(k), t = r[c] < 0 ? 'x' : r[c] + 1
    return <td key={c} className={cx(hot === k && 'on')}>{onSel ? <button type="button" className={cx('sc', on && 'circ', reveal && on !== st && 'wrong')} aria-pressed={!!on} aria-label={`stav ${s + 1}, vstup ${B.toBin(c, mi)}, prechod do ${t}`} onClick={() => onSel(k)}>{t}</button> : <span className={cx('sc', st && 'circ')}>{t}</span>}</td>
  })}</tr>)}</tbody></table></Scroll>
}
const FUNDS = [...F.FUND.map(f => ({ ...f, mi: 1 })), { name: 'P6 s. 19', next: F.ASO.next, mi: 2 }]
function Fund() {
  const [i, setI] = useState(0), [sel, setSel] = useState<Set<string>>(new Set()), [a, setA] = useState<string | null>(null), [res, setRes] = useState(false), X = FUNDS[i], f = F.fundamental(X.next, X.mi)
  const right = f.ok ? `r = ${f.r}` : 'nie je'
  const stOk = X.next.every((r, s) => r.every((t, x) => (t === s) === sel.has(`${s},${x}`)))
  const go = (v: number) => { setI(v); setSel(new Set()); setA(null); setRes(false) }
  return <Fig id="fund" title="Zakrúžkuj stabilné stavy" how="Stav je stabilný, ak prechod vedie do neho samého. Potom urči rád automatu.">
    <Pick label="Automat" value={i} onChange={go} opts={FUNDS.map((q, v) => ({ v, t: q.name }))} />
    <ATable next={X.next} mi={X.mi} sel={sel} reveal={res} onSel={k => { const s = new Set(sel); s.has(k) ? s.delete(k) : s.add(k); setSel(s); setRes(false) }} />
    <div className="choices" role="group" aria-label="Rád automatu"><span className="fl">Je fundamentálny?</span>{['r = 1', 'r = 2', 'nie je'].map(o => <button type="button" key={o} aria-pressed={a === o} className={cx(a === o && 'on')} onClick={() => { setA(o); setRes(false) }}>{o === 'nie je' ? 'nie je' : `áno, ${o}`}</button>)}</div>
    <div className="row"><Btn kind="main" disabled={!a} onClick={() => { setRes(true); if (stOk && a === right) complete(`w:fund-${i}`, 8, 1) }}>Skontrolovať</Btn><Btn onClick={() => go((i + 1) % FUNDS.length)}>Ďalší automat</Btn></div>
    {res && <><Note ok={stOk}>{stOk ? 'Stabilné stavy sú označené správne.' : 'Označenie stabilných stavov nesedí, chybné políčka sú zvýraznené.'}</Note><Note ok={a === right}>{f.ok ? `Je fundamentálny, r = ${f.r}. ` : 'Nie je fundamentálny. '}{f.why}</Note></>}
  </Fig>
}
export const NEPR = { names: ['1', '2', '3', '4', 'A', 'B', 'C'], codes: [0b000, 0b110, 0b101, 0b100, 0b010, 0b111, 0b001], next: [[0, 0, 3, 0], [4, 3, 1, 1], [2, 2, 5, 6], [2, 3, 3, 0], [0, -1, -1, -1], [-1, -1, 1, -1], [-1, -1, -1, 0]] }
export const STT = { names: ['1', '2', '3', '4', 'a', 'b', 'c', 'd'], codes: [0b000, 0b110, 0b011, 0b101, 0b100, 0b010, 0b111, 0b001], next: [[0, 0, 3, 0], [0, 3, 1, 1], [2, 2, 1, 0], [2, 3, 3, 0], [0, 3, 3, 0], [0, -1, 1, 0], [2, 3, 1, -1], [2, -1, 3, 0]] }
/** Prejde obvod, keď sa premenné menia po jednej v danom poradí. */
export function walk(next: number[][], codes: number[], k: number, from: number, x: number, order: number[]) {
  const path = [codes[from]]
  for (let i = 0; i < 12; i++) {
    const c = path[path.length - 1], s = codes.indexOf(c)
    if (s < 0 || next[s][x] < 0) return { path, end: -1 }
    const t = codes[next[s][x]]
    if (t === c) return { path, end: s }
    const d = c ^ t, b = order.find(q => (d >> (k - 1 - q)) & 1)!
    path.push(c ^ (1 << (k - 1 - b)))
  }
  return { path, end: -2 }
}
function Race() {
  const [kind, setKind] = useState<'own' | 'nepr' | 'stt'>('own'), [own, setOwn] = useState(F.ASO.codes), [tr, setTr] = useState('1,1'), [ord, setOrd] = useState(1)
  const A = kind === 'own' ? { names: ['1', '2', '3', '4'], codes: own, next: F.ASO.next } : kind === 'nepr' ? NEPR : STT, k = kind === 'own' ? 2 : 3
  const T4 = F.ASO.next.flatMap((r, s) => r.map((t, x) => ({ s, x, t }))).filter(q => q.t !== q.s)
  const uniq = new Set(A.codes).size === A.codes.length
  const orders = k === 2 ? [[0, 1], [1, 0]] : [[0, 1, 2], [2, 1, 0], [1, 2, 0]]
  const info = (s: number, x: number, t: number) => { const w = orders.map(o => walk(A.next, A.codes, k, s, x, o)), direct = B.popcount(A.codes[A.next[s][x]] ^ A.codes[s]) > 1; return { w, crit: w.some(q => q.end !== t), race: direct } }
  const [s, x] = tr.split(',').map(Number), cur = T4.find(q => q.s === s && q.x === x)!, I0 = uniq ? info(s, x, cur.t) : null, W0 = I0?.w[Math.min(ord, orders.length - 1)]
  const L = B.mapLayout(k, 1), nm = (c: number) => { const i = A.codes.indexOf(c); return i < 0 ? '–' : A.names[i] }
  return <Fig wide id="race" title="Pretek stavových premenných" how="Vyber prechod a poradie, v akom sa premenné zmenia. Potom skús kód bez kritických súbehov.">
    <Seg label="Kódovanie" value={kind} onChange={v => { setKind(v); setOrd(0) }} opts={[{ v: 'own', t: 'vlastný kód, k = 2' }, { v: 'nepr', t: 'nepriamy kód' }, { v: 'stt', t: 'priamy kód STT' }]} />
    {kind === 'own' && <div className="codes">{own.map((c, i) => <label key={i}>stav {i + 1}<select value={c} aria-label={`kód stavu ${i + 1}`} onChange={e => setOwn(own.map((q, j) => (j === i ? Number(e.target.value) : q)))}>{B.range(4).map(v => <option key={v} value={v}>{B.toBin(v, 2)}</option>)}</select></label>)}</div>}
    {!uniq || !I0 || !W0 ? <Note ok={false}>Každý stav potrebuje iný kód.</Note> : <div className="two">
      <div className="stack"><ATable next={F.ASO.next} mi={2} hot={tr} />
        <div className="chips">{T4.map(q => { const r = info(q.s, q.x, q.t); return <Btn key={`${q.s},${q.x}`} on={tr === `${q.s},${q.x}`} onClick={() => setTr(`${q.s},${q.x}`)}><Ok ok={!r.crit} />{q.s + 1} → {q.t + 1} <span className="muted">vstup {B.toBin(q.x, 2)}</span></Btn> })}</div></div>
      <div className="stack"><Svg w={k === 2 ? 200 : 300} h={150} label="Mapa kódov s prejdenou cestou">
        {L.cols.map((c, i) => <Tx key={i} x={64 + i * 60} y={12} s={`${k === 2 ? 'z₂' : 'z₂z₃'}=${B.toBin(c, k - 1)}`} size={13} c="mut" />)}
        {L.rows.map((r, j) => <g key={j}><Tx x={2} y={54 + j * 60} a="start" s={`z₁=${r}`} size={13} c="mut" />{L.cols.map((_, i) => { const c = L.de(j, i), at = W0.path.map((p, q) => (p === c ? q + 1 : 0)).filter(Boolean); return <g key={i} className={cx('codec', at.length && 'on', at.includes(W0.path.length) && 'end')}><rect x={36 + i * 60} y={26 + j * 60} width="56" height="56" rx="4" /><Tx x={64 + i * 60} y={50 + j * 60} s={nm(c)} size={18} />{at.length > 0 && <Tx x={64 + i * 60} y={70 + j * 60} s={`${at[0]}. krok`} size={13} />}</g> })}</g>)}
      </Svg>
        {I0.race || I0.w.some(q => q.path.length > 2) ? <Seg label="Poradie zmien" value={Math.min(ord, orders.length - 1)} onChange={setOrd} opts={orders.map((o, v) => ({ v, t: `najprv $z_${o[0] + 1}$` }))} /> : null}
        <Note ok={W0.end === cur.t}>{W0.path.map(c => `${nm(c)} (${B.toBin(c, k)})`).join(' → ')}. {W0.end === cur.t ? 'Obvod skončil v správnom stave.' : W0.end >= 0 ? `Obvod uviazol v stabilnom stave ${A.names[W0.end]}, mal skončiť v ${cur.t + 1}.` : 'Obvod prešiel nedefinovaným kódom.'}</Note>
        <p>{!I0.race && I0.w[0].path.length <= 2 ? 'Bezsúbehový prechod: mení sa jediná premenná.' : !I0.race ? 'Nepriamy, ale bezsúbehový prechod: v každom kroku sa mení jediná premenná.' : I0.crit ? <b>Kritický súbeh: výsledok závisí od poradia.</b> : 'Nekritický súbeh: pri každom poradí je výsledok správny.'}</p></div></div>}
  </Fig>
}

/* ---------- hazard ---------- */
function Hazard() {
  const [dl, setDl] = useState(4), [fix, setFix] = useState(false), N = 40, T0 = 12, T1 = 28
  const x1 = (t: number) => (t < T0 || t >= T1 ? 1 : 0), nx = (t: number) => 1 - x1(t - dl)
  const sig: [string, (t: number) => number][] = [['x_1', x1], ['\\bar{x_1}', nx], ['x_1x_2', x1], ['\\bar{x_1}x_3', nx], ...(fix ? [['x_2x_3', () => 1] as [string, (t: number) => number]] : []), ['f', t => x1(t) | nx(t) | (fix ? 1 : 0)]]
  const wv = (f: (t: number) => number, y: number) => { let d = `M0 ${y + (f(0) ? 0 : 18)}`; for (let t = 1; t < N; t++) { const x = t * 6; if (f(t) !== f(t - 1)) d += `H${x}V${y + (f(t) ? 0 : 18)}` } return `${d}H${N * 6}` }
  const glitch = B.range(N).filter(t => !sig[sig.length - 1][1](t)).length
  return <Fig wide id="hazard" title="Krátky výpadok na výstupe" how="$x_2 = x_3 = 1$, mení sa len $x_1$. Výstup má ostať stále 1.">
    <div className="two"><div className="stack"><KMap vars={V3} f={B.range(8).map(d => ((d >> 2) & 1 ? (d >> 1) & 1 : d & 1) as B.Tri)} loops={[{ cube: { mask: 6, val: 6 }, c: 0 }, { cube: { mask: 5, val: 1 }, c: 1 }, ...(fix ? [{ cube: { mask: 3, val: 3 }, c: 2 }] : [])]} />
      <p className="big"><T s={`f = x_1x_2 + \\bar{x_1}x_3${fix ? ' + x_2x_3' : ''}`} /></p></div>
      <div className="stack"><div className="waves">{sig.map(([n, f]) => <div key={n} className={cx('wv', n === 'f' && 'main')}><T s={n} /><svg viewBox={`-1 -3 ${N * 6 + 2} 26`} preserveAspectRatio="none" aria-hidden="true"><path d={wv(f, 0)} />{n === 'f' && B.range(N).filter(t => !f(t)).map(t => <rect key={t} className="gl" x={t * 6} y="-3" width="6" height="26" />)}</svg></div>)}</div>
        <Range label="oneskorenie invertora" v={dl} min={0} max={9} onChange={setDl} unit=" ns" />
        <div className="row"><Btn kind="main" on={fix} onClick={() => { setFix(!fix); if (!fix) complete('w:hazard', 8) }}>{fix ? 'Odobrať člen x₂x₃' : 'Pridať člen x₂x₃'}</Btn></div></div></div>
    <Note ok={!glitch}>{glitch ? `Statický hazard: ${glitch} ns je výstup 0. Jednotky v susedných políčkach 3 a 7 nemajú spoločnú konfiguráciu.` : fix ? 'Bez hazardu. Člen x₂x₃ pokrýva obe susedné jednotky a drží výstup na 1 počas celej zmeny.' : 'S ideálnym invertorom hazard nevznikne. Skutočný invertor však vždy nejaké oneskorenie má.'}</Note>
  </Fig>
}
const V3 = ['x1', 'x2', 'x3']

/* ---------- bloky vyššej funkčnosti ---------- */
const SEG7 = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011']
function Blocks() {
  const [b, setB] = useState<'mx' | 'dmx' | 'dc' | 'seg' | 'cmp' | 'fn'>('mx'), [d, setD] = useState(0b0110), [a, setA] = useState(1), [n1, setN1] = useState(5), [n2, setN2] = useState(3), [fn, setFn] = useState(0b00010111)
  const dat = B.range(4).map(i => (d >> (3 - i)) & 1), y = dat[a]
  return <Fig id="blocks" title="Bloky vyššej funkčnosti" how="Meň adresu a sleduj, ktorá cesta je otvorená.">
    <Seg label="Blok" value={b} onChange={setB} opts={[{ v: 'mx', t: 'MX' }, { v: 'dmx', t: 'DMX' }, { v: 'dc', t: 'DC' }, { v: 'seg', t: '7-segment' }, { v: 'cmp', t: 'A : B' }, { v: 'fn', t: 'funkcia v MX' }]} />
    {(b === 'mx' || b === 'dmx' || b === 'dc') && <>
      <div className="ctl2">{b === 'mx' && <Bits v={d} w={4} names={['D_0', 'D_1', 'D_2', 'D_3']} onChange={setD} label="Údajové vstupy" />}{b === 'dmx' && <Bits v={d & 1} w={1} names={['D']} onChange={v => setD((d & 14) | v)} label="Údajový vstup" />}<Bits v={a} w={2} names={['A_1', 'A_0']} onChange={setA} label="Adresa" /></div>
      <Svg w={320} h={200} label={`${b}, adresa ${a}`}><Defs /><Box x={120} y={14} w={80} h={136} s={b === 'mx' ? 'MX' : b === 'dmx' ? 'DMX' : 'DC'} /><W d="M160 184V150" k="c" arrow /><Tx x={172} y={176} a="start" s={`A = ${B.toBin(a, 2)}`} size={14} />
        {b === 'mx' ? <>{dat.map((v, i) => <g key={i}><W d={`M50 ${34 + i * 32}H120`} v={i === a && v} k={i === a ? 'd' : undefined} arrow /><Tx x={36} y={34 + i * 32} s={v} size={16} /></g>)}<W d={`M120 ${34 + a * 32}L200 82`} k="d" v={y} /><W d="M200 82H262" v={y} k="d" arrow /><Tx x={280} y={82} s={`Y = ${y}`} size={16} /></>
          : <>{b === 'dmx' && <><W d="M50 82H120" v={d & 1} k="d" arrow /><Tx x={36} y={82} s={d & 1} size={16} /><W d={`M120 82L200 ${34 + a * 32}`} k="d" v={d & 1} /></>}{B.range(4).map(i => { const v = b === 'dc' ? +(i === a) : i === a ? d & 1 : 0; return <g key={i}><W d={`M200 ${34 + i * 32}H262`} v={v} arrow /><Tx x={284} y={34 + i * 32} s={`Y${i} = ${v}`} size={14} /></g> })}</>}</Svg>
      <Note>{b === 'mx' ? `Adresa ${B.toBin(a, 2)} otvorila vstup D${a}. Zmena ostatných vstupov výstup neovplyvní.` : b === 'dmx' ? `Vstup D ide len na výstup Y${a}, ostatné sú 0.` : `Práve jeden výstup je aktívny, kód 1 zo 4. Presne tak sa vyberá register na zápis.`}</Note></>}
    {b === 'seg' && <><Bits v={n1} w={4} onChange={setN1} label="Číslica BCD" names={['8', '4', '2', '1']} />
      <Svg w={120} h={180} label={n1 < 10 ? `Displej ukazuje ${n1}` : 'Neplatná číslica'} max={130}>{[['M28 14H92', 0], ['M98 20V84', 1], ['M98 96V160', 2], ['M28 166H92', 3], ['M22 96V160', 4], ['M22 20V84', 5], ['M28 90H92', 6]].map(([p, i]) => <path key={i} className={cx('sg', n1 < 10 && SEG7[n1][i as number] === '1' && 'on')} d={p as string} />)}</Svg>
      <Note>{n1 < 10 ? <>Segmenty a až g: <span className="mono">{SEG7[n1]}</span>. Každý segment je samostatná funkcia štyroch premenných.</> : 'Hodnoty 10 až 15 nie sú desiatkové číslice. V mapách segmentov sú to nedefinované body x.'}</Note></>}
    {b === 'cmp' && <><div className="ctl2"><div><p>A = {n1}</p><Bits v={n1} w={4} onChange={setN1} label="Číslo A" /></div><div><p>B = {n2}</p><Bits v={n2} w={4} onChange={setN2} label="Číslo B" /></div></div><div className="lamps"><Lamp label="A < B" v={+(n1 < n2)} /><Lamp label="A = B" v={+(n1 === n2)} /><Lamp label="A > B" v={+(n1 > n2)} /></div><Note>Rozhoduje najvyšší bit, v ktorom sa čísla líšia{n1 !== n2 ? `: bit ${Math.floor(Math.log2(n1 ^ n2))}` : '. Tu sa nelíšia v žiadnom'}. Rovnosť bitu je XNOR.</Note></>}
    {b === 'fn' && <><p>Pravdivostná tabuľka je priamo na údajových vstupoch, adresa sú premenné.</p><Bits v={fn} w={8} onChange={setFn} label="Hodnoty na vstupoch D" names={B.range(8).map(i => `D_${i}`)} />
      <Bits v={n1 & 7} w={3} onChange={setN1} label="Premenné na adrese" names={['x_1', 'x_2', 'x_3']} /><div className="lamps"><Lamp label="f" v={(fn >> (7 - (n1 & 7))) & 1} /></div>
      <Note><p><T s={`f = ${B.dnfTex(B.mdnf(B.range(8).map(i => ((fn >> (7 - i)) & 1) as B.Tri))[0], V3)}`} /></p><p>S menším MX 4 → 1: adresa <T s="x_1x_2" />, na vstupy ide {B.range(4).map(i => { const p = (fn >> (7 - 2 * i)) & 1, q = (fn >> (6 - 2 * i)) & 1; return <span key={i}>{i ? ', ' : ''}<T s={`D_${i} = ${p === q ? p : p ? '\\bar{x_3}' : 'x_3'}`} /></span> })}.</p></Note></>}
  </Fig>
}
void act; void I
export const fsm: Record<string, () => ReactNode> = {
  fsm: () => <FsmSim />, ff: () => <FlipFlop />, vending: () => <Vending />, synth: () => <Synth />, timing: () => <Timing />, fund: () => <Fund />, race: () => <Race />, hazard: () => <Hazard />, blocks: () => <Blocks />,
}
