import { useEffect, useMemo, useState } from 'react'
import { DOCS, LEAD, SRC } from '../data/okruhy'
import { DRILLS } from '../data/drills'
import { OPEN } from '../data/quiz'
import { WIDGETS } from '../widgets'
import { Cpu4View, useRun } from '../widgets/cpu'
import * as C from '../engine/cpu4'
import { Btn, cx, Drill, Fig, Note, pick, Seg, shuffle, TaskView } from '../ui/core'
import { I, Md, RenderParts } from '../ui/md'
import { OpenQ, SectionQuiz } from '../ui/quiz'
import { addExam, BADGES, complete, levelOf, resetAll, streak, toggleKnow, useStore } from '../ui/store'

const W = (n: string) => WIDGETS[n]?.() ?? <Note ok={false}>Chýba prvok „{n}“.</Note>
const D = (n: string) => (DRILLS[n] ? <Drill def={DRILLS[n]} /> : <Note ok={false}>Chýba úloha „{n}“.</Note>)
export const slug = (i: number) => (i ? `okruh-${i}` : 'zaklady')

function HeroCpu() {
  const [s, setS] = useState(() => C.reset4()), [fx, setFx] = useState<C.Fx>()
  const one = () => { const b = C.halted4(s) && s.step > 0 ? C.reset4() : s, r = C.step4(b); setS(r.s); setFx(r.fx) }
  const [run, setRun] = useRun(one, 1500)
  useEffect(() => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setRun(true) }, [])
  return <div data-widget="hero"><Cpu4View s={s} fx={fx} hero />
    <p className="cap" aria-live="off">{fx?.text ?? 'Procesor je pripravený na prvý takt.'}</p>
    <div className="row"><Btn onClick={() => setRun(!run)}>{run ? 'Pozastaviť' : 'Spustiť'}</Btn><Btn onClick={() => { setRun(false); one() }}>Takt</Btn></div></div>
}
export function Home() {
  const st = useStore(), lv = levelOf(st.xp), sd = streak(st.days)
  const known = (i: number) => DOCS[i].sections.filter((_, k) => st.know[`${i}-${k}`]).length
  const next = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find(i => known(i) < DOCS[i].sections.length)
  const any = Object.keys(st.done).length + Object.keys(st.know).length > 0
  return <main>
    <div className="field-b"><div className="wrap hero"><div><h1>PPI na skúšku</h1><p style={{ marginTop: 16 }}>Desať okruhov podľa prednášok 2026. Každá téma má vysvetlenie, niečo na vyskúšanie a úlohy, ktoré sa generujú stále nové.</p>
      <div className="row"><a className="btn main" href={`#${slug(next ?? 1)}`}>{any && next ? `Pokračovať okruhom ${next}` : 'Začať okruhom 1'}</a><a className="btn soft" href="#skuska">Skúška nanečisto</a></div></div><HeroCpu /></div></div>
    <div className="wrap page">
      <h2>Okruhy</h2>
      <ul className="okl">{DOCS.map((d, i) => <li key={i}><a href={`#${slug(i)}`}><span className="n">{i || '±'}</span><div><h3>{d.title}</h3><p>{LEAD[i]}</p></div><span className="pips" role="img" aria-label={`zvládnuté časti: ${known(i)} z ${d.sections.length}`}>{d.sections.map((_, k) => <i key={k} className={cx(st.know[`${i}-${k}`] && 'on')} />)}</span></a></li>)}</ul>
      <div className="tri3">
        <div><h3>Čo treba vedieť urobiť</h3><p>Deväť praktických zručností zo zoznamu k skúške, každá s vlastným tréningom.</p><a href="#zrucnosti">Trénovať zručnosti</a></div>
        <div><h3>Laboratórium</h3><p>Emulátory dvoch procesorov, linky MIPS a mikroprogramu. Píš vlastné programy a krokuj ich.</p><a href="#laboratorium">Otvoriť laboratórium</a></div>
        <div><h3>Skúška nanečisto</h3><p>Desať úloh, jedna z každého okruhu, teória aj prax. Päťdesiat bodov, na úspech treba 26.</p><a href="#skuska">Vyskúšať sa</a></div></div>
      <h2 id="postup">Tvoj postup</h2>
      <p style={{ marginTop: 12 }}>Úroveň <b>{lv.name}</b>, {st.xp} XP{lv.next ? `, do úrovne ${lv.nextName} chýba ${lv.next - st.xp}` : ''}. {sd > 1 ? `Učíš sa ${sd} dni po sebe.`.replace(/([5-9]|\d\d) dni/, '$1 dní') : ''} Nič sa tu nezamyká, body sú len na prehľad.</p>
      <div className="meter" style={{ maxWidth: 420 }}><i style={{ width: `${lv.frac * 100}%` }} /></div>
      <ul className="badges">{BADGES.map(b => { const g = b.got(st); return <li key={b.id} className={cx(g && 'got')}><b>{b.name}{g ? ', získaný' : ''}</b>{b.how}</li> })}</ul>
      {any && <Reset />}
    </div></main>
}
function Reset() { const [a, setA] = useState(false); return a ? <div className="row"><span>Naozaj zmazať celý postup?</span><Btn onClick={() => { resetAll(); setA(false) }}>Zmazať</Btn><Btn kind="ghost" onClick={() => setA(false)}>Nechať</Btn></div> : <Btn kind="ghost" onClick={() => setA(true)}>Vymazať postup</Btn> }

