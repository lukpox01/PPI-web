# Okruh 2: Kombinačné logické obvody

Zdroj: prednášky P2 a P3.

## Zápis B-funkcií a prevody

**Kombinačný obvod** má výstup závislý len od okamžitého vstupu. S $n$ vstupmi existuje $2^n$ vstupných slov.

- **Úplne definovaná** B-funkcia: $f: \{0,1\}^n → \{0,1\}$. Existuje ich $2^{2^n}$.
- **Neúplne definovaná**: niektoré vstupy sa nevyskytnú, hodnota je **x**. Existuje ich $3^{2^n}$. Za každé x smieme dosadiť 0 alebo 1 podľa toho, čo sa hodí.

**Príklad z prednášky, majoritná funkcia** $y_1(x_1, x_2, x_3)$: má hodnotu 1, ak má väčšina vstupov hodnotu 1.

| Zápis | $y_1$ (úplná) | $y_2$ (000 a 111 sa nevyskytnú) |
|---|---|---|
| číselný, jednotky | $D(3,5,6,7)$ | $D(3,5,6;\{0,7\})$ |
| číselný, nuly | $K(0,1,2,4)$ | $K(1,2,4;\{0,7\})$ |
| vektorový | $(00010111)$ | $(x001011x)$ |
| výrazom | $x_1x_2 + x_1x_3 + x_2x_3$ | 4 rovnocenné možnosti podľa voľby x |

**DE, desiatkový ekvivalent** bodu: $DE(x_1,x_2,x_3) = x_1·2^2 + x_2·2^1 + x_3·2^0$. Prvá premenná má najvyššiu váhu.

**Mapa (Karnaughova):** má $2^n$ štvorčekov a každý má práve $n$ susedov. Čiara nad stĺpcami alebo pri riadkoch označuje, kde má premenná hodnotu 1. Poradie stĺpcov je preto 00, 10, 11, 01 (Grayov kód), a nie 00, 01, 10, 11. Susedia sú aj protiľahlé okraje.

> **Častá chyba:** vypĺňanie mapy v poradí 0, 1, 2, 3. Pre tri premenné sú v hornom riadku DE **0, 2, 3, 1** a v dolnom **4, 6, 7, 5**.

<!-- widget:workbench -->
<!-- drill:zapis -->

**Funkcie dvoch premenných:** je ich $2^{2^2} = 16$. Dôležité sú:

| Funkcia | Zápis | Hodnota 1, keď |
|---|---|---|
| AND, logický súčin | $x_1x_2$ | oba vstupy sú 1 |
| OR, logický súčet | $x_1 + x_2$ | aspoň jeden je 1 |
| NAND, Shefferova | $x_1 \uparrow x_2 = \overline{x_1x_2}$ | nie sú oba 1 |
| NOR, Peirceova | $x_1 \downarrow x_2 = \overline{x_1 + x_2}$ | oba sú 0 |
| XOR, súčet modulo 2 | $x_1 \oplus x_2 = x_1\bar{x_2} + \bar{x_1}x_2$ | sú rôzne |
| XNOR, ekvivalencia | $\overline{x_1 \oplus x_2} = x_1x_2 + \bar{x_1}\bar{x_2}$ | sú rovnaké |
| inhibícia, zábrana | $\bar{x_1}x_2$ | $x_1$ nebráni a $x_2$ je 1 |
| implikácia | $x_1 → x_2 = \bar{x_1} + x_2$ | okrem prípadu 1 → 0 |

XOR pre $n$ premenných má hodnotu 1, ak má hodnotu 1 **nepárny** počet premenných. Na tom stojí súčet v úplnej sčítačke.

## Boolova algebra

B-algebra je šestica $(B(n), +, ·, \bar{\ }, 0, 1)$. Pravidlá, na ktoré sa odvolávajú úpravy:

