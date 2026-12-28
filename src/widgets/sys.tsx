// Okruhy 8 až 10
import { useMemo, useState, type ReactNode } from 'react'
import * as A from '../engine/addr'
import * as P from '../engine/pipe'
import { range } from '../engine/bool'
import { toBin } from '../engine/num'
import { Btn, complete, cx, Fig, Note, Range, rint, Scroll, Seg, Sorter } from '../ui/core'
import { Box, Defs, Svg, Tx, W } from '../ui/svg'
import { useRun } from './cpu'

const MEMV = range(32).map(i => (i * 11 + 5) % 32)
function Addr() {
  const [mode, setMode] = useState<A.AMode>('dir'), [n, setN] = useState(12), [r1, setR1] = useState(8), [ri, setRi] = useState(3), pc = 5, md = A.MODES.find(q => q.id === mode)!, e = A.resolve(mode, n, { R: { R1: r1, RI: ri }, pc, mem: MEMV })
  return <Fig wide id="addr" title="Kde je operand?" how="Zmeň spôsob adresovania a sleduj, z čoho sa poskladá efektívna adresa.">
    <Seg label="Spôsob adresovania" value={mode} onChange={setMode} opts={A.MODES.map(q => ({ v: q.id, t: q.name }))} />
    <div className="two"><div className="stack"><p className="big mono">{md.ex(n)}</p><p>{md.formula}. <span className="muted">Použitie: {md.use}.</span></p>
      <div className="kv"><span className={cx(e.regs.includes('R1') && 'hl')}>R1</span><b>{r1}</b><span className={cx(e.regs.includes('RI') && 'hl')}>RI</span><b>{ri}</b><span className={cx(e.regs.includes('PC') && 'hl')}>PC</span><b>{pc}</b></div>
      <Range label="číslo v inštrukcii" v={n} min={0} max={15} onChange={setN} /><Range label="R1" v={r1} min={0} max={15} onChange={setR1} /><Range label="RI" v={ri} min={0} max={15} onChange={setRi} />
      <Note>{e.steps.map(s => <p key={s}>{s}</p>)}<p>Čítaní pamäte pre operand: <b>{e.reads}</b></p></Note></div>
      <div className="memg sm">{MEMV.map((v, i) => <span key={i} className={cx(e.ea === i && 'on', e.touch[0] === i && e.touch.length > 1 && 'pc')}><small>{i}</small><b>{v}</b></span>)}</div></div>
  </Fig>
}
function Stack() {
  const [s, setS] = useState<A.Stk>({ sp: 32, mem: {} }), [ax, setAx] = useState(7), [pc, setPc] = useState(4), [log, setLog] = useState<string[]>([]), [kinds, setK] = useState<string[]>([])
  const say = (t: string) => setLog([t, ...log].slice(0, 5)), depth = 32 - s.sp
  const push = () => { setS(A.push(s, ax)); setK([...kinds, 'u']); say(`PUSH AX: SP ← ${s.sp - 1}, Pamäť[${s.sp - 1}] ← ${ax}`); setAx(rint(1, 30)); setPc(pc + 1) }
  const pop = () => { const [t, v] = A.pop(s); say(`POP AX: AX ← Pamäť[${s.sp}] = ${v}, SP ← ${t.sp}${kinds[kinds.length - 1] === 'r' ? '. Vybral si návratovú adresu, RET už nebude fungovať.' : ''}`); setS(t); setAx(v); setK(kinds.slice(0, -1)); setPc(pc + 1) }
  const call = () => { const to = pc < 40 ? 40 : pc < 60 ? 60 : pc < 80 ? 80 : 40; setS(A.push(s, pc + 1)); setK([...kinds, 'r']); say(`CALL ${to}: Pamäť[${s.sp - 1}] ← ${pc + 1} (návratová adresa), PC ← ${to}`); setPc(to) }
  const ret = () => { const [t, v] = A.pop(s), bad = kinds[kinds.length - 1] === 'u'; say(`RET: PC ← Pamäť[${s.sp}] = ${v}, SP ← ${t.sp}${bad ? '. Pozor, bol to údaj, nie návratová adresa! Program skočil na nezmyselné miesto.' : ''}`); setS(t); setPc(v); setK(kinds.slice(0, -1)) }
  return <Fig wide id="stack" title="Zásobník pod rukou" how="Skús CALL dvakrát za sebou, potom RET. A potom skús PUSH v podprograme a RET bez POP.">
    <div className="two"><div className="stackv" aria-label="Zásobník">{range(7).map(i => 25 + i).map(a => <div key={a} className={cx(a === s.sp && 'sp', a >= s.sp && 'used')}><small>{a}</small><b>{a >= s.sp ? s.mem[a] : ''}</b><em>{a === s.sp ? 'SP' : ''}{a >= s.sp ? (kinds[31 - a] === 'r' ? ' návratová adresa' : ' údaj') : ''}</em></div>)}<p className="muted">{s.sp === 32 ? 'SP = 32, zásobník je prázdny' : 'rastie k nižším adresám'}</p></div>
      <div className="stack"><div className="kv"><span>AX</span><b>{ax}</b><span>SP</span><b>{s.sp}</b><span>PC</span><b>{pc}</b></div>
        <div className="chips"><Btn kind="main" disabled={depth > 6} onClick={push}>PUSH AX</Btn><Btn kind="main" disabled={!depth} onClick={pop}>POP AX</Btn><Btn kind="main" disabled={depth > 6} onClick={call}>CALL</Btn><Btn kind="main" disabled={!depth} onClick={ret}>RET</Btn><Btn onClick={() => { setS({ sp: 32, mem: {} }); setPc(4); setLog([]); setK([]) }}>Reset</Btn></div>
        <ul className="log">{log.map((l, i) => <li key={`${i}${l}`} className={cx(l.includes('.') && l.includes('ozor') && 'bad')}>{l}</li>)}</ul></div></div>
  </Fig>
}
function Io() {
  const [m, setM] = useState<'sep' | 'map'>('map'), [a, setA] = useState(5), [io, setIo] = useState(false), dev = m === 'map' ? a >= 12 : io
  return <Fig id="io" title="Pamäť alebo periféria?" how="Tá istá adresa, iný výklad. Zmeň adresu a typ prístupu.">
    <Seg label="Usporiadanie" value={m} onChange={setM} opts={[{ v: 'map', t: 'pamäťovo mapovaný' }, { v: 'sep', t: 'oddelený' }]} />
    {m === 'sep' && <Seg label="Inštrukcia" value={io ? 1 : 0} onChange={v => setIo(!!v)} opts={[{ v: 0, t: 'MOV AX, [adr]' }, { v: 1, t: 'IN AX, adr' }]} />}
    <Range label="adresa" v={a} min={0} max={15} onChange={setA} />
    <Svg w={340} h={190} label={dev ? 'Odpovie periféria' : 'Odpovie pamäť'}><Defs /><Box x={8} y={70} w={84} h={50} s="Procesor" />
      {m === 'map' ? <><Box x={136} y={70} w={70} h={50} s="adresový" sub="dekodér" k="c" on /><W d="M92 95H136" k="d" arrow v /><W d="M206 84H228V42H250" v={!dev} k="d" arrow /><W d="M206 106H228V150H250" v={dev} k="d" arrow /></> : <><W d="M92 84H170V42H250" v={!dev} k="d" arrow /><W d="M92 106H170V150H250" v={dev} k="d" arrow /><Tx x={180} y={32} s="MEMRD#" size={13} c={cx('sig', !dev && 'on')} /><Tx x={190} y={164} s="IORD#" size={13} c={cx('sig', dev && 'on')} /></>}
      <Box x={250} y={16} w={84} h={52} s="Pamäť" sub={m === 'map' ? '0 až 11' : '0 až 15'} on={!dev} /><Box x={250} y={124} w={84} h={52} s="Periféria" sub={m === 'map' ? '12 až 15' : '0 až 15'} on={dev} /></Svg>
    <Note>{m === 'map' ? <>Adresa {a} patrí {dev ? 'periférii' : 'pamäti'}. Rozhodol o tom adresový dekodér podľa dvoch najvyšších bitov ({toBin(a, 4)}). Inštrukcia je v oboch prípadoch obyčajný MOV.</> : <>Aktívny je {dev ? 'IORD#' : 'MEMRD#'}. Adresa {a} existuje dvakrát, raz v pamäti a raz v priestore V/V. Rozlíši ich inštrukcia.</>}</Note>
  </Fig>
}
function Arbiter() {
  const [pol, setPol] = useState<'fixed' | 'rr'>('fixed'), [rq, setRq] = useState([true, true, true, false]), [last, setLast] = useState(3), [h, setH] = useState<number[]>([]), nm = ['CPU 0', 'CPU 1', 'DMA', 'GPU']
  const g = A.arbitrate(rq, pol, last), cnt = nm.map((_, i) => h.filter(q => q === i).length), starv = rq.map((r, i) => r && h.length >= 6 && !h.slice(-6).includes(i))
  const go = () => { setH([...h.slice(-19), g]); if (g >= 0) setLast(g) }
  return <Fig id="arbiter" title="Arbiter: kto smie teraz?" how="Zapni žiadosti a prideľuj zbernicu. Porovnaj pevnú a rotujúcu prioritu.">
    <Seg label="Priorita" value={pol} onChange={v => { setPol(v); setH([]); setLast(3) }} opts={[{ v: 'fixed', t: 'pevná' }, { v: 'rr', t: 'rotujúca' }]} />
    <div className="arb">{nm.map((n, i) => <div key={n} className={cx(h[h.length - 1] === i && 'on')}><b>{n}</b><Btn on={rq[i]} onClick={() => { setRq(rq.map((q, k) => (k === i ? !q : q))); setH([]) }}>REQ {rq[i] ? '1' : '0'}</Btn><span>pridelené {cnt[i]}×</span>{starv[i] && <em>hladuje</em>}</div>)}</div>
    <div className="row"><Btn kind="main" onClick={go}>Prideliť zbernicu</Btn><Btn onClick={() => setH([])}>Vynulovať</Btn></div>
    <p className="mono">{h.map(q => (q < 0 ? '–' : nm[q])).slice(-8).join(' → ')}</p>
    <Note ok={starv.some(Boolean) ? false : null}>{starv.some(Boolean) ? 'Modul s nízkou prioritou stále žiada, ale na rad sa nedostane. To je hladovanie.' : pol === 'fixed' ? 'Pevná priorita: vždy vyhrá žiadajúci modul najviac vľavo.' : 'Rotujúca priorita: po obslúžení ide modul na koniec poradia, každý sa dostane na rad.'}</Note>
  </Fig>
}

