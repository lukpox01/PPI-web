# Okruh 10: Moderné architektúry

Zdroj: prednáška P12.

## Moderné procesory

Základ ostal rovnaký, každé jadro má ALU, registre, riadiacu jednotku, zbernice a linku. Pribudli vrstvy, ktoré robia **viac práce za sekundu**: linka → cache (rýchla pamäť blízko jadra) → superskalár (viac inštrukcií v takte) → viac jadier → akcelerátory (GPU, NPU).

| | x86-64 | ARM (AArch64) | RISC-V |
|---|---|---|---|
| Typ | CISC | RISC | RISC |
| Dĺžka inštrukcie | 1 až 15 bajtov | 4 bajty | 4 bajty (voliteľne 2) |
| Všeobecné registre | 16 | 31 | 32 (x0 je vždy 0) |
| Licencia | Intel, AMD | licencia od firmy Arm | otvorený štandard |
| Kde | PC, notebooky, servery | mobily, Apple Mac, servery | vnorené systémy, výskum |

**CISC navonok, RISC vnútri:** dnešný x86 dekodér preloží zložitú inštrukciu na mikrooperácie (µop). `ADD [x], EAX` sa zmení na LOAD t, [x] → ADD t, t, EAX → STORE [x], t. Navonok ostáva CISC kvôli **kompatibilite**, vnútri je RISC kvôli **linke**. Oproti okruhu 7 µop nejdú jedna po druhej, ale tečú linkou a vykonávajú sa paralelne.

**Prečo viac jadier:** frekvencia už výrazne nerastie, čip by sa prehrial. Jadrá majú vlastné L1 a L2 cache, zdieľajú L3 a cestu do pamäte, preto potrebujú pravidlá prístupu (arbitráž, okruh 8).

**Rôzne jadrá na čipe:** výkonné (P) na náročné úlohy, úsporné (E) na pozadie, k tomu GPU a NPU. Apple M4 má 4 P + 6 E jadier, 10 jadier GPU a 16 jadier Neural Engine so spoločnou pamäťou. Úloha ide tam, kde ju čip urobí najúspornejšie.

**Systém na čipe (SoC):** celý počítač na jednom čipe, teda CPU, GPU, NPU, DMA, radič pamäte aj periférie na vnútornej zbernici s arbitrom. Príkladom je aj ESP32. Novší smer sú **čiplety**: čip rozdelený na menšie dlaždice, často z rôznych výrobných procesov, v jednom puzdre (P1 s. 40).

<!-- widget:sort-cpu -->

## CPU a GPU: latencia, priepustnosť, SIMD

- **Latencia:** ako rýchlo je hotová **jedna** úloha.
- **Priepustnosť:** **koľko** úloh je hotových za sekundu.

| | CPU | GPU |
|---|---|---|
| Jadrá | málo veľkých | tisíce malých |
| Plocha čipu | riadenie, predikcia skokov, veľká cache | hlavne ALU |
| Cieľ | nízka latencia | vysoká priepustnosť |

<!-- widget:cpugpu -->

**Warp:** GPU nespúšťa vlákna jednotlivo, ale v skupinách po **32**. Všetky vykonávajú tú istú inštrukciu nad inými údajmi, čo je **SIMD**. Výber a dekódovanie sa zaplatí raz, výpočet 32-krát.

**Divergencia:** pri podmienke idú vlákna warpu rôznymi vetvami. Obe vetvy sa vykonajú **po sebe**, neaktívne vlákna sú maskované. Pri dvoch rovnako dlhých vetvách warp stráca polovicu výkonu.

> **Paralela s linkou:** skok je drahý v linke aj na GPU. V linke spôsobí riadiaci hazard, na GPU divergenciu.

<!-- widget:warp -->

**Štruktúra GPU:** veľa prúdových multiprocesorov (SM), každý s plánovačom warpov, registrami, ALU a L1. Spoločná je L2 a veľmi rýchla pamäť. **Úzkym hrdlom je spojenie s CPU (PCIe)**, preto sa údaje kopírujú raz a počíta sa s nimi čo najdlhšie.

