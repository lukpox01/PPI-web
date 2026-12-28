// Okruh 7: mikrooperácie, mikroprogram, zbernica
import { useMemo, useState, type ReactNode } from 'react'
import * as M from '../engine/micro'
import { hex, type AluOp } from '../engine/num'
import { range } from '../engine/bool'
import { Bits, Btn, complete, cx, Fig, Lamp, Note, Ok, Pick, rint, Scroll, Seg, shuffle } from '../ui/core'
import { Box, Defs, Svg, Tx, W } from '../ui/svg'
import { useRun } from './cpu'

function Tristate() {
  const [en, setEn] = useState([1, 0, 0]), [dec, setDec] = useState(false), [sel, setSel] = useState(1), src = [{ n: 'MBR', v: 5, s: 'RD2' }, { n: 'AX', v: 9, s: 'RDAX' }, { n: 'ALU', v: 14, s: 'RDALU' }]
  const E = dec ? [0, 1, 2].map(i => +(sel === i + 1)) : en, k = E.reduce((a, b) => a + b, 0), short = k > 1, val = k === 1 ? src[E.indexOf(1)].v : null
  return <Fig id="tristate" title="Kto smie vysielať na zbernicu?" how="Skús povoliť dva zdroje naraz. Potom prepni na dekodér.">
    <Seg label="Riadenie" value={dec ? 1 : 0} onChange={v => setDec(!!v)} opts={[{ v: 0, t: 'tri samostatné signály' }, { v: 1, t: 'pole ZDROJ a dekodér' }]} />
    {dec ? <div><p>ZDROJ (00 nikto, 01 MBR, 10 AX, 11 ALU)</p><Bits v={sel} w={2} onChange={setSel} label="Pole ZDROJ" /></div> : <Bits v={en[0] * 4 + en[1] * 2 + en[2]} w={3} names={src.map(s => s.s)} onChange={v => setEn([v >> 2, (v >> 1) & 1, v & 1])} label="Povolenia" />}
    <Svg w={340} h={170} label={short ? 'Skrat na zbernici' : val === null ? 'Zbernica odpojená' : `Na zbernici je ${val}`}>
      {src.map((s, i) => { const x = 14 + i * 108, on = !!E[i]; return <g key={s.n}><Box x={x} y={8} w={92} h={40} s={s.n} sub={s.v} on={on} /><W d={`M${x + 46} 48V70`} v={on} k="d" /><path className={cx('tri', on && 'on')} d={`M${x + 32} 70H${x + 60}L${x + 46} 94Z`} /><W d={`M${x + 46} 94V${on ? 130 : 104}`} v={on} k="d" /><Tx x={x + 66} y={82} a="start" s={on ? '1' : 'Z'} size={14} c="mono" /></g> })}
      <path className={cx('busl', short && 'short', val !== null && 'on')} d="M10 132H330" /><Tx x={170} y={154} s={short ? 'skrat' : val === null ? 'zbernica: stav Z' : `zbernica = ${val}`} size={15} /></Svg>
    <Note ok={short ? false : null}>{short ? 'Dva zdroje budia tie isté vodiče rôznymi hodnotami. Tam, kde jeden dáva 0 a druhý 1, vznikne skrat.' : val === null ? 'Všetky výstupy sú odpojené. Kto by teraz zo zbernice čítal, dostal by neurčenú hodnotu.' : 'Jeden vysiela, ostatní sú odpojení. Prijímať môžu viacerí.'}{dec && ' S dekodérom sa skrat nedá ani zapísať.'}</Note>
  </Fig>
}

