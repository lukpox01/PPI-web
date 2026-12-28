// Základy a okruh 1
import { useState, type ReactNode } from 'react'
import { Bits, Btn, complete, cx, Fig, Note, Seg, Sorter } from '../ui/core'
import { Box, Defs, Svg, Tx, W, act } from '../ui/svg'
import { group4, hex, parseNum, signed, toBin } from '../engine/num'

function Convert() {
  const [v, setV] = useState(177), [ed, setEd] = useState<{ b: 2 | 10 | 16; s: string } | null>(null)
  const show = { 2: group4(toBin(v, 8)), 10: String(v), 16: hex(v, 2) }
  const inp = (b: 2 | 10 | 16, label: string) => {
    const bad = ed?.b === b && ed.s.trim() !== '' && (parseNum(ed.s, b) === null || parseNum(ed.s, b)! > 255)
    return <label className={cx('tf', bad && 'badin')}><span>{label}</span><input value={ed?.b === b ? ed.s : show[b]} aria-invalid={bad} spellCheck={false} autoCapitalize="characters" inputMode={b === 16 ? 'text' : 'numeric'}
      onChange={e => { setEd({ b, s: e.target.value }); const n = parseNum(e.target.value, b); if (n !== null && n <= 255) setV(n) }} onBlur={() => setEd(null)} /></label>
  }
  const w = Array.from({ length: 8 }, (_, i) => 7 - i).filter(i => (v >> i) & 1)
  return <Fig id="convert" title="Prevodník s postupom" how="Klikaj na bity alebo prepíš ktorékoľvek pole (0 až 255).">
    <Bits v={v} w={8} onChange={setV} label="Osem bitov" names={['128', '64', '32', '16', '8', '4', '2', '1']} />
    <div className="grid3">{inp(2, 'dvojkovo')}{inp(10, 'desiatkovo')}{inp(16, 'šestnástkovo')}</div>
    <Note><p><b>bin → dec:</b> {w.length ? `${w.map(i => 2 ** i).join(' + ')} = ${v}` : 'žiadna váha, teda 0'}</p>
      <p><b>bin → hex:</b> {toBin(v >> 4, 4)} = {hex(v >> 4)}, {toBin(v & 15, 4)} = {hex(v & 15)}</p>
      <p><b>hex → dec:</b> {v >> 4} · 16 + {v & 15} = {v}</p></Note>
  </Fig>
}
function Twos() {
  const [v, setV] = useState(0b1011), n = v >= 8, inv = 15 - v, neg = (inv + 1) & 15
  return <Fig id="twos" title="Čo znamenajú tie isté štyri bity" how="Rovnaké bity, dva významy. Skús nájsť číslo, ktoré je samo sebe opačné.">
    <Bits v={v} w={4} onChange={setV} label="Štyri bity" names={['-8', '4', '2', '1']} />
    <div className="kv"><span>bez znamienka</span><b>{v}</b><span>doplnkový kód</span><b>{String(signed(v, 4)).replace('-', '−')}</b></div>
    <Note><p>Opačné číslo: {toBin(v, 4)} → invertuj → {toBin(inv, 4)} → pripočítaj 1 → <b>{toBin(neg, 4)}</b> = {String(signed(neg, 4)).replace('-', '−')}</p>
      {v === 8 && <p>−8 nemá v štyroch bitoch opačné číslo, lebo +8 sa do rozsahu nezmestí. Výpočet vráti znova −8 a nastaví V = 1.</p>}
      {n && v !== 8 && <p>Najvyšší bit je 1, preto má číslo zápornú váhu −8.</p>}</Note>
  </Fig>
}

