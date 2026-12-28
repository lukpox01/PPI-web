import { useSyncExternalStore } from 'react'

export type ExamRec = { d: string; pts: number; ok: boolean }
export type State = { xp: number; done: Record<string, number>; know: Record<string, 1>; days: string[]; exams: ExamRec[]; right: number }
const KEY = 'ppi-2026'
const empty = (): State => ({ xp: 0, done: {}, know: {}, days: [], exams: [], right: 0 })
let state: State = empty()
try { const s = localStorage.getItem(KEY); if (s) state = { ...empty(), ...JSON.parse(s) } } catch { /* bez úložiska postup žije len do zatvorenia stránky */ }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => {
  state = { ...state, ...p }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* detto */ }
  subs.forEach(f => f())
}
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => state)
export const getState = () => state

export const LEVELS: [number, string][] = [[0, 'Bit'], [60, 'Hradlo'], [180, 'Sčítačka'], [400, 'ALU'], [750, 'Register'], [1250, 'Procesor'], [2000, 'Multiprocesor']]
export function levelOf(xp: number) {
  let i = 0
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++
  const lo = LEVELS[i][0], hi = LEVELS[i + 1]?.[0] ?? null
  return { i, name: LEVELS[i][1], next: hi, nextName: LEVELS[i + 1]?.[1], frac: hi ? (xp - lo) / (hi - lo) : 1 }
}
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export function streak(days: string[]) {
  const s = new Set(days), d = new Date()
  if (!s.has(day(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (s.has(day(d))) { n++; d.setDate(d.getDate() - 1) }
  return n
}
export type Badge = { id: string; name: string; how: string; got: (s: State) => boolean }
const has = (...ids: string[]) => (s: State) => ids.every(i => s.done[i])
const nDone = (p: string) => (s: State) => Object.keys(s.done).filter(k => k.startsWith(p)).length
export const BADGES: Badge[] = [
  { id: 'prvy', name: 'Prvý takt', how: 'Vyrieš prvé cvičenie', got: s => s.right > 0 || Object.keys(s.done).length > 0 },
  { id: 'mapa', name: 'Kartograf', how: 'Správna MDNF aj MKNF', got: has('d:mdnf', 'd:mknf') },
  { id: 'automat', name: 'Automatik', how: 'Automat, budiace funkcie a syntéza', got: has('d:automat', 'd:budiace', 'w:synth') },
  { id: 'adder', name: 'Sčítané', how: 'Všetky štyri príznakové obvody', got: has('w:flagcircuit') },
  { id: 'micro', name: 'Mikroprogramátor', how: 'Navrhni tri vlastné inštrukcie v RTL', got: s => nDone('w:builder-')(s) >= 3 },
  { id: 'linka', name: 'Bez bubliny', how: 'Preusporiadaj program v linke', got: has('w:nopgame') },
  { id: 'sto', name: 'Sto správnych', how: '100 správnych odpovedí', got: s => s.right >= 100 },
  { id: 'tri', name: 'Tri dni v rade', how: 'Uč sa tri dni po sebe', got: s => streak(s.days) >= 3 },
  { id: 'skuska', name: 'Skúška nanečisto', how: 'Získaj aspoň 26 bodov', got: s => s.exams.some(e => e.pts >= 26) },
]
type Toast = { id: number; text: string }
let toasts: Toast[] = [], tid = 0
const tsubs = new Set<() => void>()
const pushToast = (text: string) => {
  const id = ++tid
  toasts = [...toasts.slice(-1), { id, text }]; tsubs.forEach(f => f())
  setTimeout(() => { toasts = toasts.filter(t => t.id !== id); tsubs.forEach(f => f()) }, 2600)
}
export const useToasts = () => useSyncExternalStore(f => { tsubs.add(f); return () => { tsubs.delete(f) } }, () => toasts)

/** Zaznamená úspech. XP sú plné prvýkrát, pri opakovaní generovaných úloh menšie. */
export function complete(id: string, xp = 10, repeat = 0) {
  const first = !state.done[id], gain = first ? xp : repeat
  const before = levelOf(state.xp), had = BADGES.filter(b => b.got(state)).map(b => b.id)
  const t = day()
  set({ xp: state.xp + gain, done: { ...state.done, [id]: (state.done[id] ?? 0) + 1 }, days: state.days.includes(t) ? state.days : [...state.days.slice(-60), t], right: state.right + 1 })
  const after = levelOf(state.xp), fresh = BADGES.find(b => !had.includes(b.id) && b.got(state))
  if (fresh) pushToast(`Odznak: ${fresh.name}`)
  else if (after.i > before.i) pushToast(`Nová úroveň: ${after.name}`)
  else if (gain) pushToast(`+${gain} XP`)
}
export const toggleKnow = (id: string) => { const k = { ...state.know }; if (k[id]) delete k[id]; else k[id] = 1; set({ know: k }) }
export const addExam = (r: ExamRec) => set({ exams: [...state.exams.slice(-19), r] })
export const resetAll = () => set(empty())
