// Funkčný test v prehliadači: každá úloha sa vyrieši cez rozhranie, na každý prvok sa náhodne kliká a prejdú sa celé scenáre.
// Časti bežia súčasne ako samostatné procesy; jednu spustíš cez: node e2e/run.mjs ulohy
import { spawn } from 'node:child_process'
import { cpus } from 'node:os'
import { chromium, ROUTES, URL0 } from './scan.mjs'
const PARTS = ['ulohy', 'otazky', 'klik-0', 'klik-1', 'klik-2', 'klik-3', 'skuska', 'scenare'], part = process.argv[2]
if (!part) {
  let bad = 0; const q = PARTS.slice(), work = async () => { for (let p; (p = q.shift());) await new Promise(r => { const c = spawn(process.execPath, [process.argv[1], p], { stdio: ['ignore', 'pipe', 'pipe'] }); let o = ''; c.stdout.on('data', d => (o += d)); c.stderr.on('data', d => (o += d)); c.on('close', k => { if (k) bad++; console.log(`[${p}] ${o.trim().split('\n').join(`\n[${p}] `)}`); r() }) }) }
  await Promise.all(Array.from({ length: Math.min(PARTS.length, 2 * cpus().length) }, work)); console.log(bad ? `Zlyhalo častí: ${bad}` : 'Všetko prešlo'); process.exit(bad ? 1 : 0)
}
const is = p => part === p
const b = await chromium.launch(), fails = []
const check = (ok, t) => { if (!ok) { fails.push(t); console.log('CHYBA', t) } }
async function page(w = 390, h = 844, scheme = 'light') {
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, hasTouch: w < 700, reducedMotion: 'reduce' }), p = await c.newPage()
  p.on('pageerror', e => check(false, `${p.url().split('#')[1]}: ${e}`)); p.on('console', m => m.type() === 'error' && check(false, `konzola: ${m.text()}`)); p.setDefaultTimeout(5000)
  return p
}
const go = async (p, r) => { await p.goto(`${URL0}#${r}`); await p.waitForSelector('main h1') }
const store = p => p.evaluate(() => JSON.parse(localStorage.getItem('ppi-2026') ?? '{"done":{},"xp":0,"exams":[],"know":{}}'))
// vzorové odpovede priamo z komponentu TaskView
const answers = el => el.evaluate(n => { let f = n[Object.keys(n).find(k => k.startsWith('__reactFiber'))]; while (f && !f.memoizedProps?.task) f = f.return; return f.memoizedProps.task.fields.map(x => ({ k: x.k, a: x.ok.a, opts: x.opts })) })
async function solve(task) {
  const as = await answers(task), fs = task.locator('.fields > .field')
  for (let i = 0; i < as.length; i++) as[i].k === 'pick' ? await fs.nth(i).locator('.choices button').nth(as[i].opts.indexOf(as[i].a)).click() : await fs.nth(i).locator('input').fill(as[i].a)
  await task.getByRole('button', { name: 'Skontrolovať' }).click()
  return (await fs.locator('.ico.bad').count()) === 0 && (await task.locator('.sol').count()) === 1
}
const sane = async (p, where) => { const r = await p.evaluate(() => { const t = document.querySelector('main')?.innerText ?? ''; return { t: t.match(/undefined|NaN|\[object|\\[a-z]{3,}/)?.[0], o: document.documentElement.scrollWidth - document.documentElement.clientWidth, h: !!document.querySelector('main h1') } }); check(r.h, `${where}: stránka zmizla`); check(!r.t, `${where}: text „${r.t}“`); check(r.o <= 0, `${where}: pretečenie o ${r.o}`) }

/* 1. každá úloha trikrát: zlá odpoveď, správna odpoveď, nová úloha */
if (is('ulohy')) { const p = await page(); let n = 0
  for (let o = 0; o <= 10; o++) { await go(p, o ? `okruh-${o}` : 'zaklady')
    const ds = p.locator('[data-widget^="d-"]')
    for (let i = 0; i < await ds.count(); i++) { const d = ds.nth(i), id = await d.getAttribute('data-widget')
      await d.getByRole('button', { name: 'Skontrolovať' }).click(); check(await d.locator('.ico.bad').count() > 0, `${id}: prázdna odpoveď prešla`)
      for (let k = 0; k < 3; k++) { check(await solve(d.locator('.task')), `${id}: vzor cez rozhranie neprešiel`); await sane(p, id); await d.getByRole('button', { name: 'Nová úloha' }).click(); n++ } } }
  const s = await store(p); console.log(`úlohy: ${n} vyriešených, ${Object.keys(s.done).filter(k => k.startsWith('d:')).length} druhov, ${s.xp} XP`); await p.context().close() }

/* 2. všetky otázky a otvorené otázky */
if (is('otazky')) { const p = await page(1280, 800, 'dark'); let n = 0
  for (let o = 0; o <= 10; o++) { await go(p, o ? `okruh-${o}` : 'zaklady')
    for (const it of await p.locator('.quiz .it').all()) { const bs = it.locator('.mc button'); for (let i = 0; i < await bs.count(); i++) { if (await bs.nth(i).isEnabled()) await bs.nth(i).click() } check(await it.locator('.mc .r').count() === 1, `okruh ${o}: otázka bez správnej odpovede`); n++ }
    for (const q of await p.locator('.open').all()) { await q.getByRole('button', { name: 'Porovnať so vzorom' }).click(); for (const c of await q.locator('input[type=checkbox]').all()) await c.check(); n++ }
    for (const k of await p.locator('.know button').all()) await k.click()
    await sane(p, `otázky ${o}`) }
  await go(p, ''); check(await p.locator('.pips i:not(.on)').count() === 0, 'prehľad neukazuje zvládnuté časti'); await p.reload(); check((await store(p)).xp > 500, 'postup sa po obnovení stratil'); console.log(`otázky: ${n}`); await p.context().close() }

/* 3. náhodné klikanie na každý prvok: párne časti mobil, nepárne počítač */
if (part.startsWith('klik')) { const g = Number(part.slice(5)); let n = 0, seed = 7 + g; const rnd = m => (seed = (seed * 1103515245 + 12345) % 2147483648) % m
  for (const [w, sch] of [g % 2 ? [1200, 'light'] : [360, 'dark']]) { const p = await page(w, 800, sch)
    for (const r of [...ROUTES.slice(1, 12), 'laboratorium-cpu4', 'laboratorium-micro', 'laboratorium-builder', 'laboratorium-pipeline'].filter((_, i) => i % 2 === g >> 1)) { await go(p, r)
      const ids = await p.locator('[data-widget]:not([data-widget^="d-"])').evaluateAll(e => e.map(x => x.dataset.widget))
      for (const id of ids) for (let k = 0; k < 45; k++) {
        const el = p.locator(`[data-widget="${id}"]`).first().locator('button:enabled:visible, select:visible, input:visible, textarea:visible, svg [role=button], svg .hit, summary'), c = await el.count(); if (!c) break
        const e = await el.nth(rnd(c)).elementHandle({ timeout: 700 }).catch(() => null); if (!e) continue // prvok zmizol prekreslením
        const tag = await e.evaluate(x => x.tagName + (x.type ?? ''))
        try {
          if (tag.startsWith('SELECT')) { const o = await e.evaluate(x => x.options.length); await e.selectOption({ index: rnd(o) }) }
          else if (tag === 'INPUTrange') await e.evaluate((x, q) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(x, String(Number(x.min) + q % (Number(x.max) - Number(x.min) + 1))); x.dispatchEvent(new Event('input', { bubbles: true })) }, rnd(1000))
          else if (/^(INPUT|TEXTAREA)/.test(tag)) await e.fill(['', "a'b + c", 'x1 x2 + ', '))(', 'LDA 1\nJMP 0', 'MOV AX, 20\nXYZ', 'add $1, $2, $3\nbeq $1, $1, x', '101', '-7', 'DB 999', '🙂'][rnd(11)])
          else { await e.evaluate(x => x.scrollIntoView({ block: 'center', behavior: 'instant' })); await e.click({ timeout: 1500 }) } // bez force: klik musí naozaj trafiť prvok
        } catch (x) { check(false, `${id}: klik zlyhal: ${String(x).slice(0, 160)}`) }
        n++; if (!p.url().endsWith('#' + r)) { check(false, `${r}/${id}: klik odišiel na ${p.url().split('#')[1]}`); await go(p, r) }
        if (k % 9 === 0) await sane(p, `${r}/${id}`)
      }
      await sane(p, r) }
    await p.context().close() } console.log(`náhodné akcie: ${n}`) }

