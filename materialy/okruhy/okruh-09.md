# Okruh 9: Prúdové spracovanie inštrukcií

Zdroj: prednáška P11.

## Princíp a zrýchlenie

**Problém:** kým beží jedna fáza inštrukcie, ostatné časti procesora čakajú. Z piatich taktov pracuje ALU v jedinom.

**Myšlienka:** fázy rôznych inštrukcií sa **prekrývajú** ako pri práčke, sušičke a žehličke. Tri koše trvajú postupne 9 hodín, prúdovo 5. Jeden kôš trvá stále 3 hodiny, ale hotový kôš pribudne každú hodinu.

> **Kľúčová veta:** prúdové spracovanie nezrýchli jednu inštrukciu. Zvýši **priepustnosť**, teda to, ako často sú inštrukcie hotové.

Pre $n$ inštrukcií a $k$ fáz:

| | Počet taktov |
|---|---|
| bez linky | $n · k$ |
| s linkou | $k + (n - 1)$ |

Prvá inštrukcia potrebuje $k$ taktov, každá ďalšia pridá jeden. Zrýchlenie:

$S = n·k / (k + n - 1)$

Pre $k = 5$: pri $n = 10$ je 50/14 = 3,57, pri $n = 1000$ je 4,98. **Pre dlhý program sa blíži k počtu fáz $k$**, ale len ak linka nikdy nestojí.

**Čo to stojí:** medzi fázami musia byť **registre** (IF/ID, ID/EX, EX/MEM, MEM/WB) a takt určuje **najpomalšia fáza**. Ak fázy trvajú 200, 120, 200, 200 a 100 ps, takt je 200 ps plus réžia registrov, aj keď ID potrebuje len 120 ps.

<!-- widget:speedup -->
<!-- drill:zrychlenie -->

## Fázy linky MIPS a prečo RISC

| Fáza | Čo robí | Hardvér |
|---|---|---|
| **IF** | výber inštrukcie | PC, pamäť inštrukcií, +4 |
| **ID** | dekódovanie a čítanie registrov | pole registrov |
| **EX** | výpočet, adresa, porovnanie | ALU |
| **MEM** | čítanie alebo zápis údaja (lw, sw) | pamäť údajov |
| **WB** | zápis výsledku do registra | MUX a pole registrov |

| Inštrukcia | ID | EX | MEM | WB |
|---|---|---|---|---|
| add $3, $4, $5 | čítaj $4, $5 | $4 + $5 | – | $3 ← výsledok |
| lw $2, 8($1) | čítaj $1 | $1 + 8 | čítaj M[adr] | $2 ← údaj |
| sw $2, 8($1) | čítaj $1, $2 | $1 + 8 | M[adr] ← $2 | – |
| beq $1, $2, L | čítaj $1, $2 | $1 − $2, cieľ | – | – |

Každá inštrukcia prejde **všetkými** fázami, aj keď v niektorej nič nerobí. Vďaka tomu majú všetky rovnakú dĺžku a linka je jednoduchá.

**Prečo je pre linku vhodný RISC:**

- **pevná dĺžka 32 bitov**: výber je jedno čítanie, PC vždy + 4,
- **load a store**: do pamäte smú len lw a sw,
- **32 registrov**: operandy sú väčšinou v registroch,
- **málo spôsobov adresovania**: register + posun, jedno sčítanie v EX,
- **pevné polia**: čísla registrov sú vždy na rovnakom mieste, dajú sa čítať hneď.

> **Prečo nie CISC:** premenlivá dĺžka znamená, že nevieme, kde začína ďalšia inštrukcia, kým aktuálnu nedekódujeme. Zložité adresovanie by predĺžilo niektorú fázu a tým takt celej linky.

## Hazardy v linke a ich riešenia

**Hazard:** ďalšia inštrukcia nemôže pokračovať v najbližšom takte.

| Hazard | Príčina | Príklad | Riešenie |
|---|---|---|---|
| **štruktúrny** | dve inštrukcie chcú ten istý hardvér | jedna pamäť pre IF aj MEM | zdvojiť hardvér, oddelené cache |
| **údajový** | potrebuje výsledok, ktorý ešte nie je zapísaný | add $1, … potom sub $4, $1, … | NOP, preusporiadanie, obchádzanie |
| **riadiaci** | skok sa rozhoduje podľa ešte nezapísanej hodnoty | sub $1, … potom beq $1, $0, L | NOP pred skokom |

**Pravidlo dvoch inštrukcií:** register sa zapíše v **prvej** polovici taktu WB a číta v **druhej** polovici ID. Medzi zápisom a čítaním preto stačia **dve** inštrukcie. Druhá závislá inštrukcia v poradí (o dve ďalej) potrebuje už len jednu NOP.

**Tri riešenia údajového hazardu:**

1. **NOP**: správne, ale pomalé.
2. **Preusporiadanie**: namiesto NOP vložíme nezávislé inštrukcie. Robí to prekladač. Na slajde klesli 4 NOP na 1 a program je o 3 takty kratší.
3. **Obchádzanie (forwarding)**: výsledok ALU existuje už po EX, tak ho z registra EX/MEM alebo MEM/WB pošleme rovno na vstup ALU. Pri aritmetike netreba čakať.

> **Nad rámec slajdov, load-use:** obchádzanie nestačí, ak hneď za `lw` stojí inštrukcia, ktorá údaj potrebuje. Údaj je známy až po MEM, preto treba jeden čakací takt aj s obchádzaním.

> **Prečo treba pri preusporiadaní dávať pozor:** nesmie sa zmeniť význam programu. Inštrukcie sa smú vymeniť, len ak jedna nečíta ani nezapisuje register, ktorý druhá zapisuje.

<!-- widget:pipeline -->
<!-- widget:nopgame -->
<!-- drill:nop -->

> **Skutočný čip:** ESP32 má jadro Xtensa LX6 (RISC, 240 MHz) so 7-fázovou linkou. Viac fáz znamená kratšiu fázu a vyšší takt, ale aj viac taktov stratených pri hazarde.
