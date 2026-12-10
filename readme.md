[PL 🇵🇱](https://github.com/HotFr1dge/psa-maps-activation-tool/blob/main/readme.pl-PL.md) · [EN 🇬🇧](https://github.com/HotFr1dge/psa-maps-activation-tool/blob/main/readme.md)

# psa-maps-drm-keygen

Activation key generator for map updates in PSA Group vehicles (Citroën, Peugeot, DS Automobiles). Works as a command-line tool and as a TypeScript/JavaScript library, in Node.js and in browsers.

Supported navigation systems, and where to find the `CCT.DAT.inf` file on the update medium:

| System   | File                             |
| -------- | -------------------------------- |
| RT6      | `\CCT.DAT.inf` (root directory)  |
| SMEG     | `SMEG_UPG\DATA\CCT.DAT.inf`      |
| SMEG+    | `SMEG_PLUS_UPG\DATA\CCT.DAT.inf` |
| SMEG IV2 | `SMEG_IV2_UPG\DATA\CCT.DAT.inf`  |

**Live demo:** [hotfr1dge.github.io/psa-maps-activation-tool](https://hotfr1dge.github.io/psa-maps-activation-tool/) (runs in your browser, nothing is uploaded) · also at [hotfr1dge.pl/generator](https://hotfr1dge.pl/generator/)

## Requirements

Node.js 22 or newer.

## Command line

Without installing:

```sh
npx psa-maps-drm-keygen --vin VF3ABCDEF12345678 --file ./CCT.DAT.inf
# DD5HTDYUL55YANH8
```

Or install globally with `npm install -g psa-maps-drm-keygen`.

```text
Usage: psa-maps-drm-keygen --vin <VIN> (--file <path> | --code <map code>) [--json]

  -v, --vin <VIN>      Vehicle Identification Number (17 characters)
  -f, --file <path>    Path to the CCT.DAT.inf file of the map update
  -c, --code <code>    Map code (first 8 characters of CCT.DAT.inf), instead of --file
      --json           Print the result as JSON
  -h, --help           Show this help
  -V, --version        Show the version
```

Only the key is printed to standard output, so it can be piped or captured. Exit codes: `0` success, `1` invalid VIN, map code or unreadable file, `2` invalid arguments.

## Library

```sh
npm install psa-maps-drm-keygen
```

### Node.js: from a file

```ts
import { generateKeyFromFile } from 'psa-maps-drm-keygen/node';

const key = await generateKeyFromFile('SMEG_PLUS_UPG/DATA/CCT.DAT.inf', 'VF3ABCDEF12345678');
```

### Anywhere (Node.js, browsers): from the file contents

```ts
import { generateKey, readMapCode } from 'psa-maps-drm-keygen';

// e.g. from <input type="file">: new Uint8Array(await file.arrayBuffer())
const mapCode = readMapCode(fileContents); // 'beadefe0'
const key = generateKey({ vin: 'VF3ABCDEF12345678', mapCode }); // 'DD5HTDYUL55YANH8'
```

### API

| Export                                        | Description                                                                                           |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `generateKey({ vin, mapCode }): string`       | Generates the 16-character activation key.                                                            |
| `readMapCode(contents): string`               | Extracts the map code from the contents of `CCT.DAT.inf` (`Uint8Array`, `ArrayBuffer` or string).     |
| `normalizeVin(vin): string`                   | Trims and uppercases a VIN; throws if it is invalid.                                                  |
| `isValidVin(vin): boolean`                    | Checks a VIN without throwing.                                                                        |
| `KeygenError`                                 | Error thrown for invalid input; its `code` is `INVALID_VIN`, `INVALID_MAP_CODE` or `FILE_READ_ERROR`. |
| `VIN_LENGTH`, `MAP_CODE_LENGTH`, `KEY_LENGTH` | `17`, `8`, `16`.                                                                                      |

Only from `psa-maps-drm-keygen/node`:

| Export                                                | Description                                             |
| ----------------------------------------------------- | ------------------------------------------------------- |
| `generateKeyFromFile(filePath, vin): Promise<string>` | Reads the map code from the file and generates the key. |
| `readMapCodeFromFile(filePath): Promise<string>`      | Reads the map code from the file.                       |

A VIN must have 17 characters: letters `A-Z` except `I`, `O`, `Q`, and digits. Lowercase letters and surrounding whitespace are accepted.

```ts
import { generateKey, KeygenError } from 'psa-maps-drm-keygen';

try {
	generateKey({ vin: 'TOO-SHORT', mapCode: 'beadefe0' });
} catch (error) {
	if (error instanceof KeygenError && error.code === 'INVALID_VIN') {
		// ask the user to correct the VIN
	}
}
```

## How it works

The key depends on two inputs: the **map code**, i.e. the first 8 bytes of `CCT.DAT.inf` (e.g. `beadefe0`), and the **last 9 characters of the VIN**. They are combined into a 32-byte message, which is compressed with the Twofish cipher (two Davies–Meyer rounds from a fixed initial value). The resulting 16 bytes are mapped onto a 32-character alphabet.

This is a TypeScript port of the original key generator written in Java.

## Development

```sh
npm install
npm test           # tests (node:test)
npm run check      # typecheck, lint, format check and tests
npm run build      # compile to dist/
npm start -- --vin VF3ABCDEF12345678 --file examples/CCT.DAT.inf
npm run build:demo # build the browser demo (demo/) into site/
```

The tests run the TypeScript sources directly, which needs Node.js 22.18 or newer. A sample `CCT.DAT.inf` is in [`examples/`](examples/).

## Disclaimer

**This software is provided "as is" and the author of this software cannot be held responsible for any illegal use of the software. It is the responsibility of the user to use the software in accordance with the laws of their jurisdiction. The user is solely responsible for any consequences that may arise from the use of this software. By using this software, the user agrees to these terms.**

## License

[MIT](LICENSE)
