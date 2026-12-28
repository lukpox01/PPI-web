import { useEffect, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './style.css'
import { Exam, Home, Lab, Okruh, Skills } from './pages'
import { levelOf, useStore, useToasts } from './ui/store'

const parse = (h: string) => {
  const s = h.replace(/^#/, ''); let m: RegExpExecArray | null
  if ((m = /^okruh-(10|[1-9])(?:-cast-(\d+))?$/.exec(s))) return { p: 'okruhy', key: `o${m[1]}`, el: <Okruh n={Number(m[1])} part={m[2] ? Number(m[2]) - 1 : undefined} /> }
  if (s === 'zaklady') return { p: 'okruhy', key: 'o0', el: <Okruh n={0} /> }
  if ((m = /^zrucnosti(?:-([1-9]))?$/.exec(s))) return { p: 'zrucnosti', key: `z${m[1] ?? 1}`, el: <Skills i={Number(m[1] ?? 1) - 1} /> }
  if ((m = /^laboratorium(?:-(\w+))?$/.exec(s))) return { p: 'laboratorium', key: `l${m[1] ?? ''}`, el: <Lab id={m[1] ?? 'cpu4'} /> }
  if (s === 'skuska') return { p: 'skuska', key: 's', el: <Exam /> }
  return { p: 'okruhy', key: 'home', el: <Home /> }
}
const NAV: [string, string, string, string][] = [['okruhy', '', 'Okruhy', 'M4 5h16M4 12h16M4 19h10'], ['zrucnosti', 'zrucnosti', 'Zručnosti', 'M4 12l5 5L20 6'], ['laboratorium', 'laboratorium', 'Laboratórium', 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4'], ['skuska', 'skuska', 'Skúška', 'M6 3h9l4 4v14H6zM9 12h7M9 16h7']]
function App() {
  const [h, setH] = useState(location.hash), r = parse(h), st = useStore(), lv = levelOf(st.xp), ts = useToasts()
  useEffect(() => { const f = () => setH(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useLayoutEffect(() => { if (!/-cast-/.test(h)) window.scrollTo({ top: 0, behavior: 'instant' }) }, [r.key])
  const links = NAV.map(([p, a, t, d]) => ({ p, a, t, d, cur: r.p === p ? ('page' as const) : undefined }))
  return <><header className="top"><div><a className="brand" href="#">PPI 2026</a><nav aria-label="Hlavné menu">{links.map(l => <a key={l.p} href={`#${l.a}`} aria-current={l.cur}>{l.t}</a>)}</nav>
    <a className="lvl" href="#" aria-label={`Úroveň ${lv.name}, ${st.xp} XP`}><b>{lv.name}</b><span className="meter"><i style={{ width: `${lv.frac * 100}%` }} /></span>{st.xp} XP</a></div></header>
    <div key={r.key}>{r.el}</div>
    <nav className="tabs" aria-label="Menu">{links.map(l => <a key={l.p} href={`#${l.a}`} aria-current={l.cur}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={l.d} /></svg>{l.t}</a>)}</nav>
    <div className="toasts" role="status">{ts.map(t => <div key={t.id}>{t.text}</div>)}</div></>
}
createRoot(document.getElementById('root')!).render(<App />)