/* ---------- poradie mikrooperácií ---------- */
const SEQ: Record<string, string[][]> = {
  'Výber': [['MAR ← PC', 'PC ← PC + 1'], ['MBR ← Pamäť[MAR]'], ['IR ← MBR']],
  LDA: [['MAR ← IR.ADR'], ['MBR ← Pamäť[MAR]'], ['ACC ← MBR']],
  ADD: [['MAR ← IR.ADR'], ['MBR ← Pamäť[MAR]'], ['ACC ← ACC + MBR, príznaky']],
  STA: [['MAR ← IR.ADR', 'MBR ← ACC'], ['Pamäť[MAR] ← MBR']],
  JMP: [['PC ← IR.ADR']],
}
const ALLOPS = [...new Set(Object.values(SEQ).flat(2))]
function RtlOrder() {
  const [k, setK] = useState('Výber'), [done, setDone] = useState(0), [cur, setCur] = useState<string[]>([]), [msg, setMsg] = useState<{ ok: boolean | null; t: string }>({ ok: null, t: 'Vyber mikrooperácie prvého taktu a uzavri ho.' }), [mix] = useState(() => shuffle(ALLOPS))
  const S = SEQ[k], fin = done >= S.length
  const go = (v: string) => { setK(v); setDone(0); setCur([]); setMsg({ ok: null, t: 'Vyber mikrooperácie prvého taktu a uzavri ho.' }) }
  const close = () => {
    const want = S[done], bad = cur.filter(c => !want.includes(c)), miss = want.filter(w => !cur.includes(w))
    if (bad.length) return setMsg({ ok: false, t: `„${bad[0]}“ sem nepatrí. ${bad[0].startsWith('MBR ← Pamäť') ? 'Pamäť potrebuje najprv adresu v MAR.' : S.flat().includes(bad[0]) ? 'Potrebuje výsledok, ktorý ešte neexistuje.' : `Pri inštrukcii ${k} sa nepoužije.`}` })
    if (miss.length) return setMsg({ ok: false, t: 'Správne, ale v tom istom takte môže bežať ešte jedna mikrooperácia. Neprekážajú si.' })
    setDone(done + 1); setCur([]); setMsg({ ok: true, t: done + 1 === S.length ? 'Hotovo, najmenší možný počet taktov.' : 'Takt je v poriadku, pokračuj ďalším.' }); if (done + 1 === S.length) complete(`w:rtl-${k}`, 6, 1)
  }
  return <Fig id="rtlorder" title="Poskladaj inštrukciu z mikrooperácií" how="Do jedného taktu daj všetko, čo môže bežať naraz.">
    <Seg label="Inštrukcia" value={k} onChange={go} opts={Object.keys(SEQ).map(v => ({ v, t: v }))} />
    <ol className="takty">{S.map((t, i) => i <= done && <li key={i} className={cx(i === done && !fin && 'cur')}><span>Takt {i + 1 + (k === 'Výber' ? 0 : 3)}</span><b className="mono">{i < done ? t.join('   ') : cur.join('   ') || '…'}</b></li>)}</ol>
    {!fin && <><div className="chips">{mix.map(o => <Btn key={o} on={cur.includes(o)} onClick={() => setCur(cur.includes(o) ? cur.filter(c => c !== o) : [...cur, o])}><span className="mono">{o}</span></Btn>)}</div><div className="row"><Btn kind="main" disabled={!cur.length} onClick={close}>Uzavrieť takt</Btn></div></>}
    <Note ok={msg.ok}>{msg.t}</Note>{fin && <div className="row"><Btn onClick={() => go(k)}>Znova</Btn></div>}
  </Fig>
}

