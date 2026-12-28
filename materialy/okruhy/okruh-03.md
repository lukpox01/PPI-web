# Okruh 3: Skupinová minimalizácia, konečné automaty a preklápacie obvody

Zdroj: prednáška P4 (skupinová minimalizácia aj P3).

## Skupinová minimalizácia

Keď obvod realizuje viac funkcií naraz, neoplatí sa minimalizovať každú zvlášť. **Súčin použitý vo viacerých funkciách stačí postaviť raz.**

**Kritérium** je počet logických členov celého obvodu, nie počet písmen jednej funkcie.

**Postup:**

1. Nakresli mapy všetkých funkcií vedľa seba.
2. Hľadaj konfigurácie, ktoré sa dajú použiť **vo viacerých mapách naraz**, aj keď v jednej z nich nie sú najväčšie možné.
3. Pokry nimi všetky jednotky, zvyšok doplň vlastnými členmi.
4. Spočítaj rôzne súčiny a výstupné súčty.

**Príklad P3 s. 35–38:**

| | Jednotlivo | Skupinovo (MsDNF) |
|---|---|---|
| $f_1$ | $bc + \bar{b}\bar{c}d + a\bar{b}d$ | $bc + \bar{b}\bar{c}d + acd$ |
| $f_2$ | $b + ac\bar{d}$ | $bc + b\bar{c} + ac\bar{d}$ |
| $f_3$ | $\bar{c}d + ac + b\bar{c}$ | $b\bar{c} + \bar{b}\bar{c}d + ac\bar{d} + acd$ |
| Súčiny + súčty | 7 + 3 = **10 členov** | 5 + 3 = **8 členov** |

Minimálna skupina KNF vyjde pre tieto funkcie na 6 súčtov + 3 súčiny = 9 členov, teda horšie ako DNF.

> **Prečo je $f_3$ dlhšia, a predsa výhodná:** má viac písmen, ale všetky jej súčiny sú už postavené pre $f_1$ alebo $f_2$, prípadne sa využijú viackrát.

Algoritmické metódy (Quine-McCluskey, Patrick) sú na slajdoch len spomenuté.

<!-- widget:groupmin -->

## Sekvenčný obvod a konečný automat

**Sekvenčný obvod** má výstup závislý od vstupu aj od **stavu**, teda od histórie. Preto musí mať pamäť.

**Konečný automat** je šestica $A = (X, S, Y, p, v, S_0)$: vstupy, stavy, výstupy, prechodová funkcia $p: S × X → S$, výstupná funkcia $v$ a začiatočný stav.

| | Mealy | Moore |
|---|---|---|
| Výstupná funkcia | $v: S × X → Y$ | $v: S → Y$ |
| Výstup závisí od | stavu **aj vstupu** | len od **stavu** |
| V grafe | výstup je pri **hrane** (vstup/výstup) | výstup je v **uzle** (stav/výstup) |
| V tabuľke | výstup má stĺpec pre každý vstup | výstup má jeden stĺpec |
| Časovanie | reaguje hneď v tom istom takte | **oneskoruje výstup o jeden takt** |

**Čítanie tabuľky:** riadok je stav v čase $t$, stĺpec je vstup, v poli je stav v čase $t+1$. **Graf:** stavy sú uzly, prechody orientované hrany.

**Reakcia na slovo 010101** z P4 s. 18, začiatok v stave 1: oba automaty prejdú stavmi 1, 1, 2, 3, 4, 1, 2. Mealy dá výstup 011001. Moore dá 0 011001, teda to isté slovo posunuté o takt.

<!-- widget:fsm -->
<!-- drill:automat -->

## Preklápacie obvody a inverzná prechodová funkcia

**Preklápací obvod** má dva stabilné stavy ($Q = 0$ a $Q = 1$) a dva výstupy $Q$ a $\bar{Q}$. Pamätá si jeden bit. Synchrónny PO sa mení len na aktívnu zmenu hodinového signálu $h$.

| PO | Správanie | Poznámka |
|---|---|---|
| **D** | $Q(t+1) = D(t)$ | oneskorenie o takt |
| **JK** | 00 pamätá, 10 nastaví 1, 01 nastaví 0, 11 preklopí | univerzálny, má všetky typy správania |
| **T** | 0 pamätá, 1 preklopí | vhodný na počítadlá |
| **SR** | 00 pamätá, 10 nastaví, 01 nuluje, **11 zakázané** | musí platiť $S·R = 0$ |
| $\bar{S}\bar{R}$ | 11 pamätá, 01 nastaví, 10 nuluje, **00 zakázané** | z členov NAND, musí platiť $\bar{S} + \bar{R} = 1$ |

**Realizácia:** základom je asynchrónny SR z dvoch krížom zapojených NOR. Synchrónny D vznikne pridaním dvoch AND, ktoré $D$ a $\bar{D}$ prepustia na S a R len pri $h = 1$. Kým je $h = 1$, tento jednoduchý PO-D kopíruje zmeny vstupu, preto sa vtedy D nesmie meniť. V praxi sa používa **dvojčinný (master-slave)** PO: na jednu hranu vstupy odoberie, na druhú nastaví výstup.

<!-- widget:ff -->

**Inverzná prechodová funkcia $p^{-1}$** odpovedá na opačnú otázku: *aké vstupy potrebujem, aby nastal prechod z $r$ do $u$?* Bez nej sa nedá navrhnúť obvod s JK, T alebo SR.

| $r → u$ | D | J K | T | S R |
|---|---|---|---|---|
| 0 → 0 | 0 | 0 x | 0 | 0 x |
| 0 → 1 | 1 | 1 x | 1 | 1 0 |
| 1 → 0 | 0 | x 1 | 1 | 0 1 |
| 1 → 1 | 1 | x 0 | 0 | x 0 |

> **Ako si ju odvodiť:** prechod 0 → 1 v JK dosiahneš nastavením (10) alebo preklopením (11). J je v oboch 1, K môže byť čokoľvek, teda $1x$. Čím viac x, tým jednoduchšie budiace funkcie.

<!-- drill:inverz -->