/* 4. skúška od začiatku do konca */
if (is('skuska')) for (const perfect of [true, false]) { const p = await page(); await go(p, 'skuska'); await p.getByRole('button', { name: 'Začať skúšku' }).click()
  for (let i = 0; i < 10; i++) { const t = p.locator('main .fig:visible')
    if (perfect) { if (await t.locator('.task').count()) check(await solve(t.locator('.task')), `skúška ${i + 1}: nevyriešené`); else { await t.getByRole('button', { name: 'Porovnať so vzorom' }).click(); for (const c of await t.locator('input[type=checkbox]').all()) await c.check() } }
    await sane(p, `skúška ${i + 1}`); await p.getByRole('button', { name: i < 9 ? 'Ďalšia úloha' : 'Ukončiť a vyhodnotiť' }).click() }
  const h = await p.locator('main h2').first().innerText(); check(h === (perfect ? '50 z 50 bodov' : '0 z 50 bodov'), `skúška skončila: ${h}`); console.log('skúška:', h); await p.context().close() }

/* 5. konkrétne scenáre */
if (is('scenare')) { const p = await page(1280, 900)
  await go(p, 'okruh-7-cast-4'); await p.waitForTimeout(300); const y = await p.locator('#cast-3').evaluate(e => e.getBoundingClientRect().top); check(y > 40 && y < 140, `odkaz na časť neskočil: ${y}`)
  await go(p, 'laboratorium-micro'); const m = p.locator('[data-widget=micro]'); await m.getByRole('button', { name: 'Do konca' }).click(); await m.getByRole('button', { name: 'Pamäť', exact: true }).click(); const t = await m.innerText(); check(/21\s*0*7\b/.test(t.replace(/\n/g, ' ')), `mikroprogram: Pamäť[21] nie je 7: ${t.slice(-500)}`)
  // MOV AX, ADDR postavená klikaním
  await go(p, 'laboratorium-builder'); const bd = p.locator('[data-widget=builder]'), sig = async (...k) => { for (const [n, c] of k) for (let i = 0; i < c; i++) await bd.locator('.sigb button', { has: p.locator(`small:text-is("${n}")`) }).click() }, test = bd.getByRole('button', { name: 'Otestovať inštrukciu' }), add = bd.getByRole('button', { name: 'Pridať riadok' })
  await sig(['MUX1', 2], ['WR1', 1]); await add.click(); await sig(['MEMRD#', 1]); await add.click(); await sig(['RD2', 1], ['WRAX', 1]); await test.click(); check(/Funguje na 24/.test(await bd.innerText()), 'builder: LOAD neprešiel'); check(!!(await store(p)).done['w:builder-load'], 'builder: bez záznamu')
  await go(p, 'laboratorium-pipeline'); const pl = p.locator('[data-widget=pipeline]'); await pl.getByRole('button', { name: 'Celý priebeh' }).click(); check(/nesprávny/.test(await pl.innerText()), 'linka bez ochrany má dať zlý výsledok'); await pl.getByRole('button', { name: 'obchádzanie' }).click(); await pl.getByRole('button', { name: 'Celý priebeh' }).click().catch(() => {}); check(/Výsledok je správny/.test(await pl.innerText()), 'linka s obchádzaním má dať správny výsledok')
  // klávesnica: hlavné menu a prvé tlačidlo sú dostupné tabulátorom, späť v histórii funguje
  await go(p, 'okruh-1'); const sw = p.locator('[data-widget=switches] .sw').first(); await sw.focus(); for (const v of ['zopnutý', 'rozopnutý']) { await p.keyboard.press('Enter'); check((await p.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')).endsWith(', ' + v), `spínač po stlačení Enter stratil fokus alebo nie je ${v}`) }
  await go(p, ''); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await p.waitForTimeout(100); check(p.url().endsWith('#zrucnosti'), `Tab a Enter v menu: ${p.url()}`); await p.goBack(); check(await p.locator('h1').innerText() === 'PPI na skúšku', 'späť v histórii')
  for (const bad of ['okruh-11', 'okruh-0', 'nieco', 'zrucnosti-99', '%E0%A4%A']) { await go(p, bad); await sane(p, `#${bad}`) }
  await p.context().close() }
if (is('scenare')) { // bez úložiska
  const p = await page(); await p.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('zakázané') } })); await go(p, 'zaklady'); const d = p.locator('[data-widget=d-prevody]'); check(await solve(d.locator('.task')), 'bez úložiska úloha nefunguje'); await p.context().close() }
if (is('scenare')) { // hrdina beží, keď je pohyb povolený
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); await go(p, ''); const a = await p.locator('.cap').innerText(); await p.waitForTimeout(3600); check(a !== await p.locator('.cap').innerText(), 'procesor na úvode nebeží'); await c.close() }
await b.close(); console.log(fails.length ? `${fails.length} chýb` : 'Všetko prešlo'); process.exit(fails.length ? 1 : 0)