/* ---------- schéma procesora P9 ---------- */
export function MicroView({ m, fx, sig }: { m: M.M; fx?: M.MFx; sig?: M.Sig }) {
  const on = (k: string) => !!fx?.on.includes(k), S = (k: M.SigName) => sig && (k === 'ALU' ? !!sig.ALU : k.endsWith('#') ? (sig as any)[k] === 0 : (sig as any)[k] !== undefined && (k.startsWith('MUX') || (sig as any)[k] === 1))
  const L = ({ x, y, s, a = 'middle' }: { x: number; y: number; s: M.SigName; a?: 'start' | 'middle' | 'end' }) => <Tx x={x} y={y} a={a} s={s} size={12} c={cx('sig', S(s) && 'on')} />
  const reg = (x: number, y: number, n: string, v: string, k: string) => <Box x={x} y={y} w={84} h={40} s={n} sub={v} on={on(k)} />
  const mem = fx?.on.includes('mem')
  return <Svg w={344} h={376} label="Schéma procesora s vnútornou zbernicou" max={500}><Defs />
    <W d="M62 92V50" v={on('addr')} k="d" arrow /><W d="M212 50V92" v={on('data') && S('MEMRD#')} k="d" arrow /><W d="M246 92V50" v={on('data') && S('MEMWR#')} k="d" arrow /><Tx x={70} y={72} a="start" s="ADDR" size={12} c="mut" /><Tx x={206} y={72} a="end" s="MEMRD#" size={12} c={cx('sig', S('MEMRD#') && 'on')} /><Tx x={252} y={72} a="start" s="MEMWR#" size={12} c={cx('sig', S('MEMWR#') && 'on')} />
    <W d="M62 156V132" v={on('mar')} k="d" arrow /><W d="M62 212V178" v={on('w-pc-mar')} k="d" arrow /><W d="M62 276V252" v={S('WR4')} k="d" arrow /><W d="M20 232H8V287H20" v={S('WR4') && sig?.MUX2 === 0} k="d" arrow /><Tx x={14} y={262} a="start" s="+1" size={13} />
    <W d="M186 176H146V167H104" v={on('w-ir-mar')} k="d" arrow /><W d="M146 176V287H104" v={S('WR4') && sig?.MUX2 === 1} k="d" arrow /><Tx x={142} y={198} a="end" s="ADR" size={12} c="mut" />
    <path className={cx('busl', on('bus') && 'on', fx?.error?.startsWith('Skrat') && 'short')} d="M326 96V318" />
    <W d="M270 104H326" v={on('rd2')} k="d" arrow /><W d="M326 122H270" v={on('wr2')} k="d" arrow /><W d="M326 176H270" v={on('wr3')} k="d" arrow /><W d="M270 222H326" v={on('rdax')} k="d" arrow /><W d="M326 242H270" v={on('wrax')} k="d" arrow /><W d="M270 292H326" v={on('rdalu')} k="d" arrow />
    <L x={298} y={96} s="RD2" /><L x={298} y={131} s="WR2" /><L x={298} y={168} s="WR3" /><L x={298} y={214} s="RDAX" /><L x={298} y={251} s="WRAX" /><L x={298} y={284} s="RDALU" />
    <W d="M228 252V268" v={on('alu')} k="d" arrow /><W d="M150 318V300H186" v={on('alu')} k="d" arrow /><W d="M228 312V330" v={S('WRF')} k="d" arrow /><L x={236} y={321} s="WRF" a="start" /><L x={108} y={104} s="WR1" a="start" /><L x={108} y={222} s="WR4" a="start" />
    <Box x={8} y={8} w={328} h={42} s="Pamäť" sub={mem ? `[${m.mar}] = ${m.mem[m.mar]}` : `adresa ${m.mar}`} on={mem} />
    {reg(20, 92, 'MAR', String(m.mar), 'mar')}{reg(186, 92, 'MBR', hex(m.mbr, 3), 'mbr')}{reg(186, 156, 'IR', `${hex(m.ir >> 8)} ${hex(m.ir & 255, 2)}`, 'ir')}{reg(20, 212, 'PC', String(m.pc), 'pc')}{reg(186, 212, 'AX', String(m.ax), 'ax')}
    <Box x={20} y={156} w={84} h={22} s={`MUX1${sig?.MUX1 !== undefined ? ` = ${sig.MUX1}` : ''}`} k="m" on={on('mux1')} /><Box x={20} y={276} w={84} h={22} s={`MUX2${sig?.MUX2 !== undefined ? ` = ${sig.MUX2}` : ''}`} k="m" on={on('mux2')} />
    <Box x={186} y={268} w={84} h={44} s="ALU" sub={sig?.ALU ?? '–'} on={on('alu')} /><Box x={112} y={318} w={64} h={40} s="BX" sub={m.bx} /><Box x={186} y={330} w={104} h={40} s="N Z V C" sub={`${m.flags.N} ${m.flags.Z} ${m.flags.V} ${m.flags.C}`} on={on('flags')} />
  </Svg>
}
export const word = (s: M.Sig): string[] => M.SIG.map(k => k === 'ALU' ? s.ALU ?? 'x' : k.startsWith('MUX') ? String((s as any)[k] ?? 'x') : String((s as any)[k] ?? (k.endsWith('#') ? 1 : 0)))
export const isAct = (k: M.SigName, v: string) => (k.endsWith('#') ? v === '0' : k === 'ALU' ? v !== 'x' : k.startsWith('MUX') ? v !== 'x' : v === '1')
const Word = ({ s }: { s: M.Sig }) => { const w = word(s); return <div className="cw">{M.SIG.map((k, i) => <span key={k} className={cx(isAct(k, w[i]) && 'on')}><small>{k}</small><b>{w[i]}</b></span>)}</div> }
function MicroTable({ rows, cur, from = 0 }: { rows: M.MI[]; cur?: number; from?: number }) {
  return <Scroll label="Mikroprogram"><table className="tb mp"><thead><tr><th>adr.</th><th>typ</th>{M.SIG.map(s => <th key={s}><span className="vh">{s}</span></th>)}<th>MADDR</th><th>čo robí</th></tr></thead><tbody>{rows.slice(from).map((r, i) => { const w = word(r.sig); return <tr key={i} className={cx(cur === i + from && 'hl')}><th>{i + from}</th><td>{r.code}{r.cond ? ` ${r.cond}` : ''}</td>{w.map((v, j) => <td key={j} className={cx(isAct(M.SIG[j], v) && 'ctl')}>{v}</td>)}<td>{r.maddr ?? ''}</td><td className="l">{r.note}</td></tr> })}</tbody></table></Scroll>
}
function Micro() {
  const [p, setP] = useState(0), [src, setSrc] = useState(M.PROGRAMS[0].src), [bx, setBx] = useState(M.PROGRAMS[0].bx), asm = useMemo(() => M.assemble(src), [src])
  const [m, setM] = useState(() => M.newM(asm.mem, bx)), [last, setLast] = useState<{ fx: M.MFx; row: number } | null>(null), [ms, setMs] = useState(900), [tab, setTab] = useState<'src' | 'mem' | 'mp'>('src')
  const end = M.haltedM(m), row = last ? last.row : m.mpc
  const one = (): boolean => { if (M.haltedM(m)) return false; const r = M.step(m, M.MICRO); setLast({ fx: r.fx, row: m.mpc }); setM(r.m); if (M.haltedM(r.m)) complete(`w:micro-${p}`, 10, 1); return !r.fx.error && !M.haltedM(r.m) }
  const [run, setRun] = useRun(one, ms)
  const reset = (s = src, b = bx) => { setRun(false); setM(M.newM(M.assemble(s).mem, b)); setLast(null) }
  const instr = () => { setRun(false); let c = m, l = last; for (let i = 0; i < 20; i++) { const r = M.step(c, M.MICRO); l = { fx: r.fx, row: c.mpc }; c = r.m; if (r.fx.error || c.mpc === 0) break } setM(c); setLast(l); if (M.haltedM(c)) complete(`w:micro-${p}`, 10, 1) }
  const toEnd = () => { setRun(false); const r = M.runM(m); setM(r.m); if (r.error) setLast({ fx: { on: [], bus: null, rtl: [], error: r.error }, row: r.m.mpc }); if (r.done) complete(`w:micro-${p}`, 10, 1) }
  return <Fig wide id="micro" title="Emulátor procesora s mikroprogramom" how="Program píšeš v asembleri, procesor ho vykonáva po mikroinštrukciách. Jeden takt = jeden riadok mikroprogramu.">
    <Pick label="Program" value={p} onChange={i => { setP(i); setSrc(M.PROGRAMS[i].src); setBx(M.PROGRAMS[i].bx); reset(M.PROGRAMS[i].src, M.PROGRAMS[i].bx) }} opts={M.PROGRAMS.map((q, v) => ({ v, t: q.name }))} /><p>{M.PROGRAMS[p].goal}</p>
    <div className="row sticky"><Btn kind="main" disabled={end || !!asm.errors.length} onClick={() => { setRun(false); one() }}>Takt</Btn><Btn disabled={end || !!asm.errors.length} onClick={instr}>Inštrukcia</Btn><Btn disabled={end || !!asm.errors.length} onClick={() => setRun(!run)}>{run ? 'Pauza' : 'Spustiť'}</Btn><Btn disabled={end || !!asm.errors.length} onClick={toEnd}>Do konca</Btn><Btn onClick={() => reset()}>Reset</Btn><Seg label="Rýchlosť" value={ms} onChange={setMs} opts={[{ v: 900, t: 'pomaly' }, { v: 250, t: 'rýchlo' }]} /></div>
    <div className="two"><MicroView m={m} fx={last?.fx} sig={last ? M.MICRO[last.row]?.sig : undefined} />
      <div className="stack"><Note ok={last?.fx.error ? false : end ? true : null}><p><b>Takt {m.t}</b>, riadok mikroprogramu {row}: {M.MICRO[row]?.note} <span className="muted">({M.CODE_NAME[M.MICRO[row]?.code]})</span></p><p className="mono">{last?.fx.error ?? (last?.fx.rtl.join('   ') || (last ? 'len riadenie' : 'pripravené'))}</p>{end && <p>Program skončil. AX = {m.ax}, Pamäť[21] = {m.mem[21]}.</p>}</Note>
        {last && <Word s={M.MICRO[last.row]?.sig ?? {}} />}
        <p className="muted">V IR je {m.t > 2 ? M.disasm(m.ir) : 'zatiaľ nič'}. Na PC = {m.pc} čaká {M.disasm(m.mem[m.pc])}.</p></div></div>
    <Seg label="Pohľad" value={tab} onChange={setTab} opts={[{ v: 'src', t: 'Program' }, { v: 'mem', t: 'Pamäť' }, { v: 'mp', t: 'Mikroprogram' }]} />
    {tab === 'src' && <div className="two"><label className="ta"><span>Asembler</span><textarea rows={11} value={src} spellCheck={false} autoCapitalize="off" onChange={e => { setSrc(e.target.value); reset(e.target.value) }} /></label><div className="stack"><p>BX = {bx} <span className="muted">(BX nemá riadiace signály, nastavuje sa tu)</span></p><Bits v={bx} w={8} label="BX" onChange={v => { setBx(v); reset(src, v) }} />{asm.errors.length ? <Note ok={false}>{asm.errors.map(e => <p key={e}>{e}</p>)}</Note> : <Note>Program je v poriadku. Inštrukcie: MOV AX, adr · MOV adr, AX · ADD AX, BX · JMP, JZ, JNC adr. Údaje: DB hodnota, umiestnenie: .ORG adresa.</Note>}</div></div>}
    {tab === 'mem' && <div className="memg">{m.mem.map((w, i) => <span key={i} className={cx(i === m.pc && 'pc', last?.fx.on.includes(`m${i}`) && 'on')}><small>{i}</small><b>{hex(w, 3)}</b><em>{w > 255 || (asm.lines.includes(i) && !/DB/i.test(src.split('\n')[asm.lines.indexOf(i)])) ? M.disasm(w) : w}</em></span>)}</div>}
    {tab === 'mp' && <MicroTable rows={M.MICRO} cur={row} />}
  </Fig>
}

