import { useId, useRef, useState, type ReactNode } from 'react'
import { I, Md, T } from './md'
import { complete } from './store'
import { parse, astTex, type Bit } from '../engine/bool'

export const cx = (...a: (string | number | false | null | undefined)[]) => a.filter(Boolean).join(' ')
export const rint = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
export const pick = <X,>(a: readonly X[]): X => a[rint(0, a.length - 1)]
export const shuffle = <X,>(a: readonly X[]): X[] => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = rint(0, i);[b[i], b[j]] = [b[j], b[i]] } return b }

/** Rám interaktívneho prvku. */
export function Fig({ title, how, children, id, wide }: { title: string; how?: string; children: ReactNode; id?: string; wide?: boolean }) {
  return <section className={cx('fig', wide && 'wide')} data-widget={id} aria-label={title}>
    <header><h3>{title}</h3>{how && <p><I s={how} /></p>}</header>
    <div className="fig-b">{children}</div>
  </section>
}
export function Btn({ children, onClick, kind = 'soft', disabled, label, on }: { children: ReactNode; onClick: () => void; kind?: 'soft' | 'main' | 'ghost'; disabled?: boolean; label?: string; on?: boolean }) {
  return <button type="button" className={cx('btn', kind, on && 'on')} onClick={onClick} disabled={disabled} aria-label={label} aria-pressed={on === undefined ? undefined : on}>{children}</button>
}
export function Seg<V extends string | number>({ value, onChange, opts, label }: { value: V; onChange: (v: V) => void; opts: { v: V; t: string }[]; label: string }) {
  return <div className="seg" role="group" aria-label={label}>
    {opts.map(o => <button type="button" key={o.v} className={cx(o.v === value && 'on')} aria-pressed={o.v === value} onClick={() => onChange(o.v)}><I s={o.t} /></button>)}
  </div>
}
export function Pick<V extends string | number>({ value, onChange, opts, label }: { value: V; onChange: (v: V) => void; opts: { v: V; t: string }[]; label: string }) {
  const id = useId()
  return <div className="pick"><label htmlFor={id}>{label}</label>
    <select id={id} value={value} onChange={e => onChange(opts[e.target.selectedIndex].v)}>{opts.map(o => <option key={o.v} value={o.v}>{o.t}</option>)}</select></div>
}
export function Bits({ v, w, onChange, label, names }: { v: number; w: number; onChange?: (v: number) => void; label: string; names?: string[] }) {
  return <div className="bits" role="group" aria-label={label}>
    {Array.from({ length: w }, (_, k) => w - 1 - k).map(i => {
      const b = Math.floor(v / 2 ** i) % 2
      const nm = names ? names[w - 1 - i] : ''
      return onChange
        ? <button type="button" key={i} className={cx('bit', b && 'on')} aria-pressed={!!b} aria-label={`${label}, ${nm || `bit ${i}`}`} onClick={() => onChange(v + (b ? -1 : 1) * 2 ** i)}>{nm && <small><T s={nm} /></small>}{b}</button>
        : <span key={i} className={cx('bit', 'ro', b && 'on')}>{nm && <small><T s={nm} /></small>}{b}</span>
    })}
  </div>
}
export function Range({ label, v, min, max, step = 1, onChange, unit = '' }: { label: string; v: number; min: number; max: number; step?: number; onChange: (v: number) => void; unit?: string }) {
  const id = useId()
  return <div className="range"><label htmlFor={id}><I s={label} /> <b>{String(v).replace('.', ',')}{unit}</b></label><input id={id} type="range" min={min} max={max} step={step} value={v} onChange={e => onChange(Number(e.target.value))} /></div>
}
export function Note({ ok, children }: { ok?: boolean | null; children: ReactNode }) {
  return <div className={cx('note', ok === true && 'ok', ok === false && 'bad')} role="status">{children}</div>
}
export const Ok = ({ ok }: { ok: boolean }) => <svg className={cx('ico', ok ? 'ok' : 'bad')} viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d={ok ? 'M3 8.5l3.2 3.3L13 4.5' : 'M4 4l8 8M12 4l-8 8'} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
export const Lamp = ({ v, label }: { v: number | null; label?: string }) => <span className={cx('lamp', v === 1 && 'on', v === null && 'na')}>{label && <T s={label} />}<b>{v === null ? '–' : v}</b></span>
export const Scroll = ({ children, label }: { children: ReactNode; label: string }) => <div className="sx" tabIndex={0} role="region" aria-label={label}>{children}</div>
/** Udržuje ďalší takt pri automatickom behu mimo Reactu. */
export { complete }