export function Okruh({ n, part }: { n: number; part?: number }) {
  const d = DOCS[n], st = useStore(), [cur, setCur] = useState(part ?? 0)
  useEffect(() => { if (part !== undefined) document.getElementById(`cast-${part}`)?.scrollIntoView() }, [n, part])
  useEffect(() => { const f = () => { let c = 0; d.sections.forEach((_, i) => { const e = document.getElementById(`cast-${i}`); if (e && e.getBoundingClientRect().top < 160) c = i }); setCur(c) }; f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [n])
  return <main><div className="field-b"><div className="wrap okh"><a className="back" href="#">Všetky okruhy</a><h1>{n ? `${n}. ` : ''}{d.title}</h1><p>{LEAD[n]}{n ? <span className="muted"> Prednášky: {SRC[n]}.</span> : ''}</p></div></div>
    <div className="wrap page cols"><nav className="side" aria-label="Časti okruhu"><ol>{d.sections.map((s, i) => <li key={i}><button type="button" aria-current={cur === i ? 'true' : undefined} onClick={() => document.getElementById(`cast-${i}`)?.scrollIntoView()}><i className={cx(st.know[`${n}-${i}`] && 'on')} />{s.title}</button></li>)}</ol></nav>
      <div style={{ minWidth: 0 }}><RenderParts parts={d.intro.filter(p => p.t !== 'md' || !/^\s*Zdroj: [^\n]*\s*$/.test(p.s))} widget={W} drill={D} />
        {d.sections.map((s, i) => { const k = `${n}-${i}`, on = !!st.know[k]; return <section className="sec" id={`cast-${i}`} key={k}><h2><I s={s.title} /></h2><RenderParts parts={s.parts} widget={W} drill={D} /><SectionQuiz o={n} s={i} /><div className="know"><Btn on={on} onClick={() => toggleKnow(k)}>{on ? 'Tomuto rozumiem ✓' : 'Označiť: tomuto rozumiem'}</Btn></div></section> })}
        <div className="pn">{n > 0 ? <a href={`#${slug(n - 1)}`}>Späť: {DOCS[n - 1].title}</a> : <span />}{n < 10 && <a href={`#${slug(n + 1)}`}>Ďalej: {DOCS[n + 1].title}</a>}</div></div></div></main>
}

const SKILLS: { t: string; how: string; w: string[]; d: string[]; o: number }[] = [
  { t: 'Prevody bin, dec a hex', how: 'V každom smere, bez kalkulačky.', w: ['convert'], d: ['prevody'], o: 0 },
  { t: 'Doplnkový kód a príznaky', how: 'Zapíš záporné číslo, sčítaj, urči Z, N, C, V.', w: ['twos', 'alu'], d: ['doplnok', 'priznaky'], o: 0 },
  { t: 'Kombinačný obvod', how: 'Zadanie, mapa, minimálna forma, prevod na zadané členy, kontrola.', w: ['workbench'], d: ['mdnf', 'mknf', 'nand', 'analyza'], o: 2 },
  { t: 'Sekvenčný obvod', how: 'Zadanie, automat, kódovanie, budiace funkcie, výstup, kontrola odozvy.', w: ['synth'], d: ['detektor', 'inverz', 'budiace', 'automat'], o: 4 },
  { t: 'Von Neumann a Harvard', how: 'Nakresli obe schémy spamäti a vysvetli rozdiel.', w: ['archbuild', 'arch'], d: [], o: 1 },
  { t: 'Nová inštrukcia v RTL', how: 'Rozlož ju na mikrooperácie, zlúč ich do taktov a priraď signály.', w: ['builder'], d: [], o: 7 },
  { t: 'Riadiace signály zo schémy', how: 'Kto vysiela, má RD. Kto prijíma, má WR. MUX vyberá zdroj.', w: ['micro'], d: ['signaly'], o: 7 },
  { t: 'Multiplexor a demultiplexor', how: 'Realizuj funkciu, vyber zdroj, aktivuj register.', w: ['blocks'], d: ['mux'], o: 5 },
  { t: 'Doplniť obvod do procesora', how: 'Napríklad obvod, ktorý určí príznak.', w: ['flagcircuit'], d: ['priznaky'], o: 6 },
]
export function Skills({ i }: { i: number }) {
  const s = SKILLS[i], st = useStore()
  const ok = (q: (typeof SKILLS)[0]) => [...q.d.map(d => `d:${d}`), ...q.w.map(w => `w:${w}`)].filter(k => Object.keys(st.done).some(x => x === k || x.startsWith(`${k}-`))).length
  return <main><div className="field-b"><div className="wrap okh"><h1>Čo treba vedieť urobiť</h1><p>Schémy sa na skúške líšia, preto trénuj postup, nie konkrétny obrázok.</p></div></div>
    <div className="wrap page cols"><nav className="side" aria-label="Zručnosti"><ol>{SKILLS.map((q, k) => <li key={k}><button type="button" aria-current={k === i ? 'true' : undefined} onClick={() => { location.hash = `zrucnosti-${k + 1}` }}><i className={cx(ok(q) > 0 && 'on')} />{q.t}</button></li>)}</ol></nav>
      <div style={{ minWidth: 0 }} key={i}><h2>{s.t}</h2><p style={{ marginTop: 10 }}>{s.how} <a href={`#${slug(s.o)}`}>Vysvetlenie v časti {s.o ? `okruh ${s.o}` : 'Základy'}</a></p>
        {s.d.map(d => <div className="embed" key={d}>{D(d)}</div>)}{s.w.map(w => <div className="embed" key={w}>{W(w)}</div>)}</div></div></main>
}
const LAB: [string, string, string][] = [['cpu4', '4-bitový procesor', 'okruh 6'], ['micro', 'Procesor s mikroprogramom', 'okruh 7'], ['builder', 'Vlastná inštrukcia', 'okruh 7'], ['pipeline', 'Linka MIPS', 'okruh 9'], ['workbench', 'Prevodník funkcií', 'okruh 2'], ['fsm', 'Automaty', 'okruh 3'], ['synth', 'Syntéza', 'okruh 4'], ['race', 'Súbehy', 'okruh 5']]
export function Lab({ id }: { id: string }) {
  const c = LAB.find(l => l[0] === id) ?? LAB[0]
  return <main><div className="field-b"><div className="wrap okh"><h1>Laboratórium</h1><p>Emulátory a nástroje na voľné skúšanie. Pokaziť sa tu nedá nič.</p></div></div>
    <div className="wrap page"><Seg label="Nástroj" value={c[0]} onChange={v => { location.hash = `laboratorium-${v}` }} opts={LAB.map(([v, t]) => ({ v, t }))} /><div key={c[0]}>{W(c[0])}</div>
      <p className="muted" style={{ marginTop: 16 }}>Vysvetlenie: <a href={`#${c[2].replace(' ', '-')}`}>{c[2]}</a>. V prednáškach sú odporúčané aj simulátory CPUSim (cpusim.ail-lab.fiit.stuba.sk) a MIPSim.</p></div></main>
}

/* ---------- skúška nanečisto ---------- */
const PR: Record<number, string[]> = { 2: ['mdnf', 'mknf', 'nand', 'analyza'], 3: ['automat', 'inverz'], 4: ['detektor', 'kodovanie', 'budiace', 'synchronizacia'], 5: ['stabil', 'hazard', 'mux'], 6: ['priznaky', 'instrukcia'], 7: ['signaly', 'takty'], 8: ['ea', 'zasobnik'], 9: ['zrychlenie', 'nop'], 10: ['warp'] }
const make = () => { const pr = new Set(shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 6)); return Array.from({ length: 10 }, (_, k) => k + 1).map(o => pr.has(o) ? { o, task: DRILLS[pick(PR[o])].gen(), open: null } : { o, task: null, open: pick(OPEN[o]) }) }
export function Exam() {
  const st = useStore(), [ex, setEx] = useState<ReturnType<typeof make> | null>(null), [i, setI] = useState(0), [pts, setPts] = useState<Record<number, number>>({}), [end, setEnd] = useState(false), [run, setRun] = useState(0)
  const sum = Math.round(Object.values(pts).reduce((a, b) => a + b, 0) * 10) / 10, f = (x: number) => String(x).replace('.', ',')
  const start = () => { setEx(make()); setI(0); setPts({}); setEnd(false); setRun(run + 1); scrollTo(0, 0) }
  const fin = () => { setEnd(true); addExam({ d: new Date().toISOString().slice(0, 10), pts: sum, ok: sum >= 26 }); if (sum >= 26) complete('w:exam', 40, 20); scrollTo(0, 0) }
  const best = useMemo(() => Math.max(0, ...st.exams.map(e => e.pts)), [st.exams])
  return <main><div className="field-b"><div className="wrap okh"><h1>Skúška nanečisto</h1><p>Desať úloh po päť bodov, jedna z každého okruhu. Minimum je 26 bodov z 50.</p></div></div><div className="wrap page" style={{ maxWidth: 860 }}>
    {!ex ? <><Md s={`Skutočná skúška má 50 bodov a na úspech treba aspoň 26, spolu so semestrom aspoň 56. Úlohy sú dvoch typov: **teória** (vysvetliť, porovnať, čo by sa stalo, keby…) a **prax** (navrhni, vypočítaj, nakresli). Rozdelenie na desať päťbodových úloh je len pre tento tréning, slajdy ho neuvádzajú.\n\n**Tri pravidlá z P12:**\n\n1. **Vysvetľuj princíp.** Definícia nestačí. Povedz, prečo to funguje a čo by sa stalo inak.\n2. **Ukáž postup.** Boduje sa mapa, tabuľka, graf aj výsledok. Rieš preto na papieri.\n3. **Over výsledok.** Odozva na vstup, spätný prepočet alebo príznaky.\n\n**Bodovanie tu:** praktická úloha správne na prvý pokus 5 bodov, na ďalší 3 body. Teóriu si ohodnotíš sám podľa osnovy.`} />
      <div className="row"><Btn kind="main" onClick={start}>Začať skúšku</Btn></div>{st.exams.length > 0 && <p>Doteraz {st.exams.length}×, najlepší výsledok {f(best)} bodov.</p>}</>
      : end ? <><h2>{f(sum)} z 50 bodov</h2><p style={{ marginTop: 10 }}>{sum >= 26 ? 'Minimum máš splnené.' : `Do minima chýba ${f(Math.round((26 - sum) * 10) / 10)} b. Pozri si okruhy s najmenším počtom bodov.`}</p>
        <div className="tw"><table><thead><tr><th>Okruh</th><th>Typ</th><th>Body</th></tr></thead><tbody>{ex.map((e, k) => <tr key={k}><td><a href={`#${slug(e.o)}`}>{e.o}. {DOCS[e.o].title}</a></td><td>{e.task ? 'prax' : 'teória'}</td><td>{f(Math.round((pts[k] ?? 0) * 10) / 10)}</td></tr>)}</tbody></table></div><div className="row"><Btn kind="main" onClick={start}>Nová skúška</Btn></div></>
        : <><div className="chips" role="group" aria-label="Úlohy">{ex.map((e, k) => <Btn key={k} on={k === i} label={`Úloha ${k + 1}${pts[k] !== undefined ? ', ohodnotená' : ''}`} onClick={() => setI(k)}>{e.o}{pts[k] !== undefined ? ' ✓' : ''}</Btn>)}</div>
          {ex.map((e, k) => <div key={`${run}-${k}`} hidden={k !== i}><Fig title={`Úloha ${k + 1}: ${DOCS[e.o].title}`} how={e.task ? 'Prax. Rieš na papieri, zapíš výsledok.' : 'Teória. Napíš odpoveď a porovnaj ju s osnovou.'}>
            {e.task ? <TaskView task={e.task} onDone={(ok, t) => { if (ok && pts[k] === undefined) setPts({ ...pts, [k]: t === 1 ? 5 : 3 }) }} /> : <OpenQ q={e.open!} id={`o:x${e.o}`} onScore={r => setPts({ ...pts, [k]: r * 5 })} />}</Fig></div>)}
          <div className="row" style={{ justifyContent: 'space-between' }}><span>{f(sum)} bodov, úloha {i + 1} z 10</span><span className="row">{i > 0 && <Btn onClick={() => setI(i - 1)}>Späť</Btn>}{i < 9 ? <Btn kind="main" onClick={() => setI(i + 1)}>Ďalšia úloha</Btn> : <Btn kind="main" onClick={fin}>Ukončiť a vyhodnotiť</Btn>}</span></div></>}
  </div></main>
}
