# Okruh 7: Mikrooperácie, riadiaca časť, riadiace signály a zbernica

Zdroj: prednášky P8 (Ako procesor skutočne vykonáva inštrukciu) a P9 (Riadiace signály a zbernica).

## Pamäť za zbernicou: MAR, MBR a trojstavové hradlo

Doteraz mala pamäť vlastné vodiče vnútri procesora. V skutočnosti je **vonku na spoločnej zbernici**. Z toho plynie:

- adresa a údaje nejdú naraz, najprv adresa, potom údaj,
- pamäť odpovedá s oneskorením,
- adresu aj odpoveď treba podržať. Preto sú na rozhraní dva registre:

| Register | Drží | Smer |
|---|---|---|
| **MAR** (Memory Address Register) | adresu, z ktorej sa číta alebo kam sa zapisuje | len von, na adresovú zbernicu |
| **MBR** (Memory Buffer Register) | údaj, ktorý sa prečítal alebo zapisuje | obojsmerný |

**Trojstavové hradlo** rieši, ako zabezpečiť, aby na zbernicu vysielal len jeden:

| EN | Výstup |
|---|---|
| 1 | Y = X |
| 0 | odpojený, stav **Z** |

> **Prečo nestačí vysielať nulu:** nula je tiež aktívne budená hodnota. Keď jeden zdroj posiela 0 a druhý 1, vznikne **skrat**. Tretí stav nie je ďalšia logická hodnota, výstup je obvodovo odpojený.

Každý zdroj má svoje hradlo a dekodér (demultiplexor) povolí práve jedno. Pravidlo „vysiela jeden“ je vynútené obvodom, nie dohodou.

<!-- widget:tristate -->

## Mikrooperácie a mikroinštrukcie v RTL

**Mikrooperácia** je jeden medziregistrový prenos vyvolaný riadiacim signálom. Zapisuje sa v **RTL** (Register Transfer Language): šípka doľava znamená „dostane hodnotu“.

**Mikroinštrukcia** je skupina mikrooperácií, ktoré sa vykonajú **v jednom takte**.

**Môžu bežať naraz**, ak nesúperia o tú istú zbernicu ani o ten istý cieľový register. **Nemôžu**, ak jedna potrebuje výsledok druhej alebo obe vysielajú na zbernicu.

| Dvojica | Naraz? | Prečo |
|---|---|---|
| MBR ← Pamäť a IR ← MBR | nie | druhá potrebuje výsledok prvej |
| MAR ← PC a MAR ← IR.ADR | nie | dva zdroje pre jeden register |
| MAR ← PC a PC ← PC + 1 | **áno** | oba registre zapíšu na tej istej hrane, MAR dostane ešte starú hodnotu PC |

**Celý inštrukčný cyklus:**

| Fáza | Takt | Mikrooperácie |
|---|---|---|
| Výber | 1 | MAR ← PC, PC ← PC + 1 |
| Výber | 2 | MBR ← Pamäť[MAR] |
| Výber | 3 | IR ← MBR |
| LDA | 4 | MAR ← IR.ADR |
| LDA | 5 | MBR ← Pamäť[MAR] |
| LDA | 6 | ACC ← MBR |
| ADD | 4–5 | rovnako ako LDA |
| ADD | 6 | ACC ← ACC + MBR, príznaky |
| STA | 4 | MAR ← IR.ADR, MBR ← ACC |
| STA | 5 | Pamäť[MAR] ← MBR |
| JMP | 4 | PC ← IR.ADR |

<!-- widget:rtlorder -->

## Riadiace signály a riadiace slovo

Každý blok sa ovláda len troma druhmi signálov:

- **MUX**, výber zdroja,
- **WR**, zápis do registra, účinkuje na nábežnej hrane CLK,
- **RD**, povolenie výstupu na zbernicu (trojstavové hradlo).