/* ---------- zadávanie výrazov ---------- */
export function ExprInput({ value, onChange, vars, ops = ["'", '+', '(', ')', '↑', '↓', '⊕'], label = 'Výraz', onEnter }: { value: string; onChange: (v: string) => void; vars: string[]; ops?: string[]; label?: string; onEnter?: () => void }) {
  const ref = useRef<HTMLInputElement>(null), id = useId()
  const ins = (t: string) => {
    const el = ref.current!, a = el.selectionStart ?? value.length, b = el.selectionEnd ?? a
    onChange(value.slice(0, a) + t + value.slice(b))
    requestAnimationFrame(() => el.setSelectionRange(a + t.length, a + t.length))
  }
  let prev: string | null = null, err = ''
  if (value.trim()) try { prev = astTex(parse(value, vars), vars) } catch (e) { err = (e as Error).message }
  return <div className="expr">
    <label htmlFor={id}><I s={label} /></label>
    <input id={id} ref={ref} value={value} onChange={e => onChange(e.target.value)} onKeyDown={e => e.key === 'Enter' && onEnter?.()} spellCheck={false} autoCapitalize="off" autoComplete="off" autoCorrect="off" placeholder={`napr. ${vars[0]}'${vars[1] ?? ''} + ${vars[vars.length - 1]}`} />
    <div className="keys">
      {vars.map(v => <button type="button" key={v} onClick={() => ins(v)}><T s={v.replace(/(\d)$/, '_$1')} /></button>)}
      {ops.map(o => <button type="button" key={o} className="op" onClick={() => ins(o)} aria-label={o === "'" ? 'negácia' : o}>{o === "'" ? 'neg' : o}</button>)}
      <button type="button" className="op" aria-label="zmazať znak" onClick={() => onChange(value.slice(0, -1))}>⌫</button>
    </div>
    <div className={cx('prev', !!err && 'err')} aria-live="polite">{prev ? <T s={prev} /> : err || 'Negáciu píš za premennú alebo zátvorku apostrofom.'}</div>
  </div>
}

/* ---------- všeobecná úloha: polia, kontrola, riešenie ---------- */
export type Field =
  | { k: 'text'; label: string; ok: Check; num?: boolean; ph?: string }
  | { k: 'expr'; label: string; vars: string[]; ok: Check; ops?: string[] }
  | { k: 'pick'; label: string; opts: string[]; ok: Check }
export type Task = { q: string; view?: ReactNode; fields: Field[]; sol: string; hint?: string }
/** Kontrola so vzorovou odpoveďou `a`. Testy ňou overujú, že každá vygenerovaná úloha má riešenie. */
export type Check = ((v: string) => boolean | string) & { a?: string }
export const ref = (a: string, f: (v: string) => boolean | string): Check => Object.assign((v: string) => f(v), { a })
export const eqNum = (n: number) => ref(String(n), v => { const t = v.trim().replace(',', '.').replace('−', '-'); return t !== '' && Math.abs(Number(t) - n) < 0.006 })
export const eqStr = (s: string) => ref(s, v => v.replace(/\s/g, '').toUpperCase() === s.replace(/\s/g, '').toUpperCase())

