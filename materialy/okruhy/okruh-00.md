# Základy: číselné sústavy a doplnkový kód

Prvé dva body zoznamu „čo treba vedieť urobiť“. Slajdy ich predpokladajú, preto je táto kapitola krátke opakovanie, bez ktorého sa nedá počítať s príznakmi ani čítať pamäť v hexadecimálnom zápise.

## Prevody bin, dec, hex

Každá pozícia čísla má váhu, ktorá je mocninou základu. Rovnaký princíp používa desiatkový ekvivalent (DE) pri zápise boolovských funkcií.

| Prevod | Postup | Príklad |
|---|---|---|
| bin → dec | sčítaj váhy pozícií, na ktorých je 1 | $1011_2 = 8 + 2 + 1 = 11$ |
| dec → bin | deľ dvomi, zvyšky čítaj odspodu | $13 → 1101_2$ |
| bin → hex | rozdeľ na štvorice sprava, každá štvorica je jedna číslica | $1010\ 1111_2 = AF_{16}$ |
| hex → bin | každú číslicu rozpíš na 4 bity | $3C_{16} = 0011\ 1100_2$ |
| hex → dec | sčítaj číslica krát mocnina 16 | $2F_{16} = 2·16 + 15 = 47$ |
| dec → hex | deľ šestnástimi, zvyšky čítaj odspodu | $47 = 2·16 + 15 → 2F_{16}$ |

> **Skratka:** dec → hex sa dá aj cez bin. Hex je len kratší zápis binárneho čísla, preto sa v ňom píšu adresy a obsah pamäte.

<!-- widget:convert -->
<!-- drill:prevody -->

## Doplnkový kód

V $n$ bitoch doplnkového kódu má najvyšší bit zápornú váhu $-2^{n-1}$. Rozsah je od $-2^{n-1}$ po $2^{n-1} - 1$, pre 4 bity od −8 po 7.

**Ako zapísať záporné číslo:** zapíš kladnú hodnotu, invertuj všetky bity a pripočítaj 1.

$5 = 0101 → 1010 → 1010 + 1 = 1011 = -5$

**Ako čítať:** ak je najvyšší bit 1, číslo je záporné. Buď použi zápornú váhu ($1011 = -8 + 2 + 1 = -5$), alebo urob ten istý postup spätne.

> **Prečo práve doplnkový kód:** odčítanie sa zmení na sčítanie, $A - B = A + \bar{B} + 1$. Na sčítanie aj odčítanie tak stačí jedna sčítačka (okruh 6).

<!-- widget:twos -->
<!-- drill:doplnok -->

## Príznaky Z, N, C, V

| Príznak | Nastaví sa na 1, keď | Čo hovorí |
|---|---|---|
| Z (zero) | všetky bity výsledku sú 0 | výsledok je nula |
| N (negative) | najvyšší bit výsledku je 1 | výsledok je záporný (v doplnkovom kóde) |
| C (carry) | vznikol prenos z najvyššieho bitu | výsledok sa nezmestil ako číslo **bez** znamienka |
| V (overflow) | znamienko výsledku vyšlo nesprávne | výsledok sa nezmestil ako číslo **so** znamienkom |

**Kontrola V bez počítania prenosov:** pri sčítaní dvoch čísel s rovnakým znamienkom musí mať výsledok to isté znamienko. Ak ho nemá, V = 1. Pri rôznych znamienkach pretečenie nastať nemôže.

$0111 + 0001 = 1000$: 7 + 1 vyšlo ako −8, teda V = 1 a N = 1, ale C = 0.

$1111 + 0001 = 0000$: −1 + 1 = 0 je správne, teda V = 0 a Z = 1, ale C = 1.

> **Pozor na C pri odčítaní:** v našom obvode je C priamo prenos z najvyššej sčítačky. Pri $A - B$ preto C = 1 znamená, že výpožička **nenastala**, čiže $A ≥ B$ bez znamienka. Na tom stojí porovnanie so skokom JNC v okruhu 7. Niektoré procesory (napr. x86) príznak pri odčítaní obracajú.

<!-- drill:priznaky -->