K nim idú von z procesora **MEMRD#** a **MEMWR#**. Pozor, MEMRD# nie je RD: hovorí pamäti, že sa z nej číta.

**Čísla v názvoch:** 1 = MAR, 2 = MBR, 3 = IR, 4 = PC.

| Mikrooperácia | RTL | Riadiace signály |
|---|---|---|
| PC_TO_MAR | MAR ← PC | MUX1 = 0, WR1 = 1 |
| INC_PC | PC ← PC + 1 | MUX2 = 0, WR4 = 1 |
| MEM_RD | MBR ← Pamäť[MAR] | MEMRD# = 0 |
| MBR_TO_IR | IR ← MBR | RD2 = 1, WR3 = 1 |
| IR_TO_MAR | MAR ← IR.ADR | MUX1 = 1, WR1 = 1 |
| MBR_TO_AX | AX ← MBR | RD2 = 1, WRAX = 1 |
| AX_TO_MBR | MBR ← AX | RDAX = 1, WR2 = 1 |
| MEM_WR | Pamäť[MAR] ← MBR | MEMWR# = 0 |
| IR_TO_PC | PC ← IR.ADR | MUX2 = 1, WR4 = 1 |
| ALU_ADD | AX ← AX + BX | ALU = ADD, RDALU = 1, WRAX = 1, WRF = 1 |

> **Vzor, ktorý stačí poznať:** kto vysiela na zbernicu, dostane **RD**. Kto prijíma, dostane **WR**. Multiplexor nastavujeme, len keď za ním niekto zapisuje.

**Riadiace slovo** je jeden riadok núl a jednotiek, jeden bit pre každý zo 14 vodičov. Znak x znamená, že na hodnote nezáleží.

**Prečo # (aktívny v nule):** kľudový stav je 1; po zapnutí drží rezistor vodič na 1, takže pamäť nič neprepíše; a viac zariadení môže signál stiahnuť k nule bez skratu.

**Počas taktu:** signály sa zmenia hneď po hrane, údaje sa šíria cez MUX a ALU a register zapíše až na **ďalšej** hrane. Takt preto musí byť dlhší než najpomalšia cesta.

**Horizontálne a vertikálne mikroprogramovanie:** RD2, RDAX a RDALU majú 8 kombinácií, dovolené sú len 4 (nikto, MBR, AX, ALU).

| | Horizontálne | Vertikálne |
|---|---|---|
| Zápis | každý signál má vlastný bit | zdroj je zakódovaný číslom, stačia 2 bity |
| Dĺžka slova | dlhšie | kratšie |
| Skrat | dá sa zapísať omylom | nedá sa ani zapísať |
| Rýchlosť | bez dekodéra | dekodér pridá oneskorenie |

<!-- drill:signaly -->

## Riadiaca časť: pevná logika a mikroprogram

**Pevná logika:** kombinačná logika a stavový register. Vstupom je OC a príznaky, stavový register drží, v ktorom takte inštrukcie sme. **Mikroprogram:** tabuľka signálov je uložená v pamäti a malý obvod ju číta riadok po riadku.

| | Pevná logika | Mikroprogram |
|---|---|---|
| Rýchlosť | vyššia, signály vzniknú priamo v hradlách | nižšia, každý takt sa číta pamäť |
| Zmena inštrukcie | nový obvod | prepísanie pamäte |
| Zložité inštrukcie | ťažko realizovateľné | prirodzené |
| Návrh | náročný | prehľadný a systematický |
| Použitie | RISC | CISC |

**Sekvencer** vyberá adresu ďalšej mikroinštrukcie. Drží ju **MPC**, polia práve vykonávanej drží **MIR**. O ďalšej adrese rozhoduje multiplexor MUX3 podľa poľa **CODE**:

| CODE | Typ | Ďalšia adresa |
|---|---|---|
| 10 | výkonná | MPC + 1 |
| 01 | skoková | MADDR |
| 00 | dekódovacia | z **mapovacej logiky** podľa OC |
| 11 | testovacia | príznak 1 → MPC + 1, príznak 0 → MADDR |