/* ---------- vlastná inštrukcia ---------- */
type Tst = { id: string; name: string; rtl: string; best: number; hint: string; f: (m: M.M, a: number) => Partial<M.M>; fl?: boolean }
const wm = (m: M.M, a: number, v: number) => m.mem.map((q, i) => (i === a ? v & 255 : q))
export const TASKS: Tst[] = [
  { id: 'load', name: 'MOV AX, ADDR', rtl: 'AX ← Pamäť[ADDR]', best: 3, hint: 'Adresa do MAR, čítanie pamäte, údaj do AX.', f: (m, a) => ({ ax: m.mem[a] & 255 }) },
  { id: 'store', name: 'MOV ADDR, AX', rtl: 'Pamäť[ADDR] ← AX', best: 2, hint: 'Adresa ide cez MUX1, údaj cez zbernicu. Neprekážajú si, môžu ísť v jednom takte.', f: (m, a) => ({ mem: wm(m, a, m.ax) }) },
  { id: 'jmp', name: 'JMP ADDR', rtl: 'PC ← ADDR', best: 1, hint: 'Adresa z IR ide do PC cez MUX2.', f: (_, a) => ({ pc: a }) },
  { id: 'sub', name: 'SUB AX, BX', rtl: 'AX ← AX − BX, príznaky', best: 1, hint: 'Ako ADD, zmení sa len operácia ALU. Nezabudni na príznaky.', f: m => ({ ax: (m.ax - m.bx) & 255 }), fl: true },
  { id: 'stsum', name: 'STSUM ADDR', rtl: 'Pamäť[ADDR] ← AX + BX (AX sa nezmení)', best: 2, hint: 'Výsledok ALU môže ísť po zbernici rovno do MBR.', f: (m, a) => ({ mem: wm(m, a, m.ax + m.bx) }) },
  { id: 'jz', name: 'JZ ADDR', rtl: 'ak Z = 1: PC ← ADDR', best: 2, hint: 'Testovacia mikroinštrukcia (11, Z): pri 1 ide na ďalší riadok, pri 0 na MADDR.', f: (m, a) => (m.flags.Z ? { pc: a } : {}) },
  { id: 'jnc', name: 'JNC ADDR', rtl: 'ak C = 0: PC ← ADDR', best: 2, hint: 'Skok sa má vykonať pri C = 0, vtedy testovacia ide na MADDR. Tam musí byť IR_TO_PC.', f: (m, a) => (m.flags.C ? {} : { pc: a }) },
  { id: 'ind', name: 'MOV AX, [ADDR]', rtl: 'AX ← Pamäť[Pamäť[ADDR]]', best: 6, hint: 'Prečítaná adresa sa z MBR dostane do MAR len cez IR: IR ← MBR, potom MAR ← IR.ADR.', f: (m, a) => ({ ax: m.mem[m.mem[a] % 32] & 255 }) },
]
const BASE = 20
export function checkInstr(t: Tst, rows: M.MI[]): { ok: boolean; t: string; clocks: number } {
  const prog: M.MI[] = [...M.MICRO, ...Array.from({ length: BASE - M.MICRO.length }, () => ({ code: '01' as const, sig: {}, maddr: 0, note: '' })), ...rows]
  let clocks = 0
  for (let k = 0; k < 24; k++) {
    const a = rint(0, 31), z = (k & 1) as 0 | 1, c = ((k >> 1) & 1) as 0 | 1
    const m0: M.M = { ...M.newM(range(32).map(() => rint(0, 255)), rint(1, 255)), ax: rint(0, 255), pc: rint(1, 31), ir: (9 << 8) | a, mbr: rint(0, 255), mar: rint(0, 31), flags: { Z: z, N: 0, C: c, V: 0 }, mpc: BASE }
    let m = m0, n = 0
    do {
      const r = M.step(m, prog); if (r.fx.error) return { ok: false, t: `Riadok ${m.mpc}: ${r.fx.error}`, clocks: 0 }
      m = r.m; n++
      if (m.mpc !== 0 && m.mpc < BASE && m.mpc !== 10) return { ok: false, t: `Mikroprogram odskočil na riadok ${m.mpc}. Návrat na výber je riadok 0.`, clocks: 0 }
    } while (m.mpc !== 0 && n < 30)
    if (m.mpc !== 0) return { ok: false, t: 'Mikroprogram sa nikdy nevráti na výber (riadok 0).', clocks: 0 }
    clocks = Math.max(clocks, n)
    const e = { ...m0, ...t.f(m0, a) }, st = `Skúška: ADDR = ${a}, AX = ${m0.ax}, BX = ${m0.bx}, PC = ${m0.pc}, Z = ${z}, C = ${c}.`
    if (m.ax !== e.ax) return { ok: false, t: `${st} AX je ${m.ax}, malo byť ${e.ax}.`, clocks }
    if (m.pc !== e.pc) return { ok: false, t: `${st} PC je ${m.pc}, malo byť ${e.pc}.`, clocks }
    const bad = m.mem.findIndex((v, i) => v !== e.mem[i]); if (bad >= 0) return { ok: false, t: `${st} Pamäť[${bad}] je ${m.mem[bad]}, malo byť ${e.mem[bad]}.`, clocks }
    if (t.fl) { const f = M.step({ ...m0, mpc: 0 }, [{ code: '01', maddr: 0, note: '', sig: { ALU: 'SUB', RDALU: 1, WRAX: 1, WRF: 1 } }]).m.flags; if (JSON.stringify(f) !== JSON.stringify(m.flags)) return { ok: false, t: 'Výsledok je správny, ale príznaky sa nezapísali (WRF).', clocks } }
    else if (JSON.stringify(m.flags) !== JSON.stringify(m0.flags)) return { ok: false, t: 'Inštrukcia nemá meniť príznaky.', clocks }
  }
  return { ok: true, t: '', clocks }
}
const blank = (): M.MI => ({ code: '01', sig: {}, maddr: 0, note: '' })
const cyc = (s: M.Sig, k: M.SigName): M.Sig => {
  const n: any = { ...s }
  if (k === 'ALU') { const o = [undefined, 'ADD', 'SUB', 'AND', 'OR'] as (AluOp | undefined)[], v = o[(o.indexOf(s.ALU) + 1) % 5]; v ? (n.ALU = v) : delete n.ALU }
  else if (k.startsWith('MUX')) { if (n[k] === undefined) n[k] = 0; else if (n[k] === 0) n[k] = 1; else delete n[k] }
  else if (n[k] !== undefined) delete n[k]; else n[k] = k.endsWith('#') ? 0 : 1
  return n
}
function Builder() {
  const [ti, setTi] = useState(0), t = TASKS[ti], [rows, setRows] = useState<M.MI[]>([blank()]), [cur, setCur] = useState(0), [res, setRes] = useState<ReturnType<typeof checkInstr> | null>(null), [hint, setHint] = useState(false), [ok, setOk] = useState<Record<string, 1>>({})
  const upd = (r: Partial<M.MI>) => { setRows(rows.map((q, i) => (i === cur ? { ...q, ...r } : q))); setRes(null) }, R = rows[cur], src = M.busSources(R.sig)
  const go = (i: number) => { setTi(i); setRows([blank()]); setCur(0); setRes(null); setHint(false) }
  const hasU = (u: string) => Object.entries(M.UOPS[u].sig).every(([k, v]) => (R.sig as any)[k] === v)
  return <Fig wide id="builder" title="Navrhni vlastnú inštrukciu" how="Výber a dekódovanie sú hotové, v IR je tvoja inštrukcia s adresou ADDR. Zostav riadky mikroprogramu od adresy 20.">
    <Pick label="Inštrukcia" value={ti} onChange={go} opts={TASKS.map((q, v) => ({ v, t: `${ok[q.id] ? '✓ ' : ''}${q.name}` }))} />
    <p className="big mono">{t.rtl}</p>
    <div className="two"><MicroView m={{ ...M.newM(), ir: 0x907, ax: 5, bx: 3 }} sig={R.sig} />
      <div className="stack">
        <ol className="takty">{rows.map((r, i) => <li key={i} className={cx(i === cur && 'cur')}><button type="button" onClick={() => setCur(i)}><span>Riadok {BASE + i}</span><b className="mono">{Object.entries(r.sig).map(([k, v]) => `${k} = ${v}`).join(', ') || 'žiadne signály'}</b><small>{r.code === '10' ? 'ďalej na nasledujúci riadok' : r.code === '01' ? `skok na riadok ${r.maddr}` : `${r.cond} = 1 → ${BASE + i + 1}, ${r.cond} = 0 → ${r.maddr}`}</small></button></li>)}</ol>
        <div className="row"><Btn disabled={rows.length >= 7} onClick={() => { const n = rows.slice(); if (n[cur].code === '01' && n[cur].maddr === 0) n[cur] = { ...n[cur], code: '10' }; n.splice(cur + 1, 0, blank()); setRows(n); setCur(cur + 1); setRes(null) }}>Pridať riadok</Btn><Btn disabled={rows.length < 2} onClick={() => { setRows(rows.filter((_, i) => i !== cur)); setCur(Math.max(0, cur - 1)); setRes(null) }}>Zmazať riadok</Btn></div>
      </div></div>
    <h4>Signály riadka {BASE + cur}</h4>
    <div className="sigb">{M.SIG.map(k => { const v = word(R.sig)[M.SIG.indexOf(k)]; return <button type="button" key={k} className={cx(isAct(k, v) && 'on')} aria-label={`${k} = ${v}`} onClick={() => upd({ sig: cyc(R.sig, k) })}><small>{k}</small><b>{v}</b></button> })}</div>
    <details><summary>Pridať celú mikrooperáciu</summary><div className="chips">{Object.keys(M.UOPS).map(u => <Btn key={u} on={hasU(u)} onClick={() => { const s: any = { ...R.sig }; if (hasU(u)) Object.keys(M.UOPS[u].sig).forEach(k => delete s[k]); else Object.assign(s, M.UOPS[u].sig); upd({ sig: s }) }}><span className="mono">{M.UOPS[u].rtl}</span></Btn>)}</div></details>
    <div className="row"><Pick label="Kam ďalej (CODE)" value={R.code} onChange={c => upd({ code: c, cond: c === '11' ? R.cond ?? 'Z' : undefined, maddr: R.maddr ?? 0 })} opts={[{ v: '10', t: '10 výkonná, ďalší riadok' }, { v: '01', t: '01 skoková, na MADDR' }, { v: '11', t: '11 testovacia' }]} />
      {R.code === '11' && <Pick label="Príznak" value={R.cond ?? 'Z'} onChange={c => upd({ cond: c })} opts={(['N', 'Z', 'V', 'C'] as M.Cond[]).map(v => ({ v, t: `${M.COND_CODE[v]} ${v}` }))} />}
      {R.code !== '10' && <Pick label="MADDR" value={R.maddr ?? 0} onChange={a => upd({ maddr: a })} opts={[{ v: 0, t: '0 výber' }, { v: 10, t: '10 IR_TO_PC z JMP' }, ...rows.map((_, i) => ({ v: BASE + i, t: `${BASE + i}` }))]} />}</div>
    {src.length > 1 && <Note ok={false}>Na zbernicu by vysielali naraz {src.join(' a ')}.</Note>}
    <div className="row"><Btn kind="main" onClick={() => { const r = checkInstr(t, rows); setRes(r); if (r.ok) { setOk({ ...ok, [t.id]: 1 }); complete(`w:builder-${t.id}`, 20, 2) } }}>Otestovať inštrukciu</Btn>{!hint && <Btn kind="ghost" onClick={() => setHint(true)}>Pomôcka</Btn>}{res?.ok && <Btn onClick={() => go((ti + 1) % TASKS.length)}>Ďalšia inštrukcia</Btn>}</div>
    {hint && <Note>{t.hint}</Note>}
    {res && <Note ok={res.ok}>{res.ok ? <>Funguje na 24 náhodných stavoch. Vykonanie trvá {res.clocks} {res.clocks === 1 ? 'takt' : res.clocks < 5 ? 'takty' : 'taktov'}, spolu s výberom a dekódovaním {res.clocks + 4}. {res.clocks > t.best ? `Dá sa to aj na ${t.best}: spoj mikrooperácie, ktoré si neprekážajú.` : 'Rýchlejšie to nejde.'}</> : res.t}</Note>}
  </Fig>
}