| Č. | Pravidlo | Súčtový tvar | Súčinový tvar |
|---|---|---|---|
| 1 | komutatívnosť | $A+B = B+A$ | $AB = BA$ |
| 2 | asociatívnosť | $A+(B+C) = (A+B)+C$ | $A(BC) = (AB)C$ |
| 3 | distributívnosť | $A+BC = (A+B)(A+C)$ | $A(B+C) = AB+AC$ |
| 4 | opakovanie | $A+A = A$ | $AA = A$ |
| 5 | de Morgan | $\overline{A+B} = \bar{A}\bar{B}$ | $\overline{AB} = \bar{A}+\bar{B}$ |
| 6 | dvojitá negácia | $\overline{\overline{A}} = A$ | |
| 7 | komplement | $A+\bar{A} = 1$ | $A\bar{A} = 0$ |
| 8 | agresívnosť | $A+1 = 1$ | $A·0 = 0$ |
| 9 | neutrálnosť | $A+0 = A$ | $A·1 = A$ |
| 10 | spojovanie | $AB+\bar{A}B = B$ | $(A+B)(\bar{A}+B) = B$ |
| 11 | absorpcia | $A+AB = A$ | $A(A+B) = A$ |
| 12 | absorpcia negácie | $A+\bar{A}B = A+B$ | $A(\bar{A}+B) = AB$ |
| 13 | konsenzus | $AB+\bar{A}C+BC = AB+\bar{A}C$ | $(\bar{A}+\bar{B})(\bar{B}+\bar{C})(A+\bar{C}) = (\bar{A}+\bar{B})(A+\bar{C})$ |

> **Dualita:** pravý stĺpec vznikne z ľavého výmenou + za · a 0 za 1. Stačí sa naučiť jeden.

> **Konsenzus a hazardy:** člen $BC$ je logicky zbytočný, ale práve on odstráni statický hazard (okruh 5).

<!-- widget:algebra -->
<!-- widget:equiv -->

## Normálne formy, NAND a NOR

**Elementárny súčin** obsahuje každú premennú najviac raz, napr. $x_1\bar{x_2}x_3$. Počet písmen je jeho **rád** $r$. **Elementárny súčet** obdobne.

- **DNF** (disjunktívna, súčtová): $f = \sum g_i$, súčet elementárnych súčinov.
- **KNF** (konjunktívna, súčinová): $f = \prod h_j$, súčin elementárnych súčtov.

| Druh | Čo to je |
|---|---|
| ÚDNF, úplná | súčet mintermov, všetky súčiny majú rád $r = n$. Pre funkciu je **jediná**. |
| SDNF, skrátená | všetky prosté implikanty, vznikne z ÚDNF spájaním a pohltením |
| BDNF, bezhazardná | dynamicky dokonalá, pokrýva všetky susedné jednotky |
| IDNF, iredundantná | nedá sa vynechať ani jedno písmeno |
| MDNF, minimálna | najmenší počet písmen zo všetkých DNF |

Rovnaké druhy má aj KNF. MDNF je vždy iredundantná, ale iredundantná forma nemusí byť minimálna. Funkcia môže mať viac rovnocenných MDNF.

**Čítanie ÚKNF priamo z mapy:** pre každú nulu napíš súčet, v ktorom je premenná s hodnotou 0 priamo a s hodnotou 1 negovaná. Nula v bode 011 dá $(x_1 + \bar{x_2} + \bar{x_3})$.

**Osem foriem $g_1/g_2$:** prvé hradlo tvorí členy, druhé výstup. Šesť ďalších sa odvodí z DNF a KNF.

| Z DNF | Z KNF |
|---|---|
| AND/OR | OR/AND |
| NOR/OR | NAND/AND |
| **NAND/NAND** (Shefferova, SNF) | **NOR/NOR** (Peirceova, PNF) |
| OR/NAND | AND/NOR |

**Postup DNF → NAND/NAND:** dvakrát zneguj a na jednu negáciu použi de Morgana:

$f = \bar{a}b + a\bar{c} + d = \overline{\overline{\bar{a}b} · \overline{a\bar{c}} · \bar{d}} = (\bar{a} \uparrow b) \uparrow (a \uparrow \bar{c}) \uparrow \bar{d}$

