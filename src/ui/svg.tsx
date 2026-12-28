import type { ReactNode } from 'react'
import { cx } from './core'
import { bitOf, cubeCells, mapLayout, range, type Cube, type Tri } from '../engine/bool'

export const Svg = ({ w, h, children, label, max, min }: { w: number; h: number; children: ReactNode; label: string; max?: number; min?: number }) =>
  <svg className="dg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} style={{ maxWidth: max ?? w * 1.35, minWidth: min }}>{children}</svg>
/** Vodič: v = hodnota (1 svieti), k = typ (d údaje, c riadenie). */
export const W = ({ d, v, k, arrow }: { d: string; v?: number | boolean | null; k?: 'd' | 'c'; arrow?: boolean }) =>
  <path className={cx('w', k, !!v && 'on')} d={d} markerEnd={arrow ? `url(#a${v ? 'on' : k ?? ''})` : undefined} />
export const Defs = () => <defs>{['', 'd', 'c', 'on'].map(k => <marker key={k} id={`a${k}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" className={cx('ah', k)} /></marker>)}</defs>
export const Tx = ({ x, y, s, a = 'middle', c, size = 14 }: { x: number; y: number; s: ReactNode; a?: 'start' | 'middle' | 'end'; c?: string; size?: number }) =>
  <text x={x} y={y} textAnchor={a} className={c} fontSize={size} dominantBaseline="central">{s}</text>
/** Hradlo podľa IEC: značka v obdĺžniku, krúžok = negácia výstupu. */
export const G = ({ x, y, w = 34, h = 40, s, neg, v, name }: { x: number; y: number; w?: number; h?: number; s: string; neg?: boolean; v?: number; name?: string }) => <g className={cx('gate', !!v && 'on')}>
  <rect x={x} y={y} width={w} height={h} rx="2" />
  <Tx x={x + w / 2} y={y + 13} s={s} size={15} />
  {neg && <circle cx={x + w + 4} cy={y + h / 2} r="4" />}
  {name && <Tx x={x + w / 2} y={y + h + 9} s={name} size={12} c="mut" />}
</g>
export const Box = ({ x, y, w, h, s, sub, on, k, onClick }: { x: number; y: number; w: number; h: number; s: ReactNode; sub?: ReactNode; on?: boolean; k?: 'c' | 'm'; onClick?: () => void }) => <g className={cx('bx', on && 'on', k, onClick && 'hit')} onClick={onClick}>
  <rect x={x} y={y} width={w} height={h} rx="4" />
  <Tx x={x + w / 2} y={sub !== undefined ? y + h / 2 - 9.5 : y + h / 2} s={s} size={14} />
  {sub !== undefined && <Tx x={x + w / 2} y={y + h / 2 + 8.5} s={sub} size={14} c={typeof sub === 'string' && /^[a-zá-ž ]+$/.test(sub) ? undefined : 'mono'} />}
</g>
export const Dot = ({ x, y, v }: { x: number; y: number; v?: number }) => <circle className={cx('dot', !!v && 'on')} cx={x} cy={y} r="3" />
export const act = (f: () => void) => ({ role: 'button', tabIndex: 0, onClick: f, onKeyDown: (e: any) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f() } } })

/* ---------- Karnaughova mapa ---------- */
export type Loop = { cube: Cube; c?: number }
const runs = (ix: number[]) => { const o: number[][] = []; for (const i of ix) { const l = o[o.length - 1]; if (l && l[l.length - 1] === i - 1) l.push(i); else o.push([i]) } return o }
export function KMap({ vars, f, loops = [], onCell, sel, nRow, name, codes, small, hot }: {
  vars: string[]; f: (Tri | null)[]; loops?: Loop[]; onCell?: (de: number) => void; sel?: Set<number>; nRow?: number; name?: string; codes?: boolean; small?: boolean; hot?: number
}) {
  const n = vars.length, L = mapLayout(n, nRow), C = 44, nc = L.cols.length, nr = L.rows.length
  const top = 12 + L.nCol * 18, left = 14 + L.nRow * 26
  const wd = left + nc * C + 12, ht = top + nr * C + 12
  const bar = (codes: number[], bits: number, i: number) => runs(range(codes.length).filter(k => (codes[k] >> (bits - 1 - i)) & 1))
  const nm = (v: string) => { const m = /^(\D+)(\d+)$/.exec(v); return m ? <><tspan fontStyle="italic">{m[1]}</tspan><tspan fontSize="10" dy="3">{m[2]}</tspan></> : <tspan fontStyle="italic">{v}</tspan> }
  return <svg className={cx('dg kmap', small && 'small')} viewBox={`0 0 ${wd} ${ht}`} style={{ maxWidth: wd * (small ? 1 : 1.3) }} role="group" aria-label={`Mapa ${name ?? 'funkcie'}`}>
    {range(L.nCol).map(i => bar(L.cols, L.nCol, i).map((r, k) => { const y = top - 7 - (L.nCol - 1 - i) * 18, a = left + r[0] * C + 3, b = left + (r[r.length - 1] + 1) * C - 3; return <g key={`${i}${k}`} className="mv"><path d={`M${a} ${y}H${b}`} />{k === 0 && <text x={(a + b) / 2} y={y - 5} textAnchor="middle" fontSize="14">{nm(vars[L.nRow + i])}</text>}</g> }))}
    {range(L.nRow).map(i => bar(L.rows, L.nRow, i).map((r, k) => { const x = left - 7 - (L.nRow - 1 - i) * 26, a = top + r[0] * C + 3, b = top + (r[r.length - 1] + 1) * C - 3; return <g key={`${i}${k}`} className="mv"><path d={`M${x} ${a}V${b}`} />{k === 0 && <text x={x - 5} y={(a + b) / 2} textAnchor="end" dominantBaseline="central" fontSize="14">{nm(vars[i])}</text>}</g> }))}
    {name && <text x={2} y={12} fontSize="14" fontWeight="600">{name}</text>}
    {L.rows.map((_, r) => L.cols.map((_, c) => {
      const d = L.de(r, c), v = f[d], x = left + c * C, y = top + r * C
      return <g key={d} className={cx('cell', v === 1 && 'one', v === 2 && 'dc', sel?.has(d) && 'sel', hot === d && 'hot', onCell && 'hit')} data-de={d}
        {...(onCell ? { ...act(() => onCell(d)), 'aria-label': `bod ${range(n).map(i => bitOf(d, i, n)).join('')}, hodnota ${v === 2 ? 'x' : v ?? 'prázdna'}`, 'aria-pressed': sel ? sel.has(d) : undefined } : {})}>
        <rect x={x} y={y} width={C} height={C} />
        <text x={x + C / 2} y={y + C / 2 + 1} textAnchor="middle" dominantBaseline="central" fontSize="18">{v === 2 ? 'x' : v ?? ''}</text>
        {codes !== false && <text className="de" x={x + C - 4} y={y + C - 6} textAnchor="end" fontSize="10">{d}</text>}
      </g>
    }))}
    {loops.map(({ cube, c = 0 }, k) => {
      const cells = new Set(cubeCells(cube, n))
      const rs = runs(range(nr).filter(r => L.cols.some((_, q) => cells.has(L.de(r, q))))), cs = runs(range(nc).filter(q => L.rows.some((_, r) => cells.has(L.de(r, q)))))
      const p = 4 + (k % 3) * 3
      return rs.flatMap(r => cs.map(q => {
        // skupina cez okraj mapy je na okraji otvorená
        const wrapC = cs.length > 1, wrapR = rs.length > 1
        const x1 = left + q[0] * C + (wrapC && q[0] === 0 ? -9 : p), x2 = left + (q[q.length - 1] + 1) * C + (wrapC && q[q.length - 1] === nc - 1 ? 9 : -p)
        const y1 = top + r[0] * C + (wrapR && r[0] === 0 ? -9 : p), y2 = top + (r[r.length - 1] + 1) * C + (wrapR && r[r.length - 1] === nr - 1 ? 9 : -p)
        return <rect key={`${k}-${r[0]}-${q[0]}`} className={`loop l${c % 6}`} x={x1} y={y1} width={x2 - x1} height={y2 - y1} rx="11" />
      }))
    })}
  </svg>
}
export const LoopKey = ({ c }: { c: number }) => <span className={`lk l${c % 6}`} aria-hidden="true" />