/* ---------- architektúry ---------- */
const STEPS = {
  vn: [
    { on: ['cu', 'mem', 'w1'], t: 'Takt 1: procesor vyberie inštrukciu. Cesta k pamäti je obsadená.' },
    { on: ['alu', 'mem', 'w1'], t: 'Takt 2: až teraz sa tou istou cestou dá prečítať údaj.' },
    { on: ['cu', 'mem', 'w1'], t: 'Takt 3: ďalšia inštrukcia. Údaj a inštrukcia sa o cestu stále striedajú.' },
  ],
  hv: [
    { on: ['cu', 'prog', 'w1'], t: 'Takt 1: inštrukcia príde z pamäte programu.' },
    { on: ['alu', 'data', 'w2', 'cu', 'prog', 'w1'], t: 'Takt 2: údaj príde vlastnou cestou a zároveň sa už vyberá ďalšia inštrukcia.' },
    { on: ['alu', 'data', 'w2', 'cu', 'prog', 'w1'], t: 'Takt 3: obe cesty pracujú naraz v každom takte.' },
  ],
}
function Arch() {
  const [a, setA] = useState<'vn' | 'hv'>('vn'), [i, setI] = useState(0), s = STEPS[a][i], on = (k: string) => s.on.includes(k)
  return <Fig id="arch" title="Kto sa kedy dostane k pamäti" how="Prepni architektúru a krokuj takty.">
    <Seg label="Architektúra" value={a} onChange={v => { setA(v); setI(0) }} opts={[{ v: 'vn', t: 'Von Neumann' }, { v: 'hv', t: 'Harvard' }]} />
    <Svg w={340} h={230} label={s.t}><Defs />
      <rect className="frame" x="110" y="84" width="120" height="138" rx="6" /><Tx x={170} y={98} s="Procesor" size={13} c="mut" />
      <Box x={122} y={112} w={96} h={42} s="Riadiaca j." on={on('cu')} k="c" /><Box x={122} y={168} w={96} h={42} s="Aritmetická j." on={on('alu')} />
      <Box x={6} y={138} w={76} h={42} s="Vstup" /><Box x={258} y={138} w={76} h={42} s="Výstup" />
      <W d="M82 159H110" k="d" arrow /><W d="M230 159H258" k="d" arrow />
      {a === 'vn' ? <><Box x={90} y={6} w={160} h={44} s="Pamäť: program + údaje" on={on('mem')} /><W d="M170 50V84" v={on('w1')} k="d" arrow /></>
        : <><Box x={14} y={6} w={146} h={44} s="Pamäť programu" on={on('prog')} /><Box x={180} y={6} w={146} h={44} s="Pamäť údajov" on={on('data')} /><W d="M130 50V84" v={on('w1')} k="d" arrow /><W d="M210 50V84" v={on('w2')} k="d" arrow /></>}
    </Svg>
    <Note>{s.t}</Note>
    <div className="row"><Btn kind="main" onClick={() => setI((i + 1) % 3)}>Ďalší takt</Btn></div>
  </Fig>
}
const SLOTS = {
  vn: [{ id: 'mem', x: 100, y: 6, w: 140, a: 'Pamäť' }, { id: 'cu', x: 100, y: 84, w: 140, a: 'Riadiaca jednotka' }, { id: 'alu', x: 100, y: 146, w: 140, a: 'Aritmetická jednotka' }, { id: 'in', x: 4, y: 206, w: 140, a: 'Vstupná jednotka' }, { id: 'out', x: 196, y: 206, w: 140, a: 'Výstupná jednotka' }],
  hv: [{ id: 'p', x: 14, y: 6, w: 146, a: 'Pamäť programu' }, { id: 'd', x: 180, y: 6, w: 146, a: 'Pamäť údajov' }, { id: 'cu', x: 100, y: 84, w: 140, a: 'Riadiaca jednotka' }, { id: 'alu', x: 100, y: 146, w: 140, a: 'Aritmetická jednotka' }, { id: 'io', x: 100, y: 206, w: 140, a: 'Vstupy a výstupy' }],
}
const WHAT: Record<string, string> = { mem: 'uchováva inštrukcie aj údaje', cu: 'vyberá inštrukcie a riadi ostatné bloky', alu: 'vykonáva operácie nad údajmi', in: 'privádza údaje do počítača', out: 'odovzdáva výsledky', p: 'uchováva len inštrukcie, má vlastný adresový priestor', d: 'uchováva len údaje, má vlastný adresový priestor', io: 'spojenie s okolím' }
function ArchBuild() {
  const [a, setA] = useState<'vn' | 'hv'>('vn'), [cur, setCur] = useState(0), [got, setGot] = useState<Record<string, string>>({}), [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const S = SLOTS[a], fin = cur >= S.length
  const reset = (n: 'vn' | 'hv') => { setA(n); setCur(0); setGot({}); setMsg(null) }
  const opts = S.map(s => s.a).slice().sort()
  const choose = (t: string) => {
    if (t !== S[cur].a) { setMsg({ ok: false, t: `Nie. Hľadáš blok, ktorý ${WHAT[S[cur].id]}.` }); return }
    setGot({ ...got, [S[cur].id]: t }); setMsg({ ok: true, t: `${t}: ${WHAT[S[cur].id]}.` }); setCur(cur + 1)
    if (cur + 1 === S.length) complete(`w:archbuild-${a}`, 10, 2)
  }
  return <Fig id="archbuild" title="Postav blokovú schému" how="Do zvýraznenej pozície vyber správny blok.">
    <Seg label="Architektúra" value={a} onChange={reset} opts={[{ v: 'vn', t: 'Von Neumann' }, { v: 'hv', t: 'Harvard' }]} />
    <Svg w={340} h={256} label="Schéma na doplnenie"><Defs />
      <rect className="frame" x="86" y="66" width="168" height="130" rx="6" /><Tx x={170} y={76} s="CPU" size={13} c="mut" />
      {a === 'vn' ? <><W d="M170 50V66" k="d" arrow /><W d="M50 206V130H86" k="d" arrow /><W d="M254 130H290V206" k="d" arrow /></> : <><W d="M124 50V66" k="d" arrow /><W d="M216 50V66" k="d" arrow /><W d="M170 196V206" k="d" arrow /></>}
      {S.map((s, i) => <Box key={s.id} x={s.x} y={s.y} w={s.w} h={42} s={got[s.id] ?? '?'} on={i === cur} />)}
    </Svg>
    {!fin && <div className="chips">{opts.filter(o => !Object.values(got).includes(o)).map(o => <Btn key={o} onClick={() => choose(o)}>{o}</Btn>)}</div>}
    {msg && <Note ok={msg.ok}>{msg.t}{fin && ' Schéma je hotová.'}</Note>}
    {fin && <div className="row"><Btn onClick={() => reset(a)}>Znova</Btn></div>}
  </Fig>
}
const FL = {
  SISD: { i: 1, d: 1, t: 'Jedna inštrukcia spracuje jeden údaj. Klasický sériový počítač.' },
  SIMD: { i: 1, d: 4, t: 'Jedna inštrukcia príde do všetkých jednotiek, každá má svoj údaj. Takto pracuje warp na GPU.' },
  MISD: { i: 4, d: 1, t: 'Rôzne inštrukcie nad tým istým údajom. Výsledky sa dajú porovnať, preto vysoká spoľahlivosť.' },
  MIMD: { i: 4, d: 4, t: 'Každá jednotka má vlastný program aj údaje. Viacjadrový procesor.' },
}
function Flynn() {
  const [c, setC] = useState<keyof typeof FL>('SISD'), F = FL[c], n = Math.max(F.i, F.d)
  return <Fig id="flynn" title="Flynnove štyri triedy" how="Oranžovou tečú inštrukcie, modrou údaje.">
    <Seg label="Trieda" value={c} onChange={setC} opts={(Object.keys(FL) as (keyof typeof FL)[]).map(v => ({ v, t: v }))} />
    <Svg w={340} h={196} label={F.t}><Defs />
      <Tx x={34} y={12} s="inštrukcie" size={13} c="mut" /><Tx x={170} y={12} s="jednotky" size={13} c="mut" /><Tx x={312} y={12} s="údaje" size={13} c="mut" />
      {Array.from({ length: n }, (_, k) => { const y = n === 1 ? 88 : 24 + k * 43, iy = F.i === 1 ? 88 : y, dy = F.d === 1 ? 88 : y; return <g key={k}>
        <W d={`M62 ${iy + 16}C100 ${iy + 16} 100 ${y + 16} 138 ${y + 16}`} k="c" arrow /><W d={`M284 ${dy + 16}C246 ${dy + 16} 246 ${y + 16} 202 ${y + 16}`} k="d" arrow />
        <Box x={138} y={y} w={64} h={32} s="PU" />
        {(k === 0 || F.i > 1) && <Box x={8} y={iy} w={54} h={32} s={`I${F.i > 1 ? k + 1 : ''}`} k="c" />}{(k === 0 || F.d > 1) && <Box x={284} y={dy} w={50} h={32} s={`D${F.d > 1 ? k + 1 : ''}`} />}
      </g> })}
    </Svg>
    <Note>{F.t}</Note>
  </Fig>
}

/* ---------- spínače ---------- */
// spínač: vodorovný od (x,y) dĺžky 50
const Sw = ({ x, y, on, s, f, vert }: { x: number; y: number; on: number; s: string; f: () => void; vert?: boolean }) => <g className={cx('sw', !!on && 'on')} {...act(f)} aria-label={`spínač ${s}, ${on ? 'zopnutý' : 'rozopnutý'}`} transform={vert ? `translate(${x} ${y}) rotate(90)` : `translate(${x} ${y})`}>
  <rect x="-4" y="-24" width="58" height="44" fill="transparent" stroke="none" /><circle cx="0" cy="0" r="4" /><circle cx="50" cy="0" r="4" /><path d={on ? 'M0 0H50' : 'M0 0L44 -20'} /><text transform={vert ? 'translate(25 -30) rotate(-90)' : 'translate(25 16)'} textAnchor="middle" fontSize="15">{s}</text>
</g>
function Switches() {
  const [k, setK] = useState<'OR' | 'AND' | 'NOT' | 'NAND' | 'NOR'>('OR'), [a, setA] = useState(0), [b, setB] = useState(0)
  const y = { OR: a | b, AND: a & b, NOT: 1 - a, NAND: 1 - (a & b), NOR: 1 - (a | b) }[k]
  const inv = k === 'NOT' || k === 'NAND' || k === 'NOR', ser = k === 'AND' || k === 'NAND'
  const sa = () => setA(1 - a), sb = () => setB(1 - b)
  const live = y === 1
  return <Fig id="switches" title="Logika zo spínačov" how="Ťukni na spínač. Sleduj, kadiaľ môže tiecť prúd.">
    <Seg label="Funkcia" value={k} onChange={setK} opts={(['OR', 'AND', 'NOT', 'NAND', 'NOR'] as const).map(v => ({ v, t: v }))} />
    <Svg w={340} h={210} label={`${k}: žiarovka ${y ? 'svieti' : 'nesvieti'}`}>
      <W d="M30 90V30H70" v={live} /><path className="bat" d="M14 90H46M20 102H40M14 114H46M20 126H40" /><W d="M30 126V190H300" v={live} />
      {!inv && ser && <><Sw x={80} y={30} on={a} s="A" f={sa} /><W d="M130 30H170" v={live} /><Sw x={170} y={30} on={b} s="B" f={sb} /><W d="M220 30H300V84" v={live} /><W d="M70 30H80" v={live} /></>}
      {!inv && !ser && <><W d="M70 30H90V30H110" v={live && !!a} /><W d="M90 30V96H110" v={live && !!b} /><Sw x={110} y={30} on={a} s="A" f={sa} /><Sw x={110} y={96} on={b} s="B" f={sb} /><W d="M160 96H190V30" v={live && !!b} /><W d="M160 30H190" v={live && !!a} /><W d="M190 30H300V84" v={live} /></>}
      {inv && <><rect className="res" x="70" y="20" width="56" height="20" /><Tx x={98} y={52} s="R" size={14} /><W d="M126 30H300V84" v={live} />
        {k === 'NOT' && <><W d="M200 30V60" v={!!a} /><Sw x={200} y={60} on={a} s="A" f={sa} vert /><W d="M200 110V190" v={!!a} /></>}
        {k === 'NAND' && <><W d="M200 30V44" v={a & b} /><Sw x={200} y={44} on={a} s="A" f={sa} vert /><W d="M200 94V112" v={a & b} /><Sw x={200} y={112} on={b} s="B" f={sb} vert /><W d="M200 162V190" v={a & b} /></>}
        {k === 'NOR' && <><W d="M160 30V60" v={!!a} /><Sw x={160} y={60} on={a} s="A" f={sa} vert /><W d="M160 110V190" v={!!a} /><W d="M232 30V60" v={!!b} /><Sw x={232} y={60} on={b} s="B" f={sb} vert /><W d="M232 110V190" v={!!b} /></>}</>}
      <g className={cx('bulb', live && 'on')}><circle cx="300" cy="106" r="22" /><path d="M285 91L315 121M315 91L285 121" /></g><W d="M300 128V190" v={live} />
    </Svg>
    <Note>{k === 'OR' && 'Dve cesty vedľa seba: stačí jedna.'}{k === 'AND' && 'Jedna cesta cez oba spínače: musia byť zopnuté oba.'}{k === 'NOT' && 'Zopnutý spínač ponúkne prúdu ľahšiu cestu popri žiarovke, a tá zhasne. Rezistor bráni skratu batérie.'}{k === 'NAND' && 'Skrat vznikne, len keď sú zopnuté oba. Preto svieti vždy okrem 11.'}{k === 'NOR' && 'Skrat urobí ktorýkoľvek z nich. Svieti len pri 00.'} Teraz: {k !== 'NOT' ? `A = ${a}, B = ${b}` : `A = ${a}`}, žiarovka = <b>{y}</b>.</Note>
  </Fig>
}
function Nmos() {
  const [g, setG] = useState(0)
  return <Fig id="nmos" title="Tranzistor ako spínač" how="Priveď napätie na hradlo G.">
    <Svg w={340} h={190} label={g ? 'Kanál vznikol, prúd tečie' : 'Kanál nie je, prúd netečie'}>
      <rect className="subs" x="30" y="80" width="280" height="100" rx="4" /><Tx x={170} y={160} s="substrát typu P" size={14} />
      <rect className="nn" x="50" y="80" width="70" height="42" rx="6" /><rect className="nn" x="220" y="80" width="70" height="42" rx="6" /><Tx x={85} y={102} s="N" /><Tx x={255} y={102} s="N" />
      {g === 1 && <rect className="chan" x="118" y="80" width="104" height="12" />}
      <rect className="iso" x="112" y="68" width="116" height="12" /><rect className="metal" x="122" y="50" width="96" height="18" />
      <W d="M85 80V24" v={g} /><W d="M255 80V24" v={g} /><W d="M170 50V24" v={g} k="c" />
      <Tx x={85} y={12} s="S" size={16} /><Tx x={170} y={12} s="G" size={16} /><Tx x={255} y={12} s="D" size={16} />
      {g === 1 && [130, 150, 170, 190, 210].map((x, i) => <circle key={i} className="el" cx={x} cy="86" r="3.5" style={{ animationDelay: `${i * -0.2}s` }} />)}
    </Svg>
    <div className="row"><Btn kind="main" on={!!g} onClick={() => setG(1 - g)}>{g ? 'Odpojiť napätie z G' : 'Priviesť napätie na G'}</Btn></div>
    <Note>{g ? 'Kladné napätie na G pritiahlo elektróny k povrchu. Medzi S a D je vodivý kanál typu N, tranzistor je otvorený.' : 'Medzi dvoma oblasťami N je P. Kanál chýba, S a D sú oddelené a prúd netečie.'} Medzi G a substrátom je izolačná vrstva, takže do hradla prúd netečie.</Note>
  </Fig>
}

export const basics: Record<string, () => ReactNode> = {
  convert: () => <Convert />, twos: () => <Twos />, arch: () => <Arch />, archbuild: () => <ArchBuild />, flynn: () => <Flynn />, switches: () => <Switches />, nmos: () => <Nmos />,
  'sort-io': () => <Sorter id="sort-io" title="Kam patrí zariadenie?" groups={['vstup', 'výstup', 'komunikácia', 'pamäť']} items={[
    ['klávesnica', 0], ['myš', 0], ['tablet', 0], ['tlačiareň', 1], ['obrazovka', 1], ['zvukový výstup', 1], ['terminál', 1, 'slajd ho uvádza medzi výstupnými zariadeniami'], ['Wi-Fi', 2, 'vysiela aj prijíma'], ['NFC', 2], ['modem', 2], ['pevný disk', 3, 'sekundárna, trvalá pamäť'], ['hlavná pamäť RAM', 3, 'rýchla, po vypnutí sa stratí']]} />,
  'sort-isa': () => <Sorter id="sort-isa" title="CISC alebo RISC?" groups={['CISC', 'RISC']} items={[
    ['riadenie mikroprogramom', 0], ['pevná logika', 1], ['premenlivá dĺžka inštrukcie', 0], ['pevná dĺžka inštrukcie', 1], ['veľa spôsobov adresovania', 0], ['jeden alebo dva spôsoby adresovania', 1], ['menej inštrukcií na program', 0, 'jedna zložitá inštrukcia urobí viac práce'], ['viac inštrukcií na program', 1], ['x86', 0], ['ARM', 1], ['MIPS', 1], ['RISC-V', 1], ['viac taktov na inštrukciu', 0], ['do pamäte smú len lw a sw', 1]]} />,
}
