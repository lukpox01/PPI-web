// Okruh 6: od sčítačky k procesoru
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { addSub, alu, signed, toBin, type AluOp } from '../engine/num'
import { range } from '../engine/bool'
import * as C from '../engine/cpu4'
import { Bits, Btn, complete, cx, Fig, Lamp, Note, Pick, Scroll, Seg } from '../ui/core'
import { Box, Defs, Dot, G, Svg, Tx, W } from '../ui/svg'

const sg = (x: number) => String(signed(x, 4)).replace('-', '−')
/** Opakuje krok, kým beží. */
export function useRun(step: () => boolean | void, ms: number): [boolean, (v: boolean) => void] {
  const [on, set] = useState(false), f = useRef(step); f.current = step
  useEffect(() => { if (!on) return; const t = setInterval(() => { if (f.current() === false) set(false) }, ms); return () => clearInterval(t) }, [on, ms])
  return [on, set]
}

function Adder() {
  const [lv, setLv] = useState<'ha' | 'fa' | 'n'>('ha'), [i, setI] = useState(6), [a, setA] = useState(6), [b, setB] = useState(3), [M, setM] = useState(0)
  const A = (i >> 2) & 1, B = (i >> 1) & 1, c = i & 1, x = A ^ B, r = addSub(a, b, !!M, 4)
  return <Fig wide id="adder" title="Sčítačka po stupňoch" how="Od dvoch hradiel k obvodu, ktorý sčíta aj odčíta.">
    <Seg label="Stupeň" value={lv} onChange={setLv} opts={[{ v: 'ha', t: 'polovičná' }, { v: 'fa', t: 'úplná' }, { v: 'n', t: '4-bitová s režimom M' }]} />
    {lv === 'ha' && <><Bits v={i >> 1} w={2} names={['A', 'B']} onChange={v => setI((v << 1) | c)} label="Vstupy" />
      <Svg w={300} h={150} label={`S = ${x}, C = ${A & B}`}><Tx x={10} y={32} s="A" size={15} /><Tx x={10} y={54} s="B" size={15} /><W d="M20 32H120" v={A} /><W d="M20 54H120" v={B} /><Dot x={70} y={32} v={A} /><Dot x={50} y={54} v={B} /><W d="M70 32V104H120" v={A} /><W d="M50 54V126H120" v={B} />
        <G x={120} y={23} s="=1" v={x} /><G x={120} y={95} s="&" v={A & B} /><W d="M154 43H230" v={x} /><W d="M154 115H230" v={A & B} /><Tx x={240} y={43} a="start" s={`S = ${x}`} size={16} /><Tx x={240} y={115} a="start" s={`C = ${A & B}`} size={16} /></Svg>
      <Note>{A} + {B} = {A + B}. {A && B ? 'Výsledok 2 sa do jedného bitu nezmestí, preto S = 0 a prenos C = 1.' : 'Zmestí sa do jedného bitu.'} Prenos z nižšieho bitu tento obvod prijať nevie.</Note></>}
    {lv === 'fa' && <><Bits v={i} w={3} names={['A', 'B', 'C_{in}']} onChange={setI} label="Vstupy" />
      <Svg w={350} h={184} label={`S = ${x ^ c}, Cout = ${(A & B) | (c & x)}`}><Tx x={10} y={24} s="A" size={15} /><Tx x={10} y={46} s="B" size={15} /><Tx x={12} y={86} s="Cin" size={14} />
        <W d="M22 24H80" v={A} /><W d="M22 46H80" v={B} /><G x={80} y={15} s="=1" v={x} /><W d="M114 35H186" v={x} /><Dot x={150} y={35} v={x} /><W d="M30 86H166V57H186" v={c} /><Dot x={134} y={86} v={c} /><G x={186} y={26} s="=1" v={x ^ c} /><W d="M220 46H296" v={x ^ c} /><Tx x={302} y={46} a="start" s={`S = ${x ^ c}`} size={15} />
        <W d="M150 35V104H186" v={x} /><W d="M134 86V124H186" v={c} /><G x={186} y={94} s="&" v={c & x} /><Dot x={62} y={24} v={A} /><Dot x={46} y={46} v={B} /><W d="M62 24V146H80" v={A} /><W d="M46 46V166H80" v={B} /><G x={80} y={136} s="&" v={A & B} />
        <W d="M220 114H236V126H250" v={c & x} /><W d="M114 156H236V146H250" v={A & B} /><G x={250} y={116} s="1" v={(A & B) | (c & x)} /><W d="M284 136H296" v={(A & B) | (c & x)} /><Tx x={300} y={136} a="start" s={`Co = ${(A & B) | (c & x)}`} size={14} /></Svg>
      <Note>{A} + {B} + {c} = {A + B + c}, dvojkovo {toBin(A + B + c, 2)}. {A & B ? 'Prenos vznikol priamo z A a B.' : c & x ? 'Prenos prešiel z nižšieho bitu, lebo A a B sú rôzne.' : 'Prenos nevznikol.'}</Note></>}
    {lv === 'n' && <><div className="ctl2"><div><p>A = {a} <span className="muted">({sg(a)})</span></p><Bits v={a} w={4} onChange={setA} label="Číslo A" /></div><div><p>B = {b} <span className="muted">({sg(b)})</span></p><Bits v={b} w={4} onChange={setB} label="Číslo B" /></div></div>
      <Seg label="Režim" value={M} onChange={setM} opts={[{ v: 0, t: 'M = 0, sčíta' }, { v: 1, t: 'M = 1, odčíta' }]} />
      <Svg w={350} h={190} label={`Výsledok ${toBin(r.r, 4)}`}>
        {r.bits.map((q, k) => { const X = 262 - k * 78; return <g key={k}><Tx x={X + 14} y={10} s={`A${k}=${q.a}`} size={13} c="mono" /><Tx x={X + 52} y={10} s={`B${k}=${q.b}`} size={13} c="mono" /><W d={`M${X + 14} 20V92`} v={q.a} /><W d={`M${X + 52} 20V36`} v={q.b} /><G x={X + 38} y={36} w={28} h={28} s="=1" v={q.bx} /><W d={`M${X + 52} 64V92`} v={q.bx} /><Box x={X} y={92} w={64} h={40} s="Σ" /><W d={`M${X + 32} 132V158`} v={q.s} /><Tx x={X + 32} y={172} s={`S${k} = ${q.s}`} size={14} c="mono" /><W d={`M${X} 112H${X - 14}`} v={q.cout} />{k < 3 && <Tx x={X - 7} y={104} s={q.cout} size={13} c="mono" />}</g> })}
        <W d="M340 112H326" v={M} /><Tx x={334} y={126} s={`M`} size={13} /><Tx x={8} y={96} s={`C`} size={13} /><Tx x={8} y={112} s={r.flags.C} size={14} c="mono" /></Svg>
      <Note>{M ? <>{a} − {b}: B sa invertuje na {toBin(15 - b, 4)} a najnižší stupeň dostane C₀ = 1. Výsledok {toBin(r.r, 4)} = {r.r}, v doplnkovom kóde {sg(r.r)}.</> : <>{a} + {b} = {a + b}. Výsledok {toBin(r.r, 4)}{r.flags.C ? ' a prenos C = 1, lebo sa nezmestil do štyroch bitov' : ''}.</>} Prenos prešiel cez {r.bits.filter(q => q.cout).length} zo štyroch stupňov.</Note></>}
  </Fig>
}
const OPS: AluOp[] = ['ADD', 'SUB', 'AND', 'OR']
function Alu() {
  const [a, setA] = useState(7), [b, setB] = useState(1), [op, setOp] = useState<AluOp>('ADD'), r = alu(op, a, b, 4), f = r.flags
  return <Fig id="alu" title="Štvorbitová ALU" how="Všetky štyri výsledky vznikajú naraz, multiplexor jeden vyberie. Skús nastaviť V = 1 a C = 0.">
    <div className="ctl2"><div><p>A = {a} <span className="muted">({sg(a)})</span></p><Bits v={a} w={4} onChange={setA} label="Číslo A" /></div><div><p>B = {b} <span className="muted">({sg(b)})</span></p><Bits v={b} w={4} onChange={setB} label="Číslo B" /></div></div>
    <div className="alur">{OPS.map((o, i) => <button type="button" key={o} aria-pressed={o === op} className={cx(o === op && 'on')} onClick={() => setOp(o)}><span>{o}</span><b className="mono">{toBin(alu(o, a, b, 4).r, 4)}</b><small>výber {toBin(i, 2)}</small></button>)}</div>
    <div className="lamps">{(['Z', 'N', 'C', 'V'] as const).map(k => <Lamp key={k} label={k} v={f[k]} />)}</div>
    <Note>Výsledok {toBin(r.r, 4)}: bez znamienka {r.r}, so znamienkom {sg(r.r)}. {f.V ? 'V = 1: ako číslo so znamienkom je výsledok nesprávny. ' : ''}{f.C && op === 'ADD' ? 'C = 1: ako číslo bez znamienka sa nezmestil. ' : ''}{op === 'SUB' ? (f.C ? 'C = 1: výpožička nenastala, A ≥ B. ' : 'C = 0: nastala výpožička, A < B. ') : ''}{f.Z ? 'Z = 1: výsledok je nula.' : ''}{op === 'AND' || op === 'OR' ? ' Pri logických operáciách C a V nemajú význam.' : ''}</Note>
  </Fig>
}
const SRC = ['R_3', 'R_2', 'R_1', 'R_0', 'C_{out}', 'C_3', 'A_3', 'B_3']
const GT: Record<string, (v: number[]) => number> = { vodič: v => v[0], AND: v => +v.every(Boolean), OR: v => +v.some(Boolean), NOR: v => +!v.some(Boolean), NAND: v => +!v.every(Boolean), XOR: v => v.reduce((a, b) => a ^ b, 0) }
const FQ = { Z: 'Výsledok je nula', N: 'Výsledok je záporný', C: 'Prenos z najvyššieho bitu', V: 'Pretečenie so znamienkom' }
function FlagCircuit() {
  const [k, setK] = useState<keyof typeof FQ>('Z'), [sel, setSel] = useState<number[]>([]), [g, setG] = useState('AND'), [ok, setOk] = useState<Record<string, boolean>>({}), [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const go = (q: keyof typeof FQ) => { setK(q); setSel([]); setMsg(null) }
  const check = () => {
    if (g === 'vodič' && sel.length !== 1) return setMsg({ ok: false, t: 'Vodič prenesie len jeden signál.' })
    for (const sub of [false, true]) for (const a of range(16)) for (const b of range(16)) {
      const r = addSub(a, b, sub, 4), q = [r.bits[3].s, r.bits[2].s, r.bits[1].s, r.bits[0].s, r.bits[3].cout, r.bits[3].cin, r.bits[3].a, r.bits[3].b], y = GT[g](sel.map(i => q[i]))
      if (y !== r.flags[k]) return setMsg({ ok: false, t: `Nesedí napríklad pre ${toBin(a, 4)} ${sub ? '−' : '+'} ${toBin(b, 4)} = ${toBin(r.r, 4)}: tvoj obvod dá ${y}, ale ${k} má byť ${r.flags[k]}.` })
    }
    const n = { ...ok, [k]: true }; setOk(n); setMsg({ ok: true, t: `Správne pre všetkých 512 kombinácií vstupov a oba režimy.` })
    if (Object.keys(n).length === 4) complete('w:flagcircuit', 20)
  }
  return <Fig id="flagcircuit" title="Doplň príznakový obvod" how="Vyber signály z ALU a jedno hradlo, ktoré z nich vypočíta príznak.">
    <Seg label="Príznak" value={k} onChange={go} opts={(Object.keys(FQ) as (keyof typeof FQ)[]).map(v => ({ v, t: ok[v] ? `${v} ✓` : v }))} />
    <p>{FQ[k]}. Ktoré signály vstupujú do hradla?</p>
    <div className="chips">{SRC.map((s, i) => <Btn key={s} on={sel.includes(i)} onClick={() => { setSel(sel.includes(i) ? sel.filter(q => q !== i) : [...sel, i]); setMsg(null) }}><span className="mono">{s.replace(/[_{}]/g, '')}</span></Btn>)}</div>
    <Seg label="Hradlo" value={g} onChange={v => { setG(v); setMsg(null) }} opts={Object.keys(GT).map(v => ({ v, t: v }))} />
    <p className="mono">{k} = {sel.length ? (g === 'vodič' ? sel.map(i => SRC[i]).join(' ') : `${g}(${sel.map(i => SRC[i]).join(', ')})`).replace(/[_{}]/g, '') : '?'}</p>
    <div className="row"><Btn kind="main" disabled={!sel.length} onClick={check}>Otestovať obvod</Btn></div>
    {msg && <Note ok={msg.ok}>{msg.t}</Note>}<p className="muted">C₃ je prenos do najvyššieho stupňa, Cout prenos z neho.</p>
  </Fig>
}
function RegFile() {
  const [R, setR] = useState([5, 0, 12, 7]), [d, setD] = useState(9), [wa, setWa] = useState(1), [ra, setRa] = useState(2), [wr, setWr] = useState(1), [m, setM] = useState('')
  return <Fig id="regfile" title="Pole štyroch registrov" how="Dekodér vyberá register na zápis, multiplexor register na čítanie.">
    <div className="ctl2"><div><p>údaj na zápis: {d}</p><Bits v={d} w={4} onChange={setD} label="Údaj" /></div><div><p>adresa zápisu</p><Bits v={wa} w={2} onChange={setWa} label="Adresa zápisu" /></div><div><p>adresa čítania</p><Bits v={ra} w={2} onChange={setRa} label="Adresa čítania" /></div><div><p>WRITE</p><Bits v={wr} w={1} onChange={setWr} label="WRITE" /></div></div>
    <Svg w={340} h={190} label="Pole registrov"><Defs /><Box x={6} y={26} w={56} h={150} s="DC" k="c" /><Box x={272} y={26} w={56} h={150} s="MX" />
      {R.map((v, i) => <g key={i}><W d={`M62 ${44 + i * 38}H112`} k="c" v={wr && wa === i} arrow /><Box x={112} y={28 + i * 38} w={110} h={32} s={`R${i} = ${toBin(v, 4)}`} on={(wr && wa === i) || ra === i} /><W d={`M222 ${44 + i * 38}H272`} v={ra === i} arrow /></g>)}<Tx x={34} y={12} s={`zápis ${toBin(wa, 2)}`} size={13} c="mut" /><Tx x={296} y={12} s={`čítaj ${toBin(ra, 2)}`} size={13} c="mut" /></Svg>
    <div className="row"><Btn kind="main" onClick={() => { if (wr) { setR(R.map((v, i) => (i === wa ? d : v))); setM(`R${wa} ← ${d}.`) } else setM('WRITE = 0, nič sa nezapísalo.') }}>Hrana CLK</Btn></div>
    <Note>Na výstupe je R{ra} = {R[ra]}. Čítanie prebieha stále, hodiny naň netreba. {m}</Note>
  </Fig>
}
function Accu() {
  const P = [[1, 3], [1, 4], [1, 2], [0, 5]], [acc, setAcc] = useState(0), [w, setW] = useState(1), [b, setB] = useState(3), [h, setH] = useState<number[][]>([])
  const nx = w ? (acc + b) & 15 : acc
  return <Fig id="accu" title="ALU a akumulátor" how="Register si drží medzivýsledok a vracia ho na vstup A. Prejdi štyri takty zo slajdu.">
    <Svg w={340} h={150} label={`ACC = ${acc}`}><Defs /><Box x={20} y={16} w={90} h={44} s="B" sub={b} /><path className="aluS" d="M150 20H210L236 70V80L210 130H150V90L166 75L150 60Z" /><Tx x={198} y={75} s="+" size={22} /><Box x={256} y={52} w={74} h={46} s="ACC" sub={acc} on={!!w} />
      <W d="M110 38H150" k="d" arrow /><W d="M236 75H256" k="d" arrow v={!!w} /><W d="M293 98V142H130V110H150" k="d" arrow /></Svg>
    <div className="ctl2"><div><p>B = {b}</p><Bits v={b} w={4} onChange={setB} label="Vstup B" /></div><div><p>WRITE</p><Bits v={w} w={1} onChange={setW} label="WRITE" /></div></div>
    <div className="row"><Btn kind="main" onClick={() => { setH([...h.slice(-7), [w, b, acc, nx]]); setAcc(nx); const q = P[(h.length + 1) % 4]; setW(q[0]); setB(q[1]) }}>Takt</Btn><Btn onClick={() => { setAcc(0); setH([]); setW(1); setB(3) }}>Vynulovať</Btn></div>
    <Note>ALU práve počíta {acc} + {b} = {(acc + b) & 15}. {w ? `Po hrane bude v ACC ${nx}.` : 'WRITE = 0, takže ACC výsledok neprevezme.'}</Note>
    {h.length > 0 && <Scroll label="Priebeh"><table className="tb"><thead><tr><th>WRITE</th><th>B</th><th>ACC pred</th><th>ACC po</th></tr></thead><tbody>{h.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></Scroll>}
  </Fig>
}

/* ---------- 4-bitový procesor ---------- */
export function Cpu4View({ s, fx, hero }: { s: C.Cpu4; fx?: C.Fx; hero?: boolean }) {
  const on = (k: string) => !!fx?.on.includes(k), op = s.ir >> 2
  return <Svg w={360} h={300} label="Schéma 4-bitového procesora" max={hero ? 620 : 520}><Defs />
    <W d="M68 28H96" v={on('w-pc')} k="d" arrow /><W d="M214 28H244" v={on('w-prog')} k="d" arrow /><W d="M262 48V106H50V120" v={on('w-ir')} k="c" arrow /><W d="M30 120V48" v={on('w-jmp')} k="c" arrow />
    <W d="M146 164V196" v={on('w-a')} k="d" arrow /><W d="M250 160H210V196" v={on('w-b')} k="d" arrow /><W d="M178 246V286" v={on('w-out')} k="d" /><W d="M178 286H100V144H112" v={on('w-acc-in')} k="d" arrow /><W d="M178 286H301V211" v={on('w-mem-in')} k="d" arrow /><W d="M134 230H92" v={on('w-flags')} k="d" arrow /><W d="M50 224V206" k="c" arrow />
    <Box x={8} y={8} w={60} h={40} s="PC" sub={toBin(s.pc, 2)} on={on('pc')} />
    <g className={cx('bx', on('prog') && 'on')}><rect x="96" y="4" width="118" height="94" rx="4" /><Tx x={155} y={14} s="Pamäť programu" size={13} c="mut" />{s.prog.map((w, i) => <g key={i} className={cx('mr', on(`p${i}`) && 'on')}><rect x="99" y={24 + i * 18} width="112" height="18" /><Tx x={106} y={33 + i * 18} a="start" s={`${i}  ${toBin(w, 4)}`} size={13} c="mono" /><Tx x={206} y={33 + i * 18} a="end" s={C.dis4(w)} size={13} /></g>)}</g>
    <Box x={244} y={8} w={108} h={40} s="IR" sub={`${toBin(op, 2)} ${toBin(s.ir & 3, 2)}`} on={on('ir')} />
    <Box x={8} y={120} w={84} h={86} s="Riadiaca" sub="jednotka" on={on('cu')} k="c" />
    <Box x={8} y={224} w={84} h={44} s="Z N C V" sub={`${s.flags.Z} ${s.flags.N} ${s.flags.C} ${s.flags.V}`} on={on('flags')} />
    <Box x={112} y={124} w={68} h={40} s="ACC" sub={toBin(s.acc, 4)} on={on('acc')} />
    <path className={cx('aluS', on('alu') && 'on')} d="M116 196H170L178 208L186 196H240L218 246H138Z" /><Tx x={178} y={229} s="ALU" size={15} />
    <g className={cx('bx', on('data') && 'on')}><rect x="250" y="112" width="102" height="99" rx="4" /><Tx x={301} y={123} s="Pamäť údajov" size={13} c="mut" />{s.data.map((w, i) => <g key={i} className={cx('mr', on(`d${i}`) && 'on')}><rect x="253" y={133 + i * 19} width="96" height="19" /><Tx x={260} y={143 + i * 19} a="start" s={`${i}  ${toBin(w, 4)}`} size={13} c="mono" /><Tx x={344} y={143 + i * 19} a="end" s={w} size={13} /></g>)}</g>
  </Svg>
}
const PROG4 = [
  { t: '3 + 4 (P7)', prog: C.DEMO4.prog, data: C.DEMO4.data },
  { t: 'nekonečné pripočítavanie', prog: [C.enc4('ADD', 0), C.enc4('STA', 1), C.enc4('JMP', 0), C.enc4('JMP', 3)], data: [3, 0, 0, 0] },
  { t: 'presun údaja', prog: [C.enc4('LDA', 3), C.enc4('STA', 0), C.enc4('JMP', 2), 0], data: [0, 0, 0, 13] },
]
function Cpu4() {
  const [p, setP] = useState(0), [prog, setProg] = useState(PROG4[0].prog), [data, setData] = useState(PROG4[0].data), [s, setS] = useState(() => C.reset4()), [fx, setFx] = useState<C.Fx>(), [edit, setEdit] = useState(false)
  const end = C.halted4(s) && s.step > 0
  const stop = () => setRun(false), one = () => { if (C.halted4(s) && s.step > 0) return false; const r = C.step4(s); setS(r.s); setFx(r.fx); if (C.halted4(r.s)) { complete('w:cpu4', 10, 0); return false } }
  const [run, setRun] = useRun(one, 1100)
  const load = (pr: number[], da: number[]) => { stop(); setProg(pr); setData(da); setS(C.reset4(pr, da)); setFx(undefined) }
  return <Fig wide id="cpu4" title="Emulátor 4-bitového procesora" how="Každá inštrukcia sú tri takty. Zelené sú cesty, ktorými práve niečo tečie.">
    <Pick label="Program" value={p} onChange={i => { setP(i); load(PROG4[i].prog, PROG4[i].data) }} opts={PROG4.map((q, v) => ({ v, t: q.t }))} />
    <div className="two"><Cpu4View s={s} fx={fx} />
      <div className="stack"><ol className="phases">{C.PHASES.map((t, i) => <li key={t} className={cx(fx && (s.phase + 2) % 3 === i && 'on')}>{t}</li>)}</ol>
        <Note><p className="mono">{fx?.rtl ?? 'Pripravené na prvý takt.'}</p><p>{fx?.text ?? 'Stlač Takt. PC = 0, prvá inštrukcia čaká v pamäti programu.'}</p></Note>
        <div className="sigs">{(fx?.signals ?? []).map(q => <span key={q}>{q}</span>)}</div>
        <div className="row"><Btn kind="main" disabled={end} onClick={() => { stop(); one() }}>Takt</Btn><Btn disabled={end} onClick={() => setRun(!run)}>{run ? 'Pauza' : 'Spustiť'}</Btn><Btn onClick={() => load(prog, data)}>Reset</Btn><Btn on={edit} onClick={() => { stop(); setEdit(!edit) }}>Vlastný program</Btn></div>
        {end && <Note ok>Program skončil po {s.step} taktoch: skok na tú istú adresu. ACC = {s.acc}.</Note>}</div></div>
    {edit && <div className="edit4"><div><h4>Program</h4>{prog.map((w, i) => <div key={i} className="row"><span className="mono">{i}</span><select aria-label={`inštrukcia ${i}`} value={w >> 2} onChange={e => load(prog.map((q, k) => (k === i ? (Number(e.target.value) << 2) | (q & 3) : q)), data)}>{C.OPS4.map((o, v) => <option key={o} value={v}>{o}</option>)}</select><select aria-label={`adresa ${i}`} value={w & 3} onChange={e => load(prog.map((q, k) => (k === i ? (q & 12) | Number(e.target.value) : q)), data)}>{range(4).map(v => <option key={v} value={v}>{v}</option>)}</select><b className="mono">{toBin(w, 4)}</b></div>)}</div>
      <div><h4>Údaje</h4>{data.map((w, i) => <div key={i} className="row"><span className="mono">{i}</span><Bits v={w} w={4} label={`údaj ${i}`} onChange={v => load(prog, data.map((q, k) => (k === i ? v : q)))} /><b>{w}</b></div>)}</div></div>}
  </Fig>
}
export const cpu: Record<string, () => ReactNode> = { adder: () => <Adder />, alu: () => <Alu />, flagcircuit: () => <FlagCircuit />, regfile: () => <RegFile />, accu: () => <Accu />, cpu4: () => <Cpu4 /> }