/* ---------- linka ---------- */
function Speedup() {
  const [n, setN] = useState(10), [k, setK] = useState(5), [t, setT] = useState([200, 120, 200, 200, 100]), a = n * k, b = k + n - 1, s = a / b, mx = Math.max(...t), sum = t.reduce((p, q) => p + q, 0), show = Math.min(n, 6)
  return <Fig wide id="speedup" title="Koľko linka ušetrí" how="Meň počet inštrukcií a fáz. Sleduj, k čomu sa zrýchlenie blíži.">
    <div className="ranges"><Range label="počet inštrukcií n" v={n} min={1} max={200} onChange={setN} /><Range label="počet fáz k" v={k} min={2} max={8} onChange={setK} /></div>
    <Scroll label="Prekrývanie fáz"><div className="laundry" style={{ gridTemplateColumns: `repeat(${k + show - 1}, minmax(26px, 1fr))` }}>{range(show).flatMap(i => range(k).map(f => <span key={`${i}-${f}`} className={`f${f % 5}`} style={{ gridRow: i + 1, gridColumn: i + f + 1 }}>{f + 1}</span>))}</div></Scroll>{n > show && <p className="muted">Zobrazených je prvých {show} inštrukcií.</p>}
    <div className="kv"><span>bez linky n · k</span><b>{a}</b><span>s linkou k + n − 1</span><b>{b}</b><span>zrýchlenie S</span><b>{s.toFixed(2).replace('.', ',')}</b></div>
    <div className="meter" role="img" aria-label={`Zrýchlenie ${s.toFixed(2)} z najviac ${k}`}><i style={{ width: `${(s / k) * 100}%` }} /></div>
    <p>Dosiahnuté je {Math.round((s / k) * 100)} % z hranice k = {k}. {n === 1 ? 'Jednu inštrukciu linka nezrýchli vôbec.' : n < k ? 'Program je kratší než linka, zisk je malý.' : ''}</p>
    <details><summary>Prečo takt určuje najpomalšia fáza</summary><div className="ranges">{P.STAGES.map((q, i) => <Range key={q} label={q} v={t[i]} min={50} max={400} step={10} unit=" ps" onChange={v => setT(t.map((o, j) => (j === i ? v : o)))} />)}</div><p>Takt linky je {mx} ps plus réžia registrov, teda najdlhšia fáza ({P.STAGES[t.indexOf(mx)]}). Jedna inštrukcia prejde linkou za 5 · {mx} = {5 * mx} ps, bez linky by to bolo {sum} ps. Jednotlivá inštrukcia je teda {5 * mx > sum ? 'dokonca pomalšia' : 'rovnako rýchla'}, ale hotová je jedna každých {mx} ps namiesto {sum} ps.</p></details>
  </Fig>
}
export function PipeTable({ sim, upto }: { sim: P.Sim; upto?: number }) {
  const cur = upto ?? sim.cycles
  return <Scroll label="Priebeh v linke"><table className="tb pipe"><thead><tr><th>inštrukcia</th>{range(sim.cycles).map(c => <th key={c} className={cx(c + 1 === cur && 'now')}>{c + 1}</th>)}</tr></thead><tbody>{sim.rows.map((r, i) => <tr key={i} className={cx(r.flushed && 'fl')}><th>{r.text}</th>{range(sim.cycles).map(c => { const v = c < cur ? r.cells[c + 1] : undefined, wait = v && r.cells[c] === v && c < cur; return <td key={c} className={cx(v && `s${v}`, wait && 'wait')}>{v ?? ''}</td> })}</tr>)}</tbody></table></Scroll>
}
const EX = [
  { t: 'bez závislostí', s: 'add $1, $2, $3\nsub $4, $5, $6\nor $7, $2, $5' },
  { t: 'add a sub (P11)', s: 'add $1, $2, $3\nsub $4, $1, $5\nand $6, $1, $7' },
  { t: 'load-use', s: 'lw $2, 0($0)\nadd $3, $2, $2\nsw $3, 4($0)' },
  { t: 'skok', s: 'sub $1, $2, $2\nbeq $1, $0, L\nadd $3, $4, $5\nor $6, $4, $5\nL: add $7, $2, $3' },
]
const REGS = { 1: 1, 2: 20, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7 }, MEM0 = { 0: 9, 4: 0 }
function Pipeline() {
  const [e, setE] = useState(1), [src, setSrc] = useState(EX[1].s), [mode, setMode] = useState<P.Mode>('none'), [c, setC] = useState(1), pr = useMemo(() => P.parseMips(src), [src]), bad = pr.errors.length > 0 || !pr.prog.length
  const sim = useMemo(() => (bad ? null : P.simulate(pr.prog, mode, { regs: REGS, mem: MEM0 }, 60)), [pr, mode, bad]), ref = useMemo(() => (bad ? null : P.sequential(pr.prog, { regs: REGS, mem: MEM0 })), [pr, bad])
  const cy = Math.min(c, sim?.cycles ?? 1), ev = sim?.events.filter(q => q.cycle === cy) ?? [], wrong = sim && ref ? range(8).filter(i => sim.regs[i] !== ref.regs[i]) : []
  const [run, setRun] = useRun(() => { if (!sim || cy >= sim.cycles) return false; setC(cy + 1) }, 900)
  const set = (v: string) => { setSrc(v); setC(1); setRun(false) }
  return <Fig wide id="pipeline" title="Emulátor päťfázovej linky" how="Napíš vlastný program (add, sub, and, or, slt, addi, lw, sw, beq, nop) a porovnaj riešenia hazardov.">
    <Seg label="Príklad" value={e} onChange={v => { setE(v); set(EX[v].s) }} opts={EX.map((q, v) => ({ v, t: q.t }))} />
    <div className="two"><label className="ta"><span>Program</span><textarea rows={6} value={src} spellCheck={false} autoCapitalize="off" onChange={q => set(q.target.value)} /></label>
      <div className="stack"><Seg label="Ochrana pred hazardom" value={mode} onChange={v => { setMode(v); setC(1) }} opts={[{ v: 'none', t: 'žiadna' }, { v: 'stall', t: 'čakanie' }, { v: 'fwd', t: 'obchádzanie' }]} />
        {bad ? <Note ok={false}>{pr.errors.length ? pr.errors.map(q => <p key={q}>{q}</p>) : 'Program je prázdny.'}</Note> : sim && <><div className="row"><Btn disabled={cy <= 1} onClick={() => { setRun(false); setC(cy - 1) }}>Späť</Btn><Btn kind="main" disabled={cy >= sim.cycles} onClick={() => { setRun(false); setC(cy + 1) }}>Takt</Btn><Btn disabled={cy >= sim.cycles} onClick={() => setRun(!run)}>{run ? 'Pauza' : 'Spustiť'}</Btn><Btn onClick={() => { setRun(false); setC(sim.cycles) }}>Celý priebeh</Btn></div>
          <Note ok={ev.some(q => q.kind === 'stale') ? false : null}><p><b>Takt {cy} z {sim.cycles}.</b> {ev.length ? '' : 'Bez hazardu.'}</p>{ev.map((q, i) => <p key={i}>{q.text}</p>)}</Note></>}</div></div>
    {sim && !bad && <><PipeTable sim={sim} upto={cy} />
      {cy === sim.cycles && <Note ok={!wrong.length}>{wrong.length ? <>Výsledok je nesprávny. {wrong.map(i => `$${i} = ${sim.regs[i]}, malo byť ${ref!.regs[i]}`).join('; ')}. Bez ochrany treba {P.insertNops(pr.prog).nops} × NOP.</> : <>Výsledok je správny, {sim.cycles} taktov. Bez hazardov by stačilo {5 + sim.done - 1}.</>}</Note>}</>}
    <p className="muted">Počiatočné hodnoty: $2 = 20, ostatné $n = n, M[0] = 9. Emulátor rozhoduje skok v EX a zahodí dve neskoršie inštrukcie. To je zjednodušenie nad rámec slajdov.</p>
  </Fig>
}
const NG = [
  { t: 'P11 s. 18', s: ['lw $2, 0($1)', 'add $3, $2, $4', 'lw $5, 4($1)', 'add $6, $5, $4'] },
  { t: 'ťažší', s: ['lw $2, 0($1)', 'sub $3, $2, $4', 'addi $5, $4, 1', 'or $6, $4, $1', 'sw $3, 8($1)'] },
  { t: 'reťaz', s: ['add $2, $1, $1', 'add $3, $2, $1', 'lw $4, 0($1)', 'addi $5, $1, 4', 'sw $5, 4($1)'] },
]
const perms = (n: number): number[][] => (n ? perms(n - 1).flatMap(p => range(n).map(i => [...p.slice(0, i), n - 1, ...p.slice(i)])) : [[]])
const dep = (a: P.Ins, b: P.Ins) => { const wa = P.writes(a), wb = P.writes(b); return (!!wa && (P.reads(b).includes(wa) || wa === wb)) || (!!wb && P.reads(a).includes(wb)) || ((a.op === 'sw' && (b.op === 'sw' || b.op === 'lw') || a.op === 'lw' && b.op === 'sw') && a.rs === b.rs && a.imm === b.imm) }
export const legal = (pr: P.Ins[], o: number[]) => pr.every((_, i) => pr.every((_, j) => i >= j || !dep(pr[i], pr[j]) || o.indexOf(i) < o.indexOf(j)))
export const bestNops = (pr: P.Ins[]) => Math.min(...perms(pr.length).filter(o => legal(pr, o)).map(o => P.insertNops(o.map(i => pr[i])).nops))
function NopGame() {
  const [g, setG] = useState(0), pr = useMemo(() => P.parseMips(NG[g].s.join('\n')).prog, [g]), [o, setO] = useState(range(4)), base = P.insertNops(pr), best = useMemo(() => bestNops(pr), [pr])
  const ok = o.length === pr.length, cur = P.insertNops((ok ? o : range(pr.length)).map(i => pr[i])), lg = ok && legal(pr, o), cyc = (n: number) => 5 + pr.length + n - 1
  const mv = (i: number, d: number) => { const n = o.slice();[n[i], n[i + d]] = [n[i + d], n[i]]; setO(n); if (legal(pr, n) && P.insertNops(n.map(q => pr[q])).nops === best) complete('w:nopgame', 15, 2) }
  let q = -1
  return <Fig id="nopgame" title="Preusporiadaj program" how="Posúvaj inštrukcie tak, aby bolo treba čo najmenej NOP, ale výsledok sa nezmenil.">
    <Seg label="Program" value={g} onChange={v => { setG(v); setO(range(NG[v].s.length)) }} opts={NG.map((x, v) => ({ v, t: x.t }))} />
    <ol className="prog">{cur.prog.map((x, i) => { if (x.op === 'nop') return <li key={i} className="nop">nop</li>; q++; const k = q; return <li key={i}><span className="mono">{x.text}</span><Btn kind="ghost" disabled={k === 0} label={`Posunúť vyššie: ${x.text}`} onClick={() => mv(k, -1)}>↑</Btn><Btn kind="ghost" disabled={k === pr.length - 1} label={`Posunúť nižšie: ${x.text}`} onClick={() => mv(k, 1)}>↓</Btn></li> })}</ol>
    <Note ok={!lg ? false : cur.nops === best ? true : null}>{!lg ? 'Toto poradie mení výsledok: niektorá inštrukcia číta register skôr alebo neskôr, než mala.' : <>NOP: <b>{cur.nops}</b>, spolu {cyc(cur.nops)} taktov. Pôvodné poradie potrebuje {base.nops} NOP a {cyc(base.nops)} taktov. {cur.nops === best ? 'Lepšie sa to už nedá.' : 'Dá sa to ešte zlepšiť.'}</>}</Note>
  </Fig>
}

