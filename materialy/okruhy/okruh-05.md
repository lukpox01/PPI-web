# Okruh 5: Asynchrónne obvody, hazardy a bloky vyššej funkčnosti

Zdroj: prednáška P6.

## Fundamentálny automat a stabilné stavy

Asynchrónny obvod nemá hodiny. Na zmenu vstupu reaguje hneď a stav sa môže meniť viackrát za sebou, kým sa ustáli.

- **Stabilný stav:** pri nemennom vstupe v ňom obvod zotrvá ľubovoľne dlho. Stav $s$ je pri vstupe $σ$ stabilný, ak $p(s, σ) = s$. V tabuľke sa krúžkuje, v grafe má slučku.
- **Fundamentálny automat:** každý prechod **sa začína aj končí v stabilnom stave**.
- **Fundamentálny režim:** vstup sa smie zmeniť, len keď je automat v stabilnom stave, a mení sa naraz len **jedna** vstupná premenná.

**Priamy prechod** vedie rovno do stabilného stavu. **Nepriamy** ide cez nestabilné stavy.

**Rád automatu:** $r = k_{max} + 1$, kde $k_{max}$ je najdlhší reťazec nestabilných stavov. Pri priamych prechodoch je $r = 1$.

**Kedy automat nie je fundamentálny** (P6 s. 15 a 16):

- niektorý stav nie je stabilný pri žiadnom vstupe, takže prechod by sa z neho začínal v nestabilnom stave,
- pri niektorom vstupe vznikne **cyklus**, napr. 1 → 2 → 3 → 1, a obvod sa nikdy neustáli.

<!-- widget:fund -->

**Model asynchrónneho obvodu** je rovnaký ako pri synchrónnom, ale pamäťovú časť tvoria asynchrónne PO-SR alebo PO-$\bar{S}\bar{R}$ bez hodinového vstupu.

## Súbehy a kódovanie stavov

Keď sa pri prechode majú zmeniť **dve stavové premenné naraz**, v skutočnosti sa jedna zmení skôr. Obvod na chvíľu prejde medzistavom. To je **súbeh**.

- **Bezsúbehový prechod:** mení sa jediná premenná.
- **Nekritický súbeh:** nech sa zmení ktorákoľvek premenná prvá, obvod skončí v správnom stave.
- **Kritický súbeh:** pri niektorom poradí obvod uviazne v inom stabilnom stave. Treba ho odstrániť.

**Príklad P6 s. 19:** kód 1 = 00, 2 = 01, 3 = 11, 4 = 10. Prechod 2 → 4 pri vstupe 01 znamená 01 → 10. Ak sa skôr zmení $z_2$, obvod prejde kódom 00, čo je stav 1. Ten je pri vstupe 01 stabilný, takže tam ostane. Súbeh je **kritický**.

<!-- widget:race -->

**Ako sa súbehov zbaviť:**

| | Nepriamy kód | Priamy kód (STT) |
|---|---|---|
| Myšlienka | súbehový prechod nahradí reťazcom bezsúbehových cez **pomocné stavy** | každému prechodu patrí **prechodová konfigurácia**, z ktorej všetky medzistavy vedú do cieľa |
| Príklad | 2 → 1 sa zmení na 2 → A → 1 | medzistavy a, d patria prechodu 1 → 4 |
| Rád automatu | zvýši sa, z $r = 1$ na $r = 2$ | nezmení sa, $r = 1$ |
| Rýchlosť | pomalší, viac krokov | rýchly |
| Súbehy | žiadne | ostanú, ale nekritické |

V oboch prípadoch stúpne počet stavových premenných, v príklade z $k = 2$ na $k = 3$.

> **Kedy smieme použiť postupy zo synchrónnych obvodov:** keď je automat fundamentálny, naraz sa mení len jedna premenná a kód nemá kritické súbehy. Kódovanie je preto **najdôležitejšia časť** návrhu asynchrónneho obvodu.

<!-- drill:stabil -->

## Hazardy a bezhazardná normálna forma

Logicky platí $y = x + \bar{x} = 1$. V reálnom obvode však $\bar{x}$ prejde invertorom a oneskorí sa. Pri zmene $x$ z 1 na 0 sú na chvíľu oba vstupy OR nulové a výstup krátko klesne na 0.

- **Statický hazard:** výstup mal ostať rovnaký, ale vplyvom rôznych oneskorení sa na chvíľu zmenil.
- **Podstatný hazard** (v asynchrónnych obvodoch, dynamický): zmena stavu sa cez spätnú väzbu dostane k členu **skôr** než zmena vstupu, ktorá ju vyvolala. Stretne sa nový stav so starým vstupom a obvod zlyhá.

**Kde statický hazard hľadať:** v mape sú to dve **susedné jednotky, ktoré nepokrýva spoločná konfigurácia**. Pri prechode medzi nimi sa jeden člen vypína a druhý zapína.

**Riešenie, bezhazardná DNF (BDNF):** pokry spoločnou konfiguráciou **všetky** dvojice susedných jednotiek. Pri KNF všetky susedné nuly.

$f = x_1x_2 + \bar{x_1}x_3$ má hazard pri $x_2 = x_3 = 1$. Doplníme konsenzus: $f = x_1x_2 + \bar{x_1}x_3 + x_2x_3$. Člen $x_2x_3$ drží výstup na 1 počas celej zmeny $x_1$.

> **Kompromis:** BDNF má viac členov ako MDNF. Platíme hardvérom za správne správanie v čase.

<!-- widget:hazard -->
<!-- drill:hazard -->

## Multiplexor, demultiplexor, dekodér, komparátor

| Blok | Funkcia | Vstupy a výstupy |
|---|---|---|
| **Multiplexor** (MX) | elektronický prepínač **vstupov** | $n$ údajových vstupov D, $m$ adresových A, 1 výstup, $2^m = n$ |
| **Demultiplexor** (DMX) | elektronický prepínač **výstupov** | 1 vstup D, $m$ adresových, $n$ výstupov, $2^m = n$ |
| **Dekodér** (DC) | aktivuje práve jeden výstup, kód „1 z n“ | $m$ vstupov, $n$ výstupov, binárny $2^m = n$, alebo 7-segmentový |
| **Komparátor** (A:B) | porovná dve $n$-bitové čísla | výstupy A < B, A = B, A > B |

**Multiplexor 2 → 1:** $Y = I_0\bar{S} + I_1S$. Dve AND ako brány, jedno OR ich zlúči, jeden invertor. AND pustí údaj, len keď je jeho druhý vstup 1.

**Kde ich stretneš v procesore:** multiplexor vyberá operáciu v ALU, čítaný register a zdroj na vstupe registra. Demultiplexor (dekodér) vyberá, do ktorého registra sa zapíše, a povoľuje trojstavové hradlá na zbernici.

**Funkcia pomocou multiplexora:** premenné priveď na adresové vstupy a na údajové vstupy daj priamo stĺpec pravdivostnej tabuľky. MX 8 → 1 tak realizuje ľubovoľnú funkciu troch premenných. S menším multiplexorom: jedna premenná ide na údajové vstupy, kde potom stojí 0, 1, $x$ alebo $\bar{x}$.

<!-- widget:blocks -->
<!-- drill:mux -->
