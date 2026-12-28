import { Marked } from 'marked'
import { useMemo, type ReactNode } from 'react'

/* ---------- malá podmnožina LaTeXu → HTML ---------- */
const SYM: Record<string, string> = {
  cdot: '·', oplus: '⊕', uparrow: '↑', downarrow: '↓', to: '→', leftarrow: '←', sum: 'Σ', prod: 'Π', log: 'log', ' ': '\u00a0', '{': '{', '}': '}',
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export function tex(src: string): string {
  let i = 0
  // hĺbka čiar nad výrazom, aby sa vnorené negácie neprekryli
  type R = { h: string; d: number }
  const arg = (): R => {
    while (src[i] === ' ') i++
    if (src[i] === '{') { i++; const r = seq('}'); i++; return r }
    if (src[i] === '\\') return atom()
    return { h: letter(src[i++]), d: 0 }
  }
  const letter = (c: string) => (/[A-Za-z]/.test(c) ? `<i>${c}</i>` : esc(c ?? ''))
  const atom = (): R => {
    i++
    const m = /^[A-Za-z]+/.exec(src.slice(i))
    const cmd = m ? m[0] : src[i]
    i += cmd.length
    if (cmd === 'bar' || cmd === 'overline') {
      const a = arg()
      return { h: `<span class="ov" style="--d:${a.d}">${a.h}</span>`, d: a.d + 1 }
    }
    return { h: SYM[cmd] ?? esc(cmd), d: 0 }
  }
  const seq = (end?: string): R => {
    let h = '', d = 0, last = '' // last: 'a' = operand, 'o' = operátor
    const put = (r: string) => { h += r }
    while (i < src.length && src[i] !== end) {
      const c = src[i]
      if (c === ' ') { i++; continue }
      if (c === '_' || c === '^') { i++; const a = arg(); put(c === '_' ? `<sub>${a.h}</sub>` : `<sup>${a.h}</sup>`); last = 'a'; continue }
      let r: R
      if (c === '\\') r = atom()
      else { i++; r = { h: letter(c), d: 0 } }
      d = Math.max(d, r.d)
      const raw = r.h.replace(/&lt;/, '<').replace(/&gt;/, '>')
      if ('+=⊕↑↓→←≤≥<>×'.includes(raw) || (raw === '-' && last === 'a') || (raw === '−' && last === 'a')) { put(` ${raw === '-' ? '−' : raw === '⊕' ? '<span class="xo">⊕</span>' : r.h} `); last = 'o' }
      else if (raw === '·') { put('\u2009·\u2009'); last = 'o' }
      else if (raw === '-') put('−')
      else if (',;:'.includes(raw)) { put(`${raw} `); last = 'o' }
      else {
        // tesný súčin dvoch premenných: x₁ x₂
        const op = /<i>|class="ov"/.test(r.h), prevSub = /(<\/sub>|class="ov"[^]*<\/span>)$/.test(h)
        put(last === 'a' && op && prevSub ? `\u202f${r.h}` : r.h)
        last = raw === '(' ? 'o' : 'a'
      }
    }
    return { h, d }
  }
  return `<span class="m">${seq().h}</span>`
}
const md = new Marked({ gfm: true, breaks: false })
md.use({
  extensions: [{
    name: 'tex', level: 'inline',
    start: (s: string) => s.indexOf('$'),
    // rovnaké pravidlo ako pandoc, aby registre MIPS ($1, $2) neboli matematika
    tokenizer(s: string) { const m = /^\$(?!\s)([^$\n]*[^$\s])\$(?!\d)/.exec(s); return m ? { type: 'tex', raw: m[0], text: m[1] } : undefined },
    renderer: (t: any) => tex(t.text),
  }],
})
// Tabuľky s krátkymi bunkami (pravdivostné) dostanú triedu nar, aby sa zmestili na mobil.
const wrap = (h: string) => h.replace(/<table>[^]*?<\/table>/g, t => `<div class="tw${Math.max(...t.replace(/<\/t[hd]>/g, '\n').replace(/<[^>]+>/g, '').split('\n').map(x => x.trim().length)) <= 7 ? ' nar' : ''}" tabindex="0">${t}</div>`)
export const mdHtml = (s: string) => wrap(md.parse(s, { async: false }) as string)
export const mdInline = (s: string) => md.parseInline(s, { async: false }) as string

export function Md({ s, className = '' }: { s: string; className?: string }) {
  const html = useMemo(() => mdHtml(s), [s])
  return <div className={`md ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
}
export const I = ({ s }: { s: string }) => <span dangerouslySetInnerHTML={{ __html: mdInline(s) }} />
export const T = ({ s }: { s: string }) => <span dangerouslySetInnerHTML={{ __html: tex(s) }} />

/* ---------- rozdelenie študijného textu na časti a vložené cvičenia ---------- */
export type Part = { t: 'md'; s: string } | { t: 'widget' | 'drill'; name: string }
export type Section = { title: string; parts: Part[] }
export type Doc = { title: string; intro: Part[]; sections: Section[] }
const split = (s: string): Part[] =>
  s.split(/(<!-- (?:widget|drill):[\w-]+ -->)/).flatMap<Part>(q => {
    const m = /<!-- (widget|drill):([\w-]+) -->/.exec(q)
    if (m) return [{ t: m[1] as 'widget', name: m[2] }]
    return q.trim() ? [{ t: 'md', s: q }] : []
  })
export function parseDoc(src: string): Doc {
  const [head, ...rest] = src.split(/^## /m)
  const title = /^# (.+)$/m.exec(head)?.[1] ?? ''
  return {
    title: title.replace(/^Okruh \d+: /, ''),
    intro: split(head.replace(/^# .+$/m, '')),
    sections: rest.map(r => { const n = r.indexOf('\n'); return { title: r.slice(0, n).trim(), parts: split(r.slice(n + 1)) } }),
  }
}
export function RenderParts({ parts, widget, drill }: { parts: Part[]; widget: (n: string) => ReactNode; drill: (n: string) => ReactNode }) {
  return <>{parts.map((p, i) => p.t === 'md' ? <Md key={i} s={p.s} /> : <div key={i} className="embed">{p.t === 'widget' ? widget(p.name) : drill(p.name)}</div>)}</>
}
