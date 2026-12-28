import { useState } from 'react'
import { OPEN, QUIZ, type Open, type Q } from '../data/quiz'
import { Btn, complete, cx, Fig, Note, shuffle } from './core'
import { I, Md } from './md'

function Mc({ q, id }: { q: Q; id: string }) {
  const [ord] = useState(() => shuffle(q.a.map((_, i) => i))), [sel, setSel] = useState<number[]>([]), done = sel.includes(0)
  return <div className="it"><p><I s={q.q} /></p>
    <div className="mc">{ord.map(i => <button type="button" key={i} disabled={done || sel.includes(i)} className={cx(sel.includes(i) && (i ? 'x' : 'r'))} onClick={() => { setSel([...sel, i]); if (!i) complete(id, sel.length ? 2 : 6) }}><I s={q.a[i]} /></button>)}</div>
    {sel.length > 0 && <Note ok={done}>{done ? <><b>Správne.</b> <I s={q.e} /></> : 'Toto nie. Skús inú možnosť.'}</Note>}</div>
}
export function OpenQ({ q, id, onScore }: { q: Open; id: string; onScore?: (f: number) => void }) {
  const [t, setT] = useState(''), [show, setShow] = useState(false), [ck, setCk] = useState<number[]>([])
  return <div className="open"><p className="big"><b><I s={q.q} /></b></p>
    <label className="ta"><span>Tvoja odpoveď (alebo si ju povedz nahlas)</span><textarea rows={4} value={t} onChange={e => setT(e.target.value)} style={{ fontFamily: 'inherit' }} /></label>
    {!show ? <div className="row"><Btn kind="main" onClick={() => setShow(true)}>Porovnať so vzorom</Btn></div> : <>
      <div className="sol"><Md s={q.m} /></div><p><b>Čo z toho si spomenul?</b></p>
      {q.p.map((p, i) => <label key={i} className="ck"><input type="checkbox" checked={ck.includes(i)} onChange={() => { const n = ck.includes(i) ? ck.filter(c => c !== i) : [...ck, i]; setCk(n); onScore?.(n.length / q.p.length); if (n.length === q.p.length) complete(id, 10, 0) }} />{p}</label>)}
      <p className="muted">{ck.length} z {q.p.length} bodov osnovy</p></>}</div>
}
export function SectionQuiz({ o, s }: { o: number; s: number }) {
  const qs = QUIZ[o].map((q, i) => ({ q, i })).filter(x => x.q.s === s), op = (OPEN[o] ?? []).map((q, i) => ({ q, i })).filter(x => x.q.s === s)
  return <>{qs.length > 0 && <div className="embed"><Fig title="Over si to"><div className="quiz">{qs.map(({ q, i }) => <Mc key={i} q={q} id={`q:${o}-${i}`} />)}</div></Fig></div>}
    {op.map(({ q, i }) => <div className="embed" key={i}><Fig title="Teoretická otázka"><OpenQ q={q} id={`o:${o}-${i}`} /></Fig></div>)}</>
}
