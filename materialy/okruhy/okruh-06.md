# Okruh 6: Od sčítačky k procesoru

Zdroj: prednáška P7.

## Sčítačka a odčítačka

**Polovičná sčítačka:** dva vstupy, $S = A \oplus B$, $C = AB$. Nevie prijať prenos z nižšieho bitu, preto „polovičná“.

**Úplná sčítačka:** tri vstupy, päť hradiel (2 × XOR, 2 × AND, 1 × OR):

$S = A \oplus B \oplus C_{in}$, $C_{out} = AB + C_{in}(A \oplus B)$

S je 1 pri nepárnom počte jednotiek, $C_{out}$ pri aspoň dvoch.

| A | B | Cin | S | Cout |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 |
| 0 | 0 | 1 | 1 | 0 |
| 0 | 1 | 0 | 1 | 0 |
| 0 | 1 | 1 | 0 | 1 |
| 1 | 0 | 0 | 1 | 0 |
| 1 | 0 | 1 | 0 | 1 |
| 1 | 1 | 0 | 0 | 1 |
| 1 | 1 | 1 | 1 | 1 |

**Viac bitov:** ten istý blok $n$-krát, $C_{out}$ jedného je $C_{in}$ ďalšieho. Najnižší dostane 0, najvyšší prenos sa stane príznakom C.

> **Cena reťazenia:** najvyšší bit musí počkať, kým prenos prejde všetkými nižšími. Oneskorenie rastie s počtom bitov, pri 64 bitoch je to 64 stupňov za sebou. To je kritická cesta.

**Odčítačka nie je nový obvod.** $A - B = A + (-B) = A + \bar{B} + 1$. Pridáme režim **M**:

- M = 0: XOR pustí B bez zmeny, $C_0 = 0$, obvod sčíta.
- M = 1: XOR invertuje každý bit B, $C_0 = 1$, obvod odčíta.

Ten istý signál M teda robí dve veci: riadi XOR a dodá chýbajúcu jednotku.

<!-- widget:adder -->

## ALU a príznaky

V jednoduchom procesore sa **všetky operácie počítajú súčasne** a multiplexor na výstupe vyberie tú, ktorú určí riadiaca jednotka. Výber operácie je riadiaci signál, nie údaj.

ALU okrem výsledku hlási aj to, **aký** ten výsledok je. Bez príznakov by procesor nevedel vetviť.

| Príznak | Obvod, ktorý ho určí |
|---|---|
| Z | NOR všetkých bitov výsledku: $Z = \overline{R_3 + R_2 + R_1 + R_0}$ |
| N | priamo najvyšší bit: $N = R_3$ |
| C | prenos z najvyššej sčítačky: $C = C_{out}$ |
| V | prenos **do** a **z** najvyššieho bitu sa líšia: $V = C_3 \oplus C_{out}$ |

Iný tvar pre V pri sčítaní: $V = A_3B_3\bar{R_3} + \bar{A_3}\bar{B_3}R_3$, teda operandy majú rovnaké znamienko a výsledok opačné.

> **Na skúške** (bod 9 zoznamu zručností): „doplň do schémy obvod, ktorý určí príznak“. Povedz, odkiaľ vedú vodiče, aké hradlo použiješ a že výstup ide do príznakového registra, ktorý sa zapíše len pri aritmetickej operácii (signál zápisu príznakov). Slajdy uvádzajú význam príznakov, rovnice Z a V sú doplnené.

<!-- widget:alu -->
<!-- widget:flagcircuit -->
<!-- drill:priznaky -->

## Register, pole registrov a akumulátor

**Register** sú štyri preklápacie obvody D vedľa seba so spoločnými signálmi CLK a WRITE. Celé slovo sa preto zapíše naraz. Kým je WRITE = 0, register si drží hodnotu.

**Pole registrov:** adresa vyberá, s ktorým registrom pracujeme.

- **Dekodér (demultiplexor)** určí, do ktorého registra sa **zapíše**.
- **Multiplexor** určí, ktorý sa **číta**.

<!-- widget:regfile -->

**Akumulátor** je register, ktorého výstup sa vracia na vstup ALU. ALU sama nič nepamätá, spolu však vedia počítať v čase. Na 3 + 4 + 2 stačí jedna sčítačka a tri takty:

| Takt | WRITE | B | ACC pred | ACC po |
|---|---|---|---|---|
| 1 | 1 | 3 | 0 | 3 |
| 2 | 1 | 4 | 3 | 7 |
| 3 | 1 | 2 | 7 | 9 |
| 4 | **0** | 5 | 9 | **9** |

Štvrtý takt: WRITE = 0, takže register novú hodnotu neprevezme.

<!-- widget:accu -->

## Jednoduchý 4-bitový procesor

**Formát inštrukcie:** 4 bity = **OC** (operačný kód, 2 b) + **ADR** (adresa operandu, 2 b), teda 4 operácie × 4 adresy. Keby mal OC tri bity, bolo by 8 operácií, ale len 2 adresy. Je to rozhodnutie návrhára.

| OC | Inštrukcia | Význam | Trieda |
|---|---|---|---|
| 00 | LDA adr | ACC ← Pamäť[adr] | prenos údajov |
| 01 | ADD adr | ACC ← ACC + Pamäť[adr] | aritmetika |
| 10 | STA adr | Pamäť[adr] ← ACC | prenos údajov |
| 11 | JMP adr | PC ← adr | riadenie toku |

**Inštrukčný cyklus** je stavový automat s tromi stavmi:

1. **Výber:** obsah PC ide do pamäte programu, inštrukcia sa uloží do IR.
2. **Dekódovanie:** riadiaca jednotka rozloží OC a pripraví signály. Nič sa nezapisuje.
3. **Vykonanie:** ALU, zápis do ACC alebo pamäte, PC + 1 (pri JMP sa do PC zapíše adresa).

**Riadiaca jednotka** je automat: vstupom je OC a príznaky, výstupom riadiace signály.

| Signál | Kedy je aktívny |
|---|---|
| čítaj pamäť programu, zápis IR | výber, každá inštrukcia |
| čítaj pamäť údajov | vykonanie LDA, ADD |
| ALU: prenes B | vykonanie LDA |
| ALU: sčítaj, zápis príznakov | vykonanie ADD |
| ALU: prenes A, zápis do pamäte údajov | vykonanie STA |
| zápis ACC | vykonanie LDA, ADD |
| PC + 1 | vykonanie LDA, ADD, STA |
| PC ← adresa | vykonanie JMP |

**Zbernica:** prepájať každý blok s každým sa nedá, preto majú spoločnú cestu. V jednom okamihu smie vysielať **len jeden** zdroj.

**Čo mu chýba:** podmienený skok, viac registrov, väčšia pamäť. To rieši okruh 7.

<!-- widget:cpu4 -->
<!-- drill:instrukcia -->