| GPU sa oplatí | GPU sa neoplatí |
|---|---|
| grafika: každý pixel rovnako | program s veľa podmienkami a skokmi |
| neurónové siete: násobenie matíc | každý krok potrebuje výsledok predošlého |
| simulácie počasia, fyzika | malé údaje, kopírovanie trvá dlhšie než výpočet |
| spracovanie obrazu a videa | operačný systém, prekladač, webový server |

<!-- drill:warp -->

## CPU, GPU, FPGA a ASIC

Čím viac je hardvér prispôsobený úlohe, tým je rýchlejší a úspornejší, ale menej flexibilný.

| | CPU | GPU | FPGA | ASIC |
|---|---|---|---|---|
| Flexibilita | najvyššia | vysoká | stredná | žiadna |
| Výkon na watt | nízky | stredný | vysoký | najvyšší |
| Cena vývoja | nízka | nízka | stredná | veľmi vysoká |
| Čas vývoja | dni | dni až týždne | týždne | mesiace až roky |
| Programuje sa v | C, Python | CUDA, OpenCL | Verilog, SV | Verilog, SV |
| Príklad | notebook | trénovanie AI | prototyp, sieť | TPU, NPU, kodek |

**Prečo je špecializácia efektívnejšia:** procesor pri každom sčítaní vyberá a dekóduje inštrukciu, číta registre a zapisuje. Väčšinu energie minie na túto **réžiu**, nie na výpočet. V špecializovanom obvode tečú údaje priamo cez sčítačky. Cenou je, že vie len jednu vec.

**FPGA:** mriežka logických blokov a prepojení. Logický blok obsahuje **LUT** (pravdivostná tabuľka, teda ľubovoľná funkcia), preklápací obvod D (1 bit registra) a MUX. Konfigurácia určí, aký obvod vznikne.

> **Prepojenie:** LUT je presne multiplexor s pravdivostnou tabuľkou na údajových vstupoch z okruhu 5.

<!-- widget:chooser -->

## Klasický a kvantový počítač

| | Klasický | Kvantový |
|---|---|---|
| Jednotka | bit: 0 alebo 1 | qubit: 0, 1 alebo „zmes“ oboch |
| Ako počíta | členy AND, OR, NOT z tranzistorov | kvantové brány „otáčajú“ stav qubitov |
| Výsledok | rovnaký vstup dá vždy rovnaký výsledok | náhodný, opakuje sa a vyhodnotí štatisticky |
| Pamäť | RAM a disk, údaje sa dajú kopírovať | bežná pamäť chýba, qubit sa **nedá skopírovať** |
| Prostredie | izbová teplota | extrémny chlad alebo vákuum |
| Chyby | veľmi zriedkavé | časté, treba ich neustále opravovať |
| Veľkosť dnes | desiatky miliárd tranzistorov | stovky až tisíce qubitov |

- **Meranie** dá vždy obyčajnú 0 alebo 1, nikdy „zmes“. Stav pred meraním určuje len pravdepodobnosť.
- **Previazanie:** výsledky meraní dvoch qubitov spolu súvisia. Keď jeden padne na hlavu, padne tak aj druhý.
- **Zloženie:** bežný počítač → prekladač → riadiaca elektronika → kvantový čip (QPU) → meranie. Kvantový je len jeden krok z piatich, zvyšok je klasická technika.

**Nahradí CPU?** Nie. Je to **akcelerátor** pre úzku skupinu úloh.

| Pomôže | Nepomôže |
|---|---|
| simulácia molekúl, nové lieky a materiály | Word, web, hry, video |
| niektoré optimalizačné úlohy (výskum prebieha) | bežné výpočty |
| v budúcnosti prelomenie dnešného šifrovania, preto vzniká postkvantová kryptografia | ukladanie údajov |

<!-- widget:qubit -->

> **Spoločná myšlienka okruhu:** neexistuje riešenie najlepšie vo všetkom. Najprv pochop úlohu, potom vyber nástroj.
