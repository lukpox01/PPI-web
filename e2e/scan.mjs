// Prejde všetky stránky v rôznych šírkach: chyby v konzole, vodorovné pretečenie, príliš malé písmo a ciele, nevykreslený LaTeX.
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { mkdirSync } from 'node:fs'
const require = createRequire(import.meta.url)
export const { chromium } = require('playwright')
export const URL0 = 'file://' + fileURLToPath(new URL('../dist-single/index.html', import.meta.url))
export const ROUTES = ['', 'zaklady', ...Array.from({ length: 10 }, (_, i) => `okruh-${i + 1}`), ...Array.from({ length: 9 }, (_, i) => `zrucnosti-${i + 1}`), ...['cpu4', 'micro', 'builder', 'pipeline', 'workbench', 'fsm', 'synth', 'race'].map(l => `laboratorium-${l}`), 'skuska']
const shots = process.argv.includes('--shots')
if (process.argv[1].endsWith('scan.mjs')) {
  if (shots) mkdirSync('e2e/shots', { recursive: true })
  const b = await chromium.launch(); let bad = 0
  for (const [w, h, cs] of [[360, 740, 'light'], [390, 844, 'dark'], [700, 900, 'light'], [1280, 860, 'dark'], [1440, 900, 'light']]) {
    const cx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: cs, reducedMotion: 'reduce', hasTouch: w < 700 }), p = await cx.newPage(), errs = []
    p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(String(e)))
    for (const r of ROUTES) {
      await p.goto(`${URL0}#${r}`); await p.waitForSelector('main h1')
      await p.evaluate(() => document.fonts.ready)
      const res = await p.evaluate(() => {
        const o = [], vw = document.documentElement.clientWidth
        if (document.documentElement.scrollWidth > vw) o.push(`strana pretiekla na ${document.documentElement.scrollWidth}`)
        const inScroll = e => { for (; e; e = e.parentElement) { const x = getComputedStyle(e).overflowX; if (x === 'auto' || x === 'scroll' || x === 'hidden') return true } return false }
        for (const e of document.querySelectorAll('main *')) {
          const r = e.getBoundingClientRect(); if (!r.width || e.closest('svg') && e.tagName !== 'svg') continue
          if ((r.right > vw + 1 || r.left < -1) && !inScroll(e.parentElement)) o.push(`mimo obrazovky: ${e.tagName}.${e.className?.baseVal ?? e.className} ${Math.round(r.left)}–${Math.round(r.right)}`)
          if (['BUTTON', 'SELECT'].includes(e.tagName) || (e.tagName === 'INPUT' && e.type !== 'checkbox')) { if (r.height < 35.5) o.push(`nízky cieľ ${Math.round(r.height)}: ${e.tagName}.${e.className} ${e.textContent.slice(0, 20)}`) }
          if (e.children.length === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 11.8 && !['SUB', 'SUP', 'I'].includes(e.tagName)) o.push(`malé písmo ${getComputedStyle(e).fontSize}: ${e.className} ${e.textContent.slice(0, 20)}`)
        }
        for (const s of document.querySelectorAll('svg.dg')) { const vb = s.viewBox.baseVal, k = s.getBoundingClientRect().width / vb.width; for (const t of s.querySelectorAll('text:not(.de)')) { const f = parseFloat(getComputedStyle(t).fontSize) * k; if (f && f < 11) { o.push(`malý text v schéme ${f.toFixed(1)}: ${t.textContent}`); break } } }
        const t = document.querySelector('main').innerText; for (const m of t.match(/\\[a-z]+|undefined|NaN|\$[^$\n]{1,30}\$|Chýba prvok[^\n]*|Chýba úloha[^\n]*/g) ?? []) if (!/^\$\d/.test(m)) o.push(`text: ${m}`)
        return [...new Set(o)].slice(0, 12)
      })
      for (const x of [...res, ...errs.splice(0)]) { bad++; console.log(`${w} #${r}: ${x}`) }
      if (shots && (w === 360 || w === 1280)) await p.screenshot({ path: `e2e/shots/${r || 'home'}-${w}.png`, fullPage: true })
    }
    await cx.close()
  }
  await b.close(); console.log(bad ? `${bad} nálezov` : `V poriadku: ${ROUTES.length} stránok × 5 šírok`); process.exit(bad ? 1 : 0)
}
