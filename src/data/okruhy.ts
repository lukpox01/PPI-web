import { parseDoc, type Doc } from '../ui/md'
const raw = import.meta.glob('../../materialy/okruhy/okruh-*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const get = (n: number) => parseDoc(raw[`../../materialy/okruhy/okruh-${String(n).padStart(2, '0')}.md`])
export const DOCS: Doc[] = Array.from({ length: 11 }, (_, i) => get(i))
export const SRC = ['', 'P1', 'P2 a P3', 'P4', 'P5', 'P6', 'P7', 'P8 a P9', 'P10 (slajdy chýbajú)', 'P11', 'P12']
export const LEAD: string[] = [
  'Prevody, doplnkový kód a príznaky. Slajdy ich berú ako samozrejmosť, na skúške sú prvé v zozname.',
  'Z čoho sa skladá počítač, ako sa počítače triedia a prečo stačí tranzistor na každú logickú funkciu.',
  'Od slovného zadania cez mapu k obvodu z členov NAND alebo NOR.',
  'Viac funkcií naraz, obvody s pamäťou a preklápacie obvody, ktoré ju tvoria.',
  'Z vety v zadaní urob automat a z automatu hotový obvod, ktorý stihne svoj takt.',
  'Obvody bez hodín, preteky premenných, krátke výpadky a stavebné bloky ako multiplexor.',
  'Od piatich hradiel po procesor, ktorý vykoná vlastný program.',
  'Čo sa naozaj deje v jednom takte a ako procesor hovorí s pamäťou.',
  'Ako procesor nájde operand, zavolá podprogram a podelí sa o zbernicu.',
  'Prekrývanie inštrukcií, koľko to ušetrí a kedy sa linka zasekne.',
  'Viac jadier, GPU, FPGA, ASIC a kvantové počítače. Kedy ktorý.',
]
