[PL 🇵🇱](https://github.com/HotFr1dge/psa-maps-activation-tool/blob/main/readme.pl-PL.md) · [EN 🇬🇧](https://github.com/HotFr1dge/psa-maps-activation-tool/blob/main/readme.md)

# psa-maps-drm-keygen

Generator kluczy aktywacyjnych do aktualizacji map w pojazdach grupy PSA (Citroën, Peugeot, DS Automobiles). Działa jako narzędzie wiersza poleceń oraz jako biblioteka TypeScript/JavaScript, w Node.js i w przeglądarce.

Obsługiwane systemy nawigacji i położenie pliku `CCT.DAT.inf` na nośniku z aktualizacją:

| System   | Plik                             |
| -------- | -------------------------------- |
| RT6      | `\CCT.DAT.inf` (katalog główny)  |
| SMEG     | `SMEG_UPG\DATA\CCT.DAT.inf`      |
| SMEG+    | `SMEG_PLUS_UPG\DATA\CCT.DAT.inf` |
| SMEG IV2 | `SMEG_IV2_UPG\DATA\CCT.DAT.inf`  |

**Demo online:** [hotfr1dge.github.io/psa-maps-activation-tool](https://hotfr1dge.github.io/psa-maps-activation-tool/) (działa w przeglądarce, nic nie jest wysyłane) · także na [hotfr1dge.pl/generator](https://hotfr1dge.pl/generator/)

## Wymagania

Node.js 22 lub nowszy.

## Wiersz poleceń

Bez instalacji:

```sh
npx psa-maps-drm-keygen --vin VF3ABCDEF12345678 --file ./CCT.DAT.inf
# DD5HTDYUL55YANH8
```

Albo instalacja globalna: `npm install -g psa-maps-drm-keygen`.

```text
Użycie: psa-maps-drm-keygen --vin <VIN> (--file <ścieżka> | --code <kod mapy>) [--json]

  -v, --vin <VIN>         numer VIN (17 znaków)
  -f, --file <ścieżka>    ścieżka do pliku CCT.DAT.inf z aktualizacji
  -c, --code <kod>        kod mapy (pierwsze 8 znaków CCT.DAT.inf), zamiast --file
      --json              wynik w formacie JSON
  -h, --help              pomoc
  -V, --version           wersja
```

Na standardowe wyjście trafia tylko klucz, więc można go łatwo przekazać dalej. Kody wyjścia: `0` sukces, `1` błędny VIN, kod mapy lub nieczytelny plik, `2` błędne argumenty.

## Biblioteka

```sh
npm install psa-maps-drm-keygen
```

### Node.js: z pliku

```ts
import { generateKeyFromFile } from 'psa-maps-drm-keygen/node';

const key = await generateKeyFromFile('SMEG_PLUS_UPG/DATA/CCT.DAT.inf', 'VF3ABCDEF12345678');
```

### Wszędzie (Node.js, przeglądarka): z zawartości pliku

```ts
import { generateKey, readMapCode } from 'psa-maps-drm-keygen';

// np. z <input type="file">: new Uint8Array(await file.arrayBuffer())
const mapCode = readMapCode(fileContents); // 'beadefe0'
const key = generateKey({ vin: 'VF3ABCDEF12345678', mapCode }); // 'DD5HTDYUL55YANH8'
```

### API

| Eksport                                       | Opis                                                                                                 |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `generateKey({ vin, mapCode }): string`       | Generuje 16-znakowy klucz aktywacyjny.                                                               |
| `readMapCode(contents): string`               | Wyciąga kod mapy z zawartości `CCT.DAT.inf` (`Uint8Array`, `ArrayBuffer` lub tekst).                 |
| `normalizeVin(vin): string`                   | Usuwa spacje i zamienia VIN na wielkie litery; rzuca błąd, jeśli VIN jest niepoprawny.               |
| `isValidVin(vin): boolean`                    | Sprawdza VIN bez rzucania błędu.                                                                     |
| `KeygenError`                                 | Błąd dla niepoprawnych danych; pole `code`: `INVALID_VIN`, `INVALID_MAP_CODE` lub `FILE_READ_ERROR`. |
| `VIN_LENGTH`, `MAP_CODE_LENGTH`, `KEY_LENGTH` | `17`, `8`, `16`.                                                                                     |

Tylko z `psa-maps-drm-keygen/node`:

| Eksport                                               | Opis                                         |
| ----------------------------------------------------- | -------------------------------------------- |
| `generateKeyFromFile(filePath, vin): Promise<string>` | Odczytuje kod mapy z pliku i generuje klucz. |
| `readMapCodeFromFile(filePath): Promise<string>`      | Odczytuje kod mapy z pliku.                  |

VIN musi mieć 17 znaków: litery `A-Z` bez `I`, `O`, `Q` oraz cyfry. Małe litery i spacje na początku i końcu są akceptowane.

Komunikaty błędów biblioteki i CLI są po angielsku.

## Jak to działa

Klucz zależy od dwóch danych: **kodu mapy**, czyli pierwszych 8 bajtów pliku `CCT.DAT.inf` (np. `beadefe0`), oraz **ostatnich 9 znaków numeru VIN**. Są one łączone w 32-bajtową wiadomość, kompresowaną szyfrem Twofish (dwie rundy Daviesa–Meyera od stałej wartości początkowej). Otrzymane 16 bajtów jest mapowane na 32-znakowy alfabet.

To przeniesienie do TypeScriptu oryginalnego generatora kluczy napisanego w Javie.

## Rozwój

```sh
npm install
npm test           # testy (node:test)
npm run check      # typy, lint, formatowanie i testy
npm run build      # kompilacja do dist/
npm start -- --vin VF3ABCDEF12345678 --file examples/CCT.DAT.inf
npm run build:demo # buduje demo (demo/) do katalogu site/
```

Testy uruchamiają bezpośrednio źródła TypeScript, co wymaga Node.js 22.18 lub nowszego. Przykładowy plik `CCT.DAT.inf` jest w [`examples/`](examples/).

## Zastrzeżenie

**To oprogramowanie jest dostarczane „takie, jakie jest”, a jego autor nie ponosi odpowiedzialności za nielegalne korzystanie z niego. Użytkownik odpowiada za używanie oprogramowania zgodnie z prawem obowiązującym w jego jurysdykcji i ponosi wyłączną odpowiedzialność za wszelkie konsekwencje jego użycia. Korzystając z tego oprogramowania, użytkownik akceptuje te warunki.**

## Licencja

[MIT](LICENSE)
