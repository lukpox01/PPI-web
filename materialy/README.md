# Materiály k skúške z PPI 2026

Slajdy prepísané do Markdownu, aby sa nemuselo znovu listovať v PDF.

- `okruhy/`: študijné texty podľa okruhov na skúšku. **Číta ich priamo web**, takže úprava textu tu zmení aj stránku.
- `prednasky/`: prepis jednotlivých prednášok po snímkach. Ručne písané príklady a schémy sú prepísané na začiatku súboru.

## Ktorá prednáška patrí ku ktorému okruhu

| Okruh | Téma | Prednášky |
|---|---|---|
| [0](okruhy/okruh-00.md) | Základy: číselné sústavy, doplnkový kód, príznaky | zoznam zručností, P7 |
| [1](okruhy/okruh-01.md) | Základná koncepcia počítačových systémov | [P1](prednasky/p01.md) |
| [2](okruhy/okruh-02.md) | Kombinačné logické obvody | [P2](prednasky/p02.md), [P3](prednasky/p03.md) |
| [3](okruhy/okruh-03.md) | Skupinová minimalizácia, automaty, preklápacie obvody | [P4](prednasky/p04.md), časť [P3](prednasky/p03.md) |
| [4](okruhy/okruh-04.md) | Syntéza synchrónnych sekvenčných obvodov | [P5](prednasky/p05.md) |
| [5](okruhy/okruh-05.md) | Asynchrónne obvody, hazardy, bloky vyššej funkčnosti | [P6](prednasky/p06.md) |
| [6](okruhy/okruh-06.md) | Od sčítačky k procesoru | [P7](prednasky/p07.md) |
| [7](okruhy/okruh-07.md) | Mikrooperácie, riadiaca časť, signály, zbernica | [P8](prednasky/p08.md), [P9](prednasky/p09.md) |
| [8](okruhy/okruh-08.md) | Adresovanie, zásobník, V/V, arbitráž | [P10 chýba](prednasky/p10.md) |
| [9](okruhy/okruh-09.md) | Prúdové spracovanie inštrukcií | [P11](prednasky/p11.md) |
| [10](okruhy/okruh-10.md) | Moderné architektúry | [P12](prednasky/p12.md) |

## Čo v podkladoch chýba

- **P10:** `PPI_10.pdf` je kópia `PPI_9.pdf`. Okruh 8 je preto zo všeobecne platných poznatkov a je tak aj označený.
- **P12:** päť ukážkových úloh ohlásených na snímke 38 v PDF nie je.

Čo ide nad rámec slajdov, je v textoch okruhov označené.

## Značky v textoch okruhov

- `$...$` je matematický zápis v jednoduchom LaTeX-u (`\bar{x}`, `x_1`, `2^n`).
- `<!-- widget:meno -->` vloží interaktívny prvok, `<!-- drill:meno -->` generovanú úlohu.
- Každý nadpis `##` je jedna časť okruhu. Poradie nadpisov nemeň bez úpravy `src/data/quiz.ts`, otázky sa viažu na poradové číslo časti.