> **Častá chyba:** jednopísmenový člen treba **negovať**. $d$ vstupuje do výstupného NAND ako $\bar{d}$.

**Postup KNF → NOR/NOR** je duálny: $f = (a+b)(c+d) = (a \downarrow b) \downarrow (c \downarrow d)$ a jednopísmenový súčet sa opäť neguje.

> **Kedy čo:** NAND/NAND vychádza z **DNF** (pokrývaš jednotky), NOR/NOR z **KNF** (pokrývaš nuly).

<!-- widget:forms -->
<!-- drill:nand -->

## Analýza kombinačného obvodu

**Úloha:** poznáme štruktúru, hľadáme správanie. Má vždy **jednoznačné** riešenie.

1. Označ výstupy vnútorných členov ($Z_1, Z_2, …$).
2. Napíš výraz každého člena.
3. Od výstupu dosadzuj späť (princíp substitúcie), až zostanú len vstupy.
4. Uprav na DNF (XOR rozpíš, použi de Morgana).
5. Zapíš do mapy, tabuľky alebo číselne.

**Príklad P2 s. 42:** $Z_1 = A \oplus B$, $Z_3 = \bar{C}$, $Z_2 = Z_1Z_3$, $Z_4 = \bar{Z_1}$, $F = Z_2 + D$, $G = CZ_4$.

$F = (A \oplus B)\bar{C} + D = \bar{A}B\bar{C} + A\bar{B}\bar{C} + D$

$G = C·\overline{A \oplus B} = \bar{A}\bar{B}C + ABC$, číselne $G = D(2,3,14,15)$

**Príklad P2 s. 44, len NAND:** $M = \overline{AB}$, $K = \overline{AM}$, $L = \overline{MB}$, $Y = \overline{KL} = A\bar{B} + \bar{A}B$, $Z = \overline{LC} = \bar{A}B + \bar{C}$. Štyri členy NAND teda tvoria XOR.

<!-- widget:analysis -->
<!-- drill:analyza -->

## Minimalizácia mapou a návrh obvodu

**Syntéza** je opačná úloha: poznáme funkciu a typy členov, hľadáme štruktúru. **Nemá jednoznačné** riešenie, preto sa zadáva kritérium, najčastejšie najmenší počet členov.

- **Implikant** je súčin, ktorý má hodnotu 1 len tam, kde má funkcia 1 alebo x.
- **Prostý implikant**: žiadna jeho časť už implikantom nie je. V mape je to oblasť, ktorú nemožno zväčšiť.
- **Pravidelná konfigurácia** stupňa $s$ má $2^s$ štvorčekov a každý v nej má práve $s$ susedov. Súčin má rád $r = n - s$.

**Postup pre DNF:**

1. Pokry všetky jednotky **čo najmenším počtom čo najväčších** konfigurácií. Hodnoty x použi, len keď pomôžu.
2. Začni jednotkami, ktoré sa dajú pokryť jediným spôsobom.
3. Každú konfiguráciu vyjadri súčinom: ostanú premenné, ktoré sa v nej nemenia.
4. Súčiny spoj súčtom.

**Pre KNF duálne:** pokrývaš nuly, konfiguráciu vyjadríš súčtom (hodnota 0 priamo, 1 negovane) a súčty spojíš súčinom.

**Dvojstupňové obvody** z normálnych foriem sú najrýchlejšie. Predpokladá sa, že negácie vstupov sú k dispozícii a počet vstupov člena nie je obmedzený.

**Príklad P3 s. 30:** $f = x_2x_3 + x_3x_4 + \bar{x_1}\bar{x_2}\bar{x_3}$. V AND/OR sú to 3 × AND + 1 × OR, v NAND/NAND 4 × NAND rovnakej štruktúry.

<!-- widget:kmap -->
<!-- drill:mdnf -->
<!-- drill:mknf -->
