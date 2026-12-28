# Okruh 1: Základná koncepcia počítačových systémov

Zdroj: prednáška P1.

## Von Neumannova a harvardská architektúra

**Von Neumannova (princetonská) architektúra**, John von Neumann, 1946: počítač riadený postupnosťou inštrukcií. Päť blokov:

- **pamäť** uchováva inštrukcie aj údaje,
- **riadiaca jednotka** vyberá inštrukcie z pamäte,
- **aritmetická jednotka** vykonáva operácie nad údajmi,
- **vstupná jednotka** privádza údaje,
- **výstupná jednotka** údaje odovzdáva.

Aritmetická a riadiaca jednotka spolu tvoria **procesor (CPU)**.

**Význačné črty:** program aj údaje sú v tej istej pamäti; spracovanie určuje postupnosť inštrukcií; prístup k pamäti je rovnaký pre inštrukcie aj údaje; používajú sa tie isté adresové, údajové a riadiace signály; používa sa dvojková sústava.

**Harvardská architektúra**, Howard Aiken, počítač MARK 1, 1944: má **oddelený adresový priestor** pre program a pre údaje, teda dve pamäte a dve samostatné cesty.

<!-- widget:arch -->

| | Von Neumann | Harvard |
|---|---|---|
| Pamäť | jedna, spoločná | pamäť programu a pamäť údajov |
| Adresový priestor | spoločný | oddelený |
| Inštrukcia a údaj naraz | nie, delia sa o jednu cestu | áno, každý má vlastnú cestu |
| Cena a zapojenie | jednoduchšie, menej vodičov | zložitejšie, viac vodičov |
| Využitie pamäte | pružné, hranicu určí program | pevné, voľné miesto v jednej pamäti druhá nevyužije |
| Program ako údaj | dá sa čítať aj prepísať | bežne nie |

> **Prepojenie s okruhom 9:** linka číta inštrukciu (IF) aj údaj (MEM) v tom istom takte. S jednou pamäťou vznikne štruktúrny hazard. Riešením je oddelená pamäť, teda harvardský princíp vnútri procesora.

> **Na skúške:** nakresli blokovú schému oboch a pri každej šípke povedz, čo ňou tečie: dátový tok, riadiace signály radiča, stavové hlásenia pre radič.

<!-- widget:archbuild -->

## Súčasný počítačový systém

Počítačový systém = počítač + doplnkový hardvér + softvér. Tri časti:

1. **Procesor**
2. **Pamäť**: hlavná (rýchla, po vypnutí sa stratí) a sekundárna (disk, trvalá)
3. **Vstupno-výstupný podsystém**
   - vstupné zariadenia: klávesnica, myš, dotyková obrazovka, tablet,
   - výstupné zariadenia: tlačiareň, terminál, zvukový výstup, obrazovka,
   - komunikačné zariadenia: sieťové zariadenia, Wi-Fi, IR, NFC, modem. Tie sú vstupom aj výstupom.

**Program** je postupnosť inštrukcií a údajov.

<!-- widget:sort-io -->

## Klasifikácia počítačov a Flynnova klasifikácia

Počítače sa dajú triediť podľa aplikačných a technických parametrov, používateľského prístupu, spracúvaných informácií, architektúry a spôsobu pamätania údajov, spôsobu riadenia či kapacity pamäte.

- **Podľa určenia:** univerzálne, problémovo orientované, špecializované.
- **Podľa pamätania údajov:** princetonská a harvardská architektúra.
- **Podľa spôsobu riadenia:** tokom inštrukcií (control flow, von Neumannov typ), tokom údajov (data flow), tokom požiadaviek (demand flow).

**Flynn (1966)** triedi podľa počtu súčasne spracúvaných **tokov inštrukcií** a **tokov údajov**:

