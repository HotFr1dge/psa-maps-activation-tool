/**
 * Activation key generator for map updates in PSA Group (Citroën, Peugeot, DS)
 * navigation systems: RT6, SMEG, SMEG+ and SMEG IV2.
 *
 * The key is derived from two inputs:
 * - the **map code**: the first 8 bytes of the `CCT.DAT.inf` file shipped with
 *   the map update,
 * - the **VIN**: only its last 9 characters (positions 9–17) are used.
 *
 * Both are interleaved into a 32-byte message that is compressed with Twofish
 * in a Davies–Meyer construction (`h = E_h(m) XOR h`, two rounds, fixed
 * initial `h`). The 16 bytes of the final `h` are mapped onto a 32-character
 * alphabet, giving a 16-character key.
 *
 * This module has no Node.js dependencies and also runs in browsers.
 *
 * @module
 */

import { twofish } from 'twofish';
import { KeygenError } from './errors.ts';

/** Length of a VIN (ISO 3779). */
export const VIN_LENGTH = 17;

/** Number of bytes of `CCT.DAT.inf` that make up the map code. */
export const MAP_CODE_LENGTH = 8;

/** Length of a generated activation key. */
export const KEY_LENGTH = 16;

/** Output alphabet, indexed by 6 bits; it repeats after 34 characters. */
const KEY_ALPHABET = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ0123456789ABCDEFGHJKLMNPQRSTUV';

/** Initial chaining value of the compression function. */
// prettier-ignore
const INITIAL_HASH = Uint8Array.of(
	0xad, 0x2c, 0x86, 0x9d, 0xf8, 0xca, 0xab, 0x55,
	0x11, 0x2a, 0x1e, 0x82, 0x99, 0x6c, 0x76, 0x6b,
);

/** Index of the first VIN character used for the key (0-based). */
const VIN_SUFFIX_START = 8;

/** Uppercase letters and digits, without I, O and Q (ISO 3779). */
const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/;

/** Printable ASCII, as found at the start of every known `CCT.DAT.inf`. */
const MAP_CODE_PATTERN = /^[\x21-\x7e]{8}$/;

const BLOCK_SIZE = 16;

/** Input of {@link generateKey}. */
export interface GenerateKeyOptions {
	/** Vehicle Identification Number, 17 characters. Case-insensitive. */
	vin: string;
	/**
	 * Map code: the first 8 characters of `CCT.DAT.inf`, e.g. `beadefe0`.
	 * Use {@link readMapCode} to extract it from the file contents.
	 */
	mapCode: string;
}

/**
 * Normalizes a VIN (trims, uppercases) and checks that it is valid.
 *
 * @param vin - The VIN to check.
 * @returns The normalized VIN.
 * @throws {KeygenError} With code `INVALID_VIN` if the VIN is not 17
 *   characters from `A-Z` (without `I`, `O`, `Q`) and `0-9`.
 */
export function normalizeVin(vin: string): string {
	const normalized = vin.trim().toUpperCase();
	if (!VIN_PATTERN.test(normalized)) {
		throw new KeygenError(
			'INVALID_VIN',
			`Invalid VIN "${vin}": expected ${VIN_LENGTH} characters, letters A-Z (except I, O, Q) and digits.`,
		);
	}
	return normalized;
}

/**
 * Checks whether a string is a valid VIN, after trimming and uppercasing.
 *
 * @param vin - The string to check.
 */
export function isValidVin(vin: string): boolean {
	return VIN_PATTERN.test(vin.trim().toUpperCase());
}

/**
 * Extracts the map code from the contents of a `CCT.DAT.inf` file.
 *
 * @param contents - The whole file, or at least its first 8 bytes.
 * @returns The map code, e.g. `beadefe0`.
 * @throws {KeygenError} With code `INVALID_MAP_CODE` if the file does not
 *   start with 8 printable ASCII characters.
 */
export function readMapCode(contents: Uint8Array | ArrayBuffer | string): string {
	const text =
		typeof contents === 'string'
			? contents.slice(0, MAP_CODE_LENGTH)
			: String.fromCharCode(...new Uint8Array(contents).subarray(0, MAP_CODE_LENGTH));
	return validateMapCode(text);
}

function validateMapCode(mapCode: string): string {
	if (!MAP_CODE_PATTERN.test(mapCode)) {
		throw new KeygenError(
			'INVALID_MAP_CODE',
			`Invalid map code "${mapCode}": expected the first ${MAP_CODE_LENGTH} characters of a CCT.DAT.inf file.`,
		);
	}
	return mapCode;
}

/**
 * Generates the activation key for a map update.
 *
 * @example
 * ```ts
 * import { generateKey } from 'psa-maps-drm-keygen';
 *
 * generateKey({ vin: 'VF3ABCDEF12345678', mapCode: 'beadefe0' });
 * // => 'DD5HTDYUL55YANH8'
 * ```
 *
 * @param options - The VIN and the map code.
 * @returns The 16-character activation key.
 * @throws {KeygenError} If the VIN or the map code is invalid.
 */
export function generateKey({ vin, mapCode }: GenerateKeyOptions): string {
	const vinSuffix = normalizeVin(vin).slice(VIN_SUFFIX_START);
	const code = validateMapCode(mapCode);
	const message = buildMessage(vinSuffix, code);

	let hash: Uint8Array = INITIAL_HASH;
	for (let offset = 0; offset < message.length; offset += BLOCK_SIZE) {
		hash = compress(hash, message.subarray(offset, offset + BLOCK_SIZE));
	}

	return Array.from(hash, (byte) => KEY_ALPHABET.charAt((byte >> 1) & 0x3f)).join('');
}

/**
 * Builds the 32-byte message: each of the 9 VIN characters twice, then each of
 * the first 7 map code characters twice, with the last byte overwritten by the
 * 8th map code character (so the 7th and 8th appear once each).
 */
function buildMessage(vinSuffix: string, mapCode: string): Uint8Array {
	const message = new Uint8Array(2 * BLOCK_SIZE);
	const doubledPart = vinSuffix + mapCode.slice(0, MAP_CODE_LENGTH - 1);
	for (let index = 0; index < doubledPart.length; index++) {
		message[2 * index] = message[2 * index + 1] = doubledPart.charCodeAt(index);
	}
	message[message.length - 1] = mapCode.charCodeAt(MAP_CODE_LENGTH - 1);
	return message;
}

/** Davies–Meyer step: returns `E_hash(block) XOR hash`. */
function compress(hash: Uint8Array, block: Uint8Array): Uint8Array {
	const encrypted = twofish().encrypt(hash, block);
	return hash.map((byte, index) => byte ^ (encrypted[index] ?? 0));
}