export function TaskView({ task, onDone, locked }: { task: Task; onDone?: (ok: boolean, tries: number) => void; locked?: boolean }) {
  const [v, setV] = useState<string[]>(() => task.fields.map(() => ''))
  const [res, setRes] = useState<(boolean | string)[] | null>(null)
  const [tries, setTries] = useState(0), [show, setShow] = useState(false), [hint, setHint] = useState(false)
  const done = res?.every(r => r === true)
  const check = () => {
    const r = task.fields.map((f, i) => { if (!v[i].trim()) return 'Doplň odpoveď.'; try { return f.ok(v[i]) } catch (e) { return (e as Error).message } })
    setRes(r); const t = tries + 1; setTries(t)
    const ok = r.every(q => q === true)
    if (ok && !show) onDone?.(true, t)
    else if (!ok) onDone?.(false, t)
  }
  const upd = (i: number, s: string) => { setV(v.map((q, k) => (k === i ? s : q))); if (res && !done) setRes(null) }
  return <div className="task">
    <Md s={task.q} />
    {task.view}
    <div className="fields">
      {task.fields.map((f, i) => <div key={i} className={cx('field', res && (res[i] === true ? 'ok' : 'bad'))}>
        {f.k === 'expr' ? <ExprInput label={f.label} vars={f.vars} ops={f.ops} value={v[i]} onChange={s => upd(i, s)} onEnter={check} />
          : f.k === 'pick' ? <div className="choices" role="group" aria-label={f.label}>{f.label && <span className="fl"><I s={f.label} /></span>}{f.opts.map(o => <button type="button" key={o} aria-pressed={v[i] === o} className={cx(v[i] === o && 'on')} onClick={() => upd(i, o)}><I s={o} /></button>)}</div>
            : <label className="tf"><span><I s={f.label} /></span><input value={v[i]} placeholder={f.ph} inputMode={f.num ? 'text' : undefined} autoCapitalize="off" autoComplete="off" spellCheck={false} onChange={e => upd(i, e.target.value)} onKeyDown={e => e.key === 'Enter' && check()} /></label>}
        {res && <span className="fr"><Ok ok={res[i] === true} />{typeof res[i] === 'string' ? <I s={res[i] as string} /> : res[i] ? 'Správne' : 'Nesedí, skús znova'}</span>}
      </div>)}
    </div>
    <div className="row">
      {!locked && !done && <Btn kind="main" onClick={check}>Skontrolovať</Btn>}
      {task.hint && !done && !hint && <Btn kind="ghost" onClick={() => setHint(true)}>Pomôcka</Btn>}
      {!locked && <Btn kind="ghost" onClick={() => setShow(!show)}>{show ? 'Skryť riešenie' : 'Ukázať riešenie'}</Btn>}
    </div>
    {hint && !done && <Note><Md s={task.hint!} /></Note>}
    {(show || done) && <div className="sol"><Md s={task.sol} /></div>}
  </div>
}
export type DrillDef = { id: string; title: string; gen: () => Task }
export function Drill({ def }: { def: DrillDef }) {
  const [n, setN] = useState(0)
  const [task, setTask] = useState(() => def.gen())
  const [ok, setOk] = useState(false), [run, setRun] = useState(0)
  return <Fig title={def.title} id={`d-${def.id}`}>
    <TaskView key={n} task={task} onDone={(g, t) => { if (g && !ok) { setOk(true); setRun(run + 1); complete(`d:${def.id}`, 15, t === 1 ? 5 : 2) } else if (!g) setRun(0) }} />
    <div className="row next"><Btn kind={ok ? 'main' : 'soft'} onClick={() => { setTask(def.gen()); setN(n + 1); setOk(false) }}>Nová úloha</Btn>{run > 1 && <span className="muted">{run} správne za sebou</span>}</div>
  </Fig>
}

/* ---------- triedenie položiek do skupín ---------- */
export function Sorter({ id, title, how, groups, items, count = 8 }: { id: string; title: string; how?: string; groups: string[]; items: [string, number, string?][]; count?: number }) {
  const deal = () => shuffle(items).slice(0, count)
  const [set, setSet] = useState(deal), [ans, setAns] = useState<number[]>([])
  const cur = ans.length, right = ans.filter((a, i) => a === set[i][1]).length, fin = cur >= set.length
  const go = (g: number) => {
    const n = [...ans, g]; setAns(n)
    if (n.length === set.length && n.every((a, i) => a === set[i][1])) complete(`w:${id}`, 15, 3)
  }
  const last = cur ? { it: set[cur - 1], a: ans[cur - 1] } : null
  return <Fig title={title} how={how} id={id}>
    <div className="sorter">
      <div className="card" aria-live="polite">{fin ? <><b>{right} z {set.length} správne</b></> : <><span className="muted">{cur + 1} z {set.length}</span><b><I s={set[cur][0]} /></b></>}</div>
      <div className="grp" data-n={groups.length}>{groups.map((g, i) => <Btn key={g} disabled={fin} onClick={() => go(i)}><I s={g} /></Btn>)}</div>
      {last && <Note ok={last.a === last.it[1]}><p><I s={`${last.it[0]}: **${groups[last.it[1]]}**${last.it[2] ? `. ${last.it[2]}` : ''}`} /></p></Note>}
      {fin && <div className="row"><Btn kind="main" onClick={() => { setSet(deal()); setAns([]) }}>Znova</Btn></div>}
    </div>
  </Fig>
}
export const flip = (b: number) => (b ? 0 : 1) as Bit
