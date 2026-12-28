# Okruh 8: Adresovanie, zásobník, vstup a výstup a zdieľaná zbernica

> **Upozornenie k zdroju:** súbor „PPI_10“, ktorý bol v materiáloch, obsahuje v skutočnosti prednášku P9. Slajdy P10 chýbajú. Táto kapitola je preto zostavená podľa názvov tém v okruhoch, zmienok v P7, P8, P11 a P12 a zo všeobecne platných poznatkov. **Názvy a značenie si over v originálnej prednáške P10.**

## Spôsoby adresovania

**Efektívna adresa (EA)** je skutočná adresa operandu v pamäti, ktorú procesor vypočíta z toho, čo je v inštrukcii. Pole v inštrukcii je krátke, preto sa adresa často skladá.

| Spôsob | Príklad | Kde je operand | Čítaní pamäte |
|---|---|---|---|
| bezprostredné | MOV AX, #5 | priamo v inštrukcii | 0 |
| registrové | MOV AX, R1 | v registri R1 | 0 |
| priame | MOV AX, [20] | EA = 20 | 1 |
| nepriame cez pamäť | MOV AX, [[20]] | EA = Pamäť[20] | 2 |
| nepriame cez register | MOV AX, [R1] | EA = R1 | 1 |
| bázové s posunom | MOV AX, [R1 + 8] | EA = R1 + 8 | 1 |
| indexové | MOV AX, [20 + RI] | EA = 20 + RI | 1 |
| relatívne | JMP [PC + 4] | EA = PC + 4 | 1 |

Počíta sa len čítanie operandu, nie výber samotnej inštrukcie.

**Načo ich je viac:** bezprostredné na konštanty, priame na globálne premenné, nepriame na smerníky, indexové na prvky poľa v cykle, bázové s posunom na položky štruktúry a lokálne premenné, relatívne na skoky v kóde, ktorý sa dá v pamäti premiestniť.

> **CISC a RISC:** CISC má spôsobov veľa, RISC jeden alebo dva. V MIPS je adresa vždy *register + posun*, napr. `lw $2, 8($1)`. Stačí na ňu jedno sčítanie v ALU, a to linke vyhovuje (okruh 9).

> **Náš procesor z okruhu 7** má len priame adresovanie, MAR ← IR.ADR. Nepriame by potrebovalo jedno čítanie navyše a cestu, ktorou sa prečítaná hodnota dostane do MAR.

<!-- widget:addr -->
<!-- drill:ea -->

## Zásobník a volanie podprogramu

**Zásobník** (stack) je časť pamäte s prístupom **LIFO**: posledný uložený údaj sa vyberá prvý. Na jeho vrchol ukazuje register **SP** (stack pointer). Zvyčajne rastie **k nižším adresám**.

| Operácia | RTL |
|---|---|
| PUSH X | SP ← SP − 1, Pamäť[SP] ← X |
| POP X | X ← Pamäť[SP], SP ← SP + 1 |
| CALL ADDR | SP ← SP − 1, Pamäť[SP] ← PC, PC ← ADDR |
| RET | PC ← Pamäť[SP], SP ← SP + 1 |

Pri CALL už PC ukazuje na **nasledujúcu** inštrukciu, lebo sa zvýšil vo výbere. Práve to je návratová adresa.

**Prečo nestačí JMP:** skok si nepamätá, odkiaľ prišiel. Podprogram volaný z viacerých miest by nevedel, kam sa vrátiť.

**Prečo zásobník, a nie jeden register:** pri vnorenom volaní by druhá návratová adresa prepísala prvú. V zásobníku sa uložia nad seba a vyberú sa v opačnom poradí. Preto funguje aj rekurzia.

> **Čo by sa stalo, keby:** podprogram urobil PUSH bez POP? RET by vybral uložený údaj namiesto návratovej adresy a program by skočil na nezmyselné miesto. Pri príliš hlbokej rekurzii zásobník prepíše inú časť pamäte (pretečenie zásobníka).

<!-- widget:stack -->
<!-- drill:zasobnik -->

## Vstup a výstup: oddelený a pamäťovo mapovaný

Periféria má **registre** (údajový, stavový, riadiaci), cez ktoré s ňou procesor komunikuje. Otázka je, ako ich adresovať.

| | Oddelený V/V | Pamäťovo mapovaný V/V |
|---|---|---|
| Adresový priestor | vlastný, oddelený od pamäte | spoločný, časť adries patrí perifériám |
| Inštrukcie | špeciálne IN a OUT | bežné prístupy do pamäte (MOV, lw, sw) |
| Riadiace signály | navyše IORD#, IOWR# | stačia MEMRD#, MEMWR# |
| Pamäť | celý priestor ostáva pamäti | o adresy periférií sa pamäť zmenší |
| Práca s perifériou | len IN a OUT | všetky inštrukcie a spôsoby adresovania |
| Dekódovanie adries | jednoduchšie | adresový dekodér musí rozlíšiť pamäť a periférie |
| Príklad | x86 | ARM, MIPS, ESP32 (P11 s. 24: „pamäťovo mapované registre periférií“) |

> **Rovnaká adresa, iné miesto:** pri oddelenom V/V môže existovať pamäťová adresa 5 aj V/V adresa 5. Rozlíši ich to, či je aktívny MEMRD# alebo IORD#.

> **Pozor pri cache:** pamäťovo mapovaný register sa nesmie ukladať do cache, lebo sa mení sám od seba. Program by čítal starú hodnotu.

<!-- widget:io -->

## Zdieľaná zbernica a arbitráž

Keď je na zbernici viac modulov, ktoré ju vedia riadiť (viac jadier, DMA, GPU), môžu ju chcieť naraz. **Arbiter** rozhodne, kto ju dostane. Je to blok, ktorý je na P12 s. 9 pri zbernici v SoC s otázkou „kto smie teraz?“.

**Postup:** modul aktivuje žiadosť (REQ), arbiter vyberie jedného a pridelí mu zbernicu (GNT), modul prenesie údaje a zbernicu uvoľní.

| Spôsob | Ako funguje | Výhoda | Nevýhoda |
|---|---|---|---|
| reťazové zapojenie (daisy chain) | povolenie prechádza modulmi za sebou, prvý žiadateľ si ho nechá | málo vodičov | pevná priorita, porucha preruší reťaz |
| cyklické dotazovanie (polling) | arbiter vysiela čísla modulov, žiadateľ sa ozve | menej vodičov, priorita sa dá meniť | pomalšie |
| nezávislé žiadosti | každý modul má vlastné REQ a GNT | najrýchlejšie, ľubovoľná priorita | veľa vodičov |

**Priorita:**

- **pevná**: vždy vyhrá modul s vyšším poradím. Jednoduchá, ale nízka priorita môže **hladovať**.
- **rotujúca (round robin)**: po obslúžení ide modul na koniec poradia. Spravodlivá, každý sa dostane na rad.

**Centralizovaná** arbitráž má jeden arbiter, **decentralizovaná** rozhoduje dohodou modulov.

> **Rozdiel oproti trojstavovým hradlám:** tie zabezpečia, že na vodiče vysiela len jeden zdroj. Arbiter rozhoduje, **ktorý modul** smie zbernicu v danom čase riadiť. Potrebné je oboje.

<!-- widget:arbiter -->
