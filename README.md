# PPI na skúšku

Interaktívna príprava na skúšku z predmetu Princípy počítačového inžinierstva (FIIT STU, 2026). Desať okruhov, ku každému vysvetlenie, interaktívne prvky, generované úlohy a otázky.

## Spustenie

```sh
npm install
npm run dev            # vývoj
npm run build          # web do dist/
npm run build:single   # jeden samostatný súbor dist-single/index.html
```

Web je čisto statický, stačí ho nahrať na ľubovoľný hosting. Súbor z `build:single` sa dá otvoriť aj bez internetu dvojklikom.

## Čo je kde

| Cesta | Obsah |
|---|---|
| `materialy/` | slajdy a okruhy v Markdowne, texty webu |
| `src/engine/` | výpočty bez rozhrania: Boolova algebra a minimalizácia, automaty a syntéza, ALU, 4-bitový procesor, mikroprogramový procesor, linka MIPS, adresovanie |
| `src/widgets/` | interaktívne prvky nad týmito výpočtami |
| `src/data/` | generované úlohy, otázky, teoretické otázky so vzorom |
| `src/pages/` | domov, okruh, zručnosti, laboratórium, skúška nanečisto |

Postup sa ukladá len v prehliadači. Nič nie je zamknuté za body.

## Testy

```sh
npm test                                  # výpočty, úlohy, otázky, texty
npm run build:single && npm run e2e       # prehliadač: vyrieši každý druh úlohy, náhodne kliká na každý prvok
node e2e/scan.mjs                         # 30 stránok v 5 šírkach: pretečenie, čitateľnosť, chyby
```

`e2e` potrebuje globálne dostupný Playwright s Chromiom.

Písmo Barlow je pod licenciou SIL OFL (`src/fonts/OFL-Barlow.txt`).
