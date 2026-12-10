# Changelog

## 2.0.0

Rewritten in TypeScript and published as an npm package with a command-line tool. The generated keys are the same as in 1.0.0.

### Breaking changes

- The default export `generate(filePath, vin)` is replaced by named exports:
  - `generateKeyFromFile(filePath, vin)` from `psa-maps-drm-keygen/node` (same arguments, still returns a `Promise`),
  - `generateKey({ vin, mapCode })` from `psa-maps-drm-keygen` (synchronous, works in browsers).
- The key no longer ends with a NUL character (`\u0000`): it is exactly 16 characters.
- Nothing is printed to the console; use the CLI for that.
- The VIN must be exactly 17 valid characters (`A-Z` without `I`, `O`, `Q`, and `0-9`). Longer strings were silently accepted before. Lowercase input is uppercased.
- Errors are `KeygenError` instances with a `code` (`INVALID_VIN`, `INVALID_MAP_CODE`, `FILE_READ_ERROR`) and English messages.
- Node.js 22 or newer is required.

### Added

- `psa-maps-drm-keygen` command (`--vin`, `--file`, `--code`, `--json`).
- `readMapCode`, `readMapCodeFromFile`, `normalizeVin`, `isValidVin`.
- TypeScript type declarations.
- Tests comparing the output with version 1.0.0.

### Removed

- The unneeded `fs` and `path` packages from npm (Node.js built-ins are used).
