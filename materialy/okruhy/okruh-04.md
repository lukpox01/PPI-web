# Okruh 4: Syntéza synchrónnych sekvenčných obvodov

Zdroj: prednášky P5 a P6 (s. 1–11).

## Abstraktná syntéza

**Úloha:** zo slovného zadania vytvoriť automat. Vstupy a výstupy sú spravidla dané, treba navrhnúť **stavy**, **prechodovú funkciu** a **výstupnú funkciu**. Je to tvorivá časť.

**Postup:**

1. Urči vstupy a výstupy a vypíš si, čo znamenajú ich hodnoty.
2. Pýtaj sa: *čo si musí obvod pamätať?* Každá odpoveď je stav.
3. Kresli graf od začiatočného stavu. Z každého stavu musí viesť hrana pre **každý** vstup.
4. Graf prepíš do tabuľky a over ho na vzorovom slove.

**Príklad 1, kontrolór kódu (P5 s. 13).** Trojbitové slovo prichádza sériovo od najvyššej váhy. $y = 1$, ak slovo nie je číslica 0 až 5, teda pri 110 a 111. O chybe rozhodnú už prvé dva bity 11. Stavy: 1 = začiatok trojice, 2 = prvý bit bol 0, 3 = prvý bit bol 1, 4 = čaká sa na tretí bit. Mealy dá $y = 1$ na hrane zo stavu 3 pri $x = 1$.

**Príklad 2, predajný automat (P5 s. 15).** Mince 1 € (J) a 2 € (D), tovar za 3 €. Stav je **vhodená suma**: 0, 1, 2, 3, 4 €. Moore: v stave 3 € predaj (P = 1), v stave 4 € predaj a výdaj (P = 1, V = 1). Obe mince naraz sa vhodiť nedajú, preto je vstup 11 nedefinovaný (x) a pri syntéze pomôže.

<!-- widget:vending -->

**Príklad 3, detektor 101 (P6 s. 8).** $y = 1$, keď vstup obsahuje trojicu 101. Stavy: 1 = nič, 2 = mám „1“, 3 = mám „10“, 4 = mám „101“.

- **Bez prekrývania** (riešenie z prednášky): zo stavu 4 sa pri 0 vraciam na začiatok.
- **S prekrývaním:** posledná 1 môže byť začiatkom ďalšej trojice, preto zo stavu 4 pri 0 idem do stavu 3.

> **Na skúške:** ak zadanie nehovorí o prekrývaní, napíš, ktorú možnosť si zvolil, a prečo.

<!-- drill:detektor -->

## Štruktúrna syntéza

**Úloha:** z automatu navrhnúť obvod s danými preklápacími obvodmi a danými typmi členov.

1. **Kódovanie stavov.** Počet stavových premenných $k$: $2^k ≥ |S|$, teda $k ≥ ⌈\log_2|S|⌉$.
2. **Dvojkový ekvivalent automatu.** Stavy nahraď kódmi.
3. **Budiace funkcie** $Z_i$: hodnota, ktorú má mať $z_i$ v ďalšom takte.
4. **Budiace funkcie daného PO** cez inverznú prechodovú funkciu.
5. **Výstupné funkcie.**
6. **Minimálne výrazy** z máp (skupina DNF alebo KNF) a prevod na zadané členy.

**Zásady kódovania.** Nedodržanie nie je chyba, obvod bude len zložitejší.

- **Pravidlo 1:** ak dva stavy vedú pri tom istom vstupe do **rovnakého** stavu, majú mať susedné kódy.
- **Pravidlo 2:** ak sú dva stavy nasledovníkmi **toho istého** stavu pri susedných vstupoch, majú mať susedné kódy.

*Susedné* znamená, že sa líšia v jednej premennej.

**Príklad P5 s. 24:** požiadavky sú (1,2), (1,4), (2,4), (1,3), (2,3). Kód 1 = 00, 2 = 11, 3 = 01, 4 = 10 splní štyri z piatich.

<!-- widget:synth -->
<!-- drill:kodovanie -->

## Realizácia s PO-D a PO-JK

**S PO-D:** $D_i = Z_i$, budiace funkcie sa použijú priamo.

$Z_1 = \bar{x}$, $Z_2 = z_1 + \bar{z_2}\bar{x} = \bar{z_1} \uparrow (\bar{z_2} \uparrow \bar{x})$, $y = z_1\bar{z_2}x$. Spolu 2 × PO-D a 4 × NAND.

**S PO-JK:** každú mapu $Z_i$ treba prepísať na mapy $J_i$ a $K_i$.

1. Zoberieme políčko mapy. Z riadku prečítame starú hodnotu $z_i$, z políčka novú hodnotu $Z_i$.
2. Prechod $z_i → Z_i$ nájdeme v inverznej funkcii PO-JK.
3. Do mapy $J_i$ a $K_i$ zapíšeme zodpovedajúce hodnoty.

V riadkoch, kde $z_i = 0$, je celá mapa $K_i$ samé x. V riadkoch, kde $z_i = 1$, je samé x mapa $J_i$. Polovica každej mapy je teda voľná a výrazy vyjdú kratšie.

$J_1 = \bar{x}$, $K_1 = x$, $J_2 = z_1 + \bar{x}$, $K_2 = \bar{z_1}$. Spolu 2 × PO-JK a 3 × NAND.

> **Častá chyba:** riadky mapy sú v poradí 00, 01, 11, 10, nie v poradí stavov 1, 2, 3, 4. Slajd P5 s. 27 to zdôrazňuje výkričníkmi.

> **Samostatný súčin v NAND:** $y = z_1\bar{z_2}x$ potrebuje dva členy, NAND a za ním NAND ako invertor.

<!-- drill:budiace -->

## Podmienky správnej synchronizácie

Obvod má kombinačnú časť **K** s oneskorením $K_{min}$ až $K_{max}$ a pamäťovú časť **P** s oneskorením $P_{min}$ až $P_{max}$. Hodinový signál $h$ má periódu $E$ a šírku impulzu $Š$. Frekvencia je $f = 1/E$.

**1. Perióda musí byť dosť dlhá:** $E ≥ P_{max} + K_{max}$

Zmena sa musí stihnúť prejsť pamäťou aj najpomalšou cestou kombinačnej časti skôr, než príde ďalší impulz. Inak sa zapíše neustálená hodnota.

**2. Impulz musí mať správnu šírku:** $Š_{min} ≤ Š ≤ P_{min} + K_{min}$

Dolná hranica je katalógová hodnota, pod ktorou PO impulz nezaregistruje. Horná hranica: keby bol impulz dlhší, nový stav by sa cez K vrátil na vstup ešte počas toho istého impulzu a obvod by sa preklopil druhýkrát.

> **Ako sa zbaviť druhej podmienky:** použiť dvojčinné PO alebo PO s krátkym vzorkovaním. Vstup odoberú len v okamihu hrany.

> **Čo by sa stalo, keby:** zvýšiš frekvenciu nad $1/(P_{max} + K_{max})$? Obvod začne chybovať na najpomalšej ceste. To je dôvod, prečo má procesor maximálny takt a prečo ho určuje **kritická cesta**.

<!-- widget:timing -->
<!-- drill:synchronizacia -->