| Trieda | Inštrukcie | Údaje | Predstaviteľ |
|---|---|---|---|
| SISD | 1 | 1 | sériový jednoprocesorový počítač, klasické PC, mainframe |
| SIMD | 1 | N | maticový počítač, výpočty na grafických kartách |
| MISD | N | 1 | rovnaké údaje cez viac jednotiek: vysoká spoľahlivosť, vesmírne technológie |
| MIMD | N | N | viacprocesorový paralelný a distribuovaný počítač |

> **Ako si zapamätať:** prvé dve písmená hovoria o inštrukciách, druhé dve o údajoch. S = single, M = multiple.

> **Prečo MISD vo vesmíre:** viac jednotiek počíta to isté nad rovnakými údajmi a výsledky sa musia zhodovať. Keď jedna zlyhá, je to vidieť.

<!-- widget:flynn -->

## CISC, RISC a NISC

Skratky podľa typu inštrukčného súboru: **C**omplex, **R**educed a **N**o **I**nstruction **S**et **C**omputer. Podrobné porovnanie CISC a RISC je na slajdoch P8:

| | CISC | RISC |
|---|---|---|
| Riadiaca časť | mikroprogram | pevná logika |
| Inštrukčný súbor | veľký, zložité operácie | malý, jednoduché operácie |
| Dĺžka inštrukcie | premenlivá | pevná |
| Spôsoby adresovania | veľa | jeden alebo dva |
| Taktov na inštrukciu | viac | menej |
| Inštrukcií na program | menej | viac |

> **Prečo to spolu súvisí:** keď je riadenie mikroprogram, zložitá inštrukcia stojí len pár riadkov pamäte mikroprogramov, preto sa oplatí ich pridávať. Pri pevnej logike znamená každá nová inštrukcia nový obvod, preto sa oplatí mať ich málo a jednoduchých.

> **Nad rámec slajdov, NISC:** slajdy uvádzajú len názov. Procesor NISC nemá pevný inštrukčný súbor. Prekladač nevytvára inštrukcie, ale priamo riadiace signály pre dátovú cestu. Odpadá dekódovanie, ale program je viazaný na jeden konkrétny hardvér.

<!-- widget:sort-isa -->

## Tranzistor ako spínač

Akúkoľvek logickú funkciu vyjadríme pomocou troch základných: logický súčet (OR), logický súčin (AND) a negácia (NOT). Každá sa dá postaviť zo spínačov a žiarovky.

- **OR**: dva spínače **paralelne**. Žiarovka svieti, ak je zopnutý aspoň jeden.
- **AND**: dva spínače **v sérii**. Svieti, len ak sú zopnuté oba.
- **NOT**: spínač **paralelne k žiarovke** za rezistorom. Zopnutý spínač žiarovku skratuje a zhasne.

<!-- widget:switches -->

Elektronický spínač je **tranzistor** (vynájdený 1947, Nobelova cena 1956: Bardeen, Brattain, Shockley). Tranzistor na slajde má substrát typu P a dve elektródy typu N, **S** a **D**. Medzi nimi je P, takže normálne nevedie. Nad substrátom je elektróda **G** (hradlo), oddelená **izolačnou vrstvou**.

1. Na G privedieme kladné napätie.
2. To pritiahne elektróny k povrchu substrátu.
3. Medzi S a D vznikne vodivý kanál typu N, „most“.
4. Tranzistor je otvorený a prúd tečie.

> **Prečo je izolačná vrstva dôležitá:** hradlo riadi kanál len elektrickým poľom. Bez izolácie by prúd tiekol cez G do substrátu a tranzistor by nefungoval ako spínač riadený napätím.

<!-- widget:nmos -->

**Od piesku k čipu:** kremičitý piesok → čistenie → monokryštál (ingot) → rezanie na plátky (wafer), brúsenie, leštenie → vrstvy pomocou masiek, oxidácie, implantácie a difúzie → test → rozlámanie na čipy, vyradenie chybných → vývody a puzdro.

**Kladná a záporná logika** (P2 s. 3): úrovne H a L sú napätia. V kladnej logike 0 = L a 1 = H, v zápornej naopak. Ten istý obvod môže podľa zvolenej logiky realizovať inú funkciu.