/* ---------- moderné architektúry ---------- */
function CpuGpu() {
  const [n, setN] = useState(64), [cp, setCp] = useState(20), cpu = Math.ceil(n / 4), gpu = cp + Math.ceil(n / 32) * 4, mx = Math.max(cpu, gpu)
  return <Fig id="cpugpu" title="Kedy sa GPU oplatí" how="CPU: 4 rýchle jadrá, úloha trvá 1 krok. GPU: 32 pomalých, úloha trvá 4 kroky, ale údaje treba najprv skopírovať.">
    <Range label="počet rovnakých nezávislých úloh" v={n} min={4} max={1024} step={4} onChange={setN} /><Range label="kopírovanie cez PCIe" v={cp} min={0} max={100} onChange={setCp} unit=" krokov" />
    <div className="bars"><span>CPU</span><div><i className="b1" style={{ width: `${(cpu / mx) * 100}%` }} /></div><b>{cpu}</b><span>GPU</span><div><i className="b3" style={{ width: `${(cp / mx) * 100}%` }} /><i className="b2" style={{ width: `${((gpu - cp) / mx) * 100}%` }} /></div><b>{gpu}</b></div>
    <p className="leg"><i className="b1" />výpočet CPU <i className="b3" />kopírovanie <i className="b2" />výpočet GPU</p>
    <Note>{cpu < gpu ? 'Vyhráva CPU. Údajov je málo, réžia kopírovania prevýši výpočet.' : cpu === gpu ? 'Rovnako rýchle.' : `Vyhráva GPU, ${(cpu / gpu).toFixed(1).replace('.', ',')}-krát.`} Prvá úloha je však na CPU hotová po 1 kroku, na GPU až po {cp + 4}. To je latencia. Čísla sú zvolené na ukážku.</Note>
  </Fig>
}
function Warp() {
  const [a, setA] = useState([3, -1, 5, 2, -4, 7, -2, 1]), [i, setI] = useState(0), pos = a.map(v => v > 0), mixed = pos.some(Boolean) && pos.some(v => !v)
  const st = [{ t: 'if (a[i] > 0)', m: a.map(() => true) }, ...(pos.some(Boolean) ? [{ t: 'b[i] = a[i] * 2', m: pos }] : []), ...(pos.some(v => !v) ? [{ t: 'b[i] = 0', m: pos.map(v => !v) }] : []), { t: 'spoločné pokračovanie', m: a.map(() => true) }], k = Math.min(i, st.length - 1), body = st.slice(1, -1), use = body.reduce((s, q) => s + q.m.filter(Boolean).length, 0) / (8 * body.length)
  return <Fig id="warp" title="Divergencia vo warpe" how="Osem vlákien, jedna spoločná inštrukcia. Ťuknutím zmeň znamienko údaja.">
    <div className="warp">{a.map((v, j) => <button type="button" key={j} className={cx(st[k].m[j] && 'on')} aria-label={`vlákno ${j}, hodnota ${v}`} onClick={() => { setA(a.map((q, z) => (z === j ? -q : q))); setI(0) }}><small>v{j}</small><b>{String(v).replace('-', '−')}</b><em>{st[k].m[j] ? 'beží' : 'maska'}</em></button>)}</div>
    <Note><p className="mono">{k + 1}. {st[k].t}</p><p>{st[k].m.filter(Boolean).length} z 8 vlákien pracuje. {mixed ? 'Vetvy sa vykonajú po sebe, spolu dva kroky.' : 'Všetky vlákna idú rovnakou vetvou, divergencia nevznikla.'} Využitie vo vetvách: <b>{Math.round(use * 100)} %</b>.</p></Note>
    <div className="row"><Btn kind="main" onClick={() => setI((k + 1) % st.length)}>{k + 1 < st.length ? 'Ďalšia inštrukcia' : 'Od začiatku'}</Btn></div>
  </Fig>
}
const TREE: Record<string, { q: string; y: string; n: string }> = {
  a: { q: 'Sú to tisíce rovnakých nezávislých výpočtov?', y: 'b', n: 'CPU' }, b: { q: 'Vyrobí sa v miliónoch kusov a algoritmus sa už nezmení?', y: 'ASIC', n: 'c' }, c: { q: 'Treba presné časovanie alebo vlastné rozhranie?', y: 'FPGA', n: 'GPU' },
}
const CASES: [string, string, string][] = [
  ['operačný systém a webový server', 'CPU', 'veľa rôznorodých úloh s podmienkami'], ['trénovanie neurónovej siete', 'GPU', 'tisíce rovnakých násobení, algoritmus sa mení'], ['dekodér videa v každom mobile', 'ASIC', 'milióny kusov, algoritmus je daný normou'], ['spracovanie sieťových paketov s presným časovaním', 'FPGA', 'vlastné rozhranie a pevná odozva'], ['prototyp nového čipu', 'FPGA', 'obvod treba meniť'], ['prekladač', 'CPU', 'každý krok závisí od predošlého'], ['simulácia počasia', 'GPU', 'rovnaký výpočet v každom bode mriežky'], ['výpočet v Google TPU', 'ASIC', 'čip navrhnutý na jedinú úlohu'],
]
function Chooser() {
  const [ci, setCi] = useState(0), [p, setP] = useState('a'), [path, setPath] = useState<string[]>([]), C = CASES[ci], leaf = !TREE[p]
  const go = (y: boolean) => { const t = TREE[p], n = y ? t.y : t.n; setPath([...path, `${t.q} ${y ? 'Áno' : 'Nie'}.`]); setP(n); if (!TREE[n] && n === C[1]) complete(`w:chooser-${ci}`, 5, 1) }
  const next = (i: number) => { setCi(i); setP('a'); setPath([]) }
  return <Fig id="chooser" title="Vyber hardvér pre úlohu" how="Odpovedaj na otázky rozhodovacieho stromu z prednášky.">
    <p className="big">{C[0]}</p><ol className="log">{path.map(q => <li key={q}>{q}</li>)}</ol>
    {!leaf ? <><p><b>{TREE[p].q}</b></p><div className="row"><Btn kind="main" onClick={() => go(true)}>Áno</Btn><Btn kind="main" onClick={() => go(false)}>Nie</Btn></div></> : <Note ok={p === C[1]}>{p === C[1] ? `${p}. Sedí: ${C[2]}.` : `Vyšlo ti ${p}, vhodnejšie je ${C[1]}: ${C[2]}.`}</Note>}
    <div className="row"><Btn onClick={() => next(ci)}>Znova</Btn><Btn onClick={() => next((ci + 1) % CASES.length)}>Ďalšia úloha</Btn></div>
  </Fig>
}
function Qubit() {
  const [p, setP] = useState(50), [ent, setEnt] = useState(0), [h, setH] = useState<number[]>([0, 0, 0, 0])
  const shot = (n: number) => { const c = h.slice(); for (let i = 0; i < n; i++) { const a = +(Math.random() * 100 < p), b = ent ? a : +(Math.random() * 100 < p); c[a * 2 + b]++ } setH(c) }
  const sum = h.reduce((a, b) => a + b, 0), one = ent < 0
  void one
  return <Fig id="qubit" title="Prečo sa kvantový výpočet opakuje" how="Jedno meranie je náhodné. Až veľa meraní ukáže rozdelenie. Zapni previazanie a sleduj, ktoré výsledky zmiznú.">
    <Range label="pravdepodobnosť, že qubit vyjde 1" v={p} min={0} max={100} unit=" %" onChange={v => { setP(v); setH([0, 0, 0, 0]) }} />
    <Seg label="Dvojica qubitov" value={ent} onChange={v => { setEnt(v); setH([0, 0, 0, 0]) }} opts={[{ v: 0, t: 'nezávislé' }, { v: 1, t: 'previazané' }]} />
    <div className="row"><Btn kind="main" onClick={() => shot(1)}>Zmerať raz</Btn><Btn onClick={() => shot(1000)}>Zmerať 1000-krát</Btn><Btn onClick={() => setH([0, 0, 0, 0])}>Vynulovať</Btn></div>
    <div className="bars">{h.flatMap((c, i) => [<span key={`a${i}`} className="mono">{toBin(i, 2)}</span>, <div key={`b${i}`}><i className="b1" style={{ width: `${sum ? (c / sum) * 100 : 0}%` }} /></div>, <b key={`c${i}`}>{c}</b>])}</div>
    <Note>{sum === 0 ? 'Zatiaľ žiadne meranie.' : sum < 20 ? 'Z pár meraní sa nedá povedať nič. Každé dalo obyčajné 0 a 1, nikdy „zmes“.' : ent ? 'Výsledky 01 a 10 nenastali ani raz: keď poznáš jeden qubit, poznáš aj druhý.' : 'Rozdelenie sa ustaľuje. Výsledkom programu je práve toto rozdelenie, nie jedno číslo.'}</Note>
  </Fig>
}
export const sys: Record<string, () => ReactNode> = {
  addr: () => <Addr />, stack: () => <Stack />, io: () => <Io />, arbiter: () => <Arbiter />, speedup: () => <Speedup />, pipeline: () => <Pipeline />, nopgame: () => <NopGame />, cpugpu: () => <CpuGpu />, warp: () => <Warp />, chooser: () => <Chooser />, qubit: () => <Qubit />,
  'sort-cpu': () => <Sorter id="sort-cpu" title="Ktorej architektúre to patrí?" groups={['x86-64', 'ARM', 'RISC-V']} items={[['inštrukcie 1 až 15 bajtov', 0], ['16 všeobecných registrov', 0], ['31 všeobecných registrov', 1], ['32 registrov, x0 je vždy 0', 2], ['otvorený štandard', 2], ['výrobcovia Intel a AMD', 0], ['licencia od firmy Arm', 1], ['mobily a Apple Mac', 1], ['CISC navonok, µop vnútri', 0], ['výskum a vnorené systémy', 2]]} />,
}