/* ---------- cyklus zbernice ---------- */
type Sg = { n: string; lv?: [number, number][]; v?: [number, number, string][] }
type Cyc = { t: string; T: number; ck?: string[]; s: Sg[]; st: [number, string][] }
const wait = (w: number): Cyc => ({ t: 'čakacie takty', T: 2 + w, ck: ['T1', ...Array(w).fill('Tw'), 'T2'], s: [{ n: 'CLK' }, { n: 'ADDR', v: [[0.12, 2 + w, 'adresa']] }, { n: 'MEMRD#', lv: [[0, 1], [0.4, 0], [1.75 + w, 1]] }, { n: 'READY', lv: [[0, w ? 0 : 1], ...(w ? [[w + 0.7, 1] as [number, number]] : [])] }, { n: 'DATA', v: [[w + 0.8, w + 1.9, 'údaj']] }], st: [[0.3, 'T1: procesor dá adresu a potom MEMRD# = 0.'], [0.98, w ? 'Koniec T1: READY = 0, pamäť ešte nie je pripravená. Procesor vloží čakací takt.' : 'Koniec T1: READY = 1, čakať netreba.'], ...range(w).map(i => [i + 1.98, i === w - 1 ? `Koniec Tw: READY = 1, nasleduje T2.` : 'Koniec Tw: READY = 0, ešte jeden čakací takt.'] as [number, string]), [w + 1.6, `T2: údaj je platný, MBR si ho zapamätá. Spolu ${2 + w} takty.`.replace(/([5-9]) takty/, '$1 taktov')]] })
const CYC: Record<string, Cyc> = {
  rd: { t: 'čítanie', T: 2, ck: ['T1', 'T2'], s: [{ n: 'CLK' }, { n: 'ADDR', v: [[0.12, 2, 'adresa']] }, { n: 'MEMRD#', lv: [[0, 1], [0.4, 0], [1.75, 1]] }, { n: 'DATA', v: [[1.1, 1.9, 'údaj z pamäte']] }], st: [[0.25, 'Adresa z MAR sa ustáli na zbernici. MEMRD# je ešte 1.'], [0.5, 'MEMRD# klesne na 0. Adresa platila skôr, to je predstih.'], [0.9, 'Pamäť hľadá údaj. Doba prístupu trvá, údajová zbernica je v stave Z.'], [1.4, 'Pamäť dala údaj na zbernicu, MBR si ho zapamätá.'], [1.85, 'MEMRD# sa vráti do 1. Údaj ešte chvíľu platí, to je presah.']] },
  wr: { t: 'zápis', T: 2, ck: ['T1', 'T2'], s: [{ n: 'CLK' }, { n: 'ADDR', v: [[0.12, 2, 'adresa']] }, { n: 'DATA', v: [[0.2, 1.95, 'údaj z MBR']] }, { n: 'MEMWR#', lv: [[0, 1], [0.5, 0], [1.6, 1]] }], st: [[0.3, 'Procesor dá na zbernicu adresu aj údaj.'], [0.7, 'Až potom MEMWR# = 0. Predstih platí pre adresu aj údaj.'], [1.3, 'Pamäť má dosť času údaj prevziať.'], [1.7, 'MEMWR# sa vracia do 1 a v tomto okamihu pamäť zapíše.'], [1.92, 'Údaj po hrane ešte chvíľu platí, to je presah.']] },
  as: { t: 'asynchrónne', T: 2.4, s: [{ n: 'ADDR', v: [[0.1, 2.3, 'adresa']] }, { n: 'REQ#', lv: [[0, 1], [0.35, 0], [1.4, 1]] }, { n: 'ACK#', lv: [[0, 1], [0.95, 0], [1.9, 1]] }, { n: 'DATA', v: [[0.85, 1.95, 'údaj']] }], st: [[0.5, '1. Procesor žiada: adresa platí a REQ# = 0.'], [1.1, '2. Pamäť má údaj na zbernici, preto ACK# = 0.'], [1.55, '3. Procesor údaj prevzal, REQ# = 1.'], [2.05, '4. Pamäť uvoľní zbernicu, ACK# = 1. Hodiny netreba.']] },
  mx: { t: 'multiplexované', T: 3, ck: ['T1', 'T2', 'T3'], s: [{ n: 'CLK' }, { n: 'AD', v: [[0.1, 0.95, 'adresa'], [2.05, 2.9, 'údaj']] }, { n: 'ALE', lv: [[0, 0], [0.15, 1], [0.65, 0]] }, { n: 'MEMRD#', lv: [[0, 1], [1.3, 0], [2.8, 1]] }], st: [[0.4, 'T1: na vodičoch AD je adresa, ALE = 1 ju pustí do registra.'], [0.8, 'ALE klesne, register si adresu drží.'], [1.5, 'T2: procesor uvoľní vodiče AD (stav Z) a dá MEMRD# = 0.'], [2.5, 'T3: po tých istých vodičoch príde údaj.']] },
}
function Bus() {
  const [k, setK] = useState('rd'), [w, setW] = useState(3), [i, setI] = useState(0), C = k === 'wt' ? wait(w) : CYC[k], X0 = 66, SX = (C.T > 4 ? 62 : 270 / C.T), X = (t: number) => X0 + t * SX, wd = X(C.T) + 8, st = C.st[Math.min(i, C.st.length - 1)]
  const nz = (s: Sg) => { const v = s.v!, o: ReactNode[] = []; let p = 0; for (const [a, b, l] of v) { o.push(<path key={`z${p}`} className="zz" d={`M${X(p)} 13H${X(a)}`} />, <path key={a} className="vv" d={`M${X(a)} 13L${X(a) + 5} 2H${X(b) - 5}L${X(b)} 13L${X(b) - 5} 24H${X(a) + 5}Z`} />, <Tx key={l + a} x={(X(a) + X(b)) / 2} y={13} s={l} size={13} />); p = b } if (p < C.T) o.push(<path key="ze" className="zz" d={`M${X(p)} 13H${X(C.T)}`} />); return o }
  return <Fig wide id="bus" title="Časový diagram zbernice" how="Krokuj cyklus. Zvislá čiara ukazuje okamih, o ktorom je text.">
    <Seg label="Cyklus" value={k} onChange={v => { setK(v); setI(0) }} opts={[...Object.entries(CYC).slice(0, 2).map(([v, c]) => ({ v, t: c.t })), { v: 'wt', t: 'čakacie takty' }, ...Object.entries(CYC).slice(2).map(([v, c]) => ({ v, t: c.t }))]} />
    {k === 'wt' && <Seg label="Počet čakacích taktov" value={w} onChange={v => { setW(v); setI(0) }} opts={range(5).map(v => ({ v, t: `${v} Tw` }))} />}
    <Scroll label="Časový diagram"><Svg w={wd} h={C.s.length * 40 + 24} label={st[1]} max={wd * 1.6} min={Math.min(wd, 700)}>
      {C.ck?.map((c, j) => <g key={j}><path className="tick" d={`M${X(j)} 20V${C.s.length * 40 + 20}`} /><Tx x={X(j + 0.5)} y={8} s={c} size={13} c={cx('mut', c === 'Tw' && 'sig on')} /></g>)}
      {C.s.map((s, j) => <g key={s.n} transform={`translate(0 ${26 + j * 40})`}><Tx x={0} y={13} a="start" s={s.n} size={13} c="mono" />
        {s.n === 'CLK' ? <path className="wave" d={range(C.T).map(q => `${q ? 'L' : 'M'}${X(q)} 24V2H${X(q + 0.5)}V24H${X(q + 1)}`).join('')} /> : s.lv ? <path className={cx('wave', s.n !== 'READY' && 'c')} d={s.lv.map(([t, v], q) => `${q ? `H${X(t)}V` : `M${X(t)} `}${v ? 2 : 24}`).join('') + `H${X(C.T)}`} /> : nz(s)}</g>)}
      <path className="cursor" d={`M${X(st[0])} 16V${C.s.length * 40 + 22}`} /></Svg></Scroll>
    <Note><b>{i + 1} z {C.st.length}.</b> {st[1]}</Note>
    <div className="row"><Btn disabled={!i} onClick={() => setI(i - 1)}>Späť</Btn><Btn kind="main" onClick={() => setI((i + 1) % C.st.length)}>{i + 1 < C.st.length ? 'Ďalej' : 'Od začiatku'}</Btn></div>
  </Fig>
}
void Lamp; void Ok
export const micro: Record<string, () => ReactNode> = { tristate: () => <Tristate />, rtlorder: () => <RtlOrder />, micro: () => <Micro />, builder: () => <Builder />, bus: () => <Bus /> }