Pole **COND** vyberá testovaný príznak: 00 = N, 01 = Z, 10 = V, 11 = C.

**Podmienený skok JZ:** testovacia mikroinštrukcia pozrie na Z. Pri Z = 0 sa vráti na výber (inštrukcia trvá 5 taktov), pri Z = 1 pokračuje na IR_TO_PC (6 taktov).

**JNC** má skočiť pri C = 0, a práve vtedy testovacia mikroinštrukcia ide na MADDR. Stačí preto: riadok 13 testuje C s MADDR = 10 (existujúci riadok JMP) a riadok 14 je návrat na výber.

> **Mapovacia logika:** keď sa operačné kódy zvolia vhodne, preklad na adresu je len posun bitov a netreba tabuľku.

<!-- widget:micro -->

### Vlastná inštrukcia v RTL

Bod 6 zoznamu zručností. Postup:

1. Napíš, čo má inštrukcia urobiť, v RTL (napr. Pamäť[ADDR] ← AX + BX).
2. Rozlož na prenosy, ktoré schéma dovolí. Ktorý register má cestu ku ktorému?
3. Zlúč do jedného taktu tie, ktoré si neprekážajú.
4. Každú mikrooperáciu prelož na signály: RD vysielateľ, WR príjemca, MUX podľa zdroja.
5. Posledný riadok musí viesť späť na výber (CODE = 01, MADDR = 0).

<!-- widget:builder -->

## Cyklus zbernice

**Kanály alebo zbernica:** kanály dovolia súbežné prenosy, ale majú veľa vodičov. Zbernica je lacná a ľahko rozšíriteľná, ale naraz ide len jeden prenos.

**Tri časti zbernice:** adresová (jednosmerná, z MAR), údajová (obojsmerná, preto trojstavové hradlá) a riadiaca (MEMRD#, MEMWR#).

**Čítanie (2 takty):** adresa sa ustáli → MEMRD# = 0 → po dobe prístupu dá pamäť údaj → MBR si ho zapamätá → MEMRD# = 1.

**Zápis (2 takty):** adresa aj údaj z procesora → MEMWR# = 0 → pamäť zapíše, keď sa **MEMWR# vráti do 1**.

- **Predstih:** adresa (a pri zápise údaj) musí platiť skôr než riadiaci signál. Inak by pamäť čítala z náhodnej adresy.
- **Presah:** musí ešte chvíľu platiť aj po ňom.

**Čakacie takty:** pomalá pamäť drží **READY = 0**. Procesor sa na READY pozrie na konci T1 a potom na konci každého Tw a vkladá Tw, kým nie je READY = 1. Čítanie s tromi čakacími taktmi trvá 2 + 3 = 5 taktov.

| | Synchrónna | Asynchrónna |
|---|---|---|
| Časovanie | spoločné hodiny | žiadosť REQ# a potvrdenie ACK# |
| Pomalé zariadenie | celé čakacie takty | odpovie hneď, ako môže |
| Rozhranie | jednoduché | viac signálov a logiky |
| Rovnako rýchle zariadenia | rýchlejšia | pomalšia, každý krok čaká |

**Asynchrónny prenos má 4 kroky:** 1. procesor žiada (REQ# = 0), 2. pamäť má údaj (ACK# = 0), 3. procesor prevzal (REQ# = 1), 4. pamäť končí (ACK# = 1).

**Multiplexovaná zbernica:** adresa a údaj idú po tých istých vodičoch AD v rôznom čase. Adresu treba zachytiť do registra signálom **ALE**. Výhodou je menej vývodov, cenou dlhší cyklus (3 takty). Príklad: Intel 8086, AD0 až AD15.

<!-- widget:bus -->
<!-- drill:takty -->
