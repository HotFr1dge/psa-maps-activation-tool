/**
 * Node.js helpers that read the map code straight from a `CCT.DAT.inf` file.
 *
 * Import from `psa-maps-drm-keygen/node`.
 *
 * @module
 */

import { open } from 'node:fs/promises';
import { KeygenError } from './errors.ts';
import { generateKey, MAP_CODE_LENGTH, readMapCode } from './keygen.ts';

export * from './index.ts';

/**
 * Reads the map code from a `CCT.DAT.inf` file.
 *
 * @param filePath - Path to the `CCT.DAT.inf` file.
 * @returns The map code, e.g. `beadefe0`.
 * @throws {KeygenError} With code `FILE_READ_ERROR` if the file cannot be
 *   read, or `INVALID_MAP_CODE` if it does not start with a map code.
 */
export async function readMapCodeFromFile(filePath: string): Promise<string> {
	let bytes: Uint8Array;
	try {
		const file = await open(filePath, 'r');
		try {
			const { buffer, bytesRead } = await file.read(
				Buffer.alloc(MAP_CODE_LENGTH),
				0,
				MAP_CODE_LENGTH,
				0,
			);
			bytes = buffer.subarray(0, bytesRead);
		} finally {
			await file.close();
		}
	} catch (error) {
		throw new KeygenError('FILE_READ_ERROR', `Cannot read map file "${filePath}".`, {
			cause: error,
		});
	}
	return readMapCode(bytes);
}

/**
 * Generates the activation key for a `CCT.DAT.inf` file and a VIN.
 *
 * @example
 * ```ts
 * import { generateKeyFromFile } from 'psa-maps-drm-keygen/node';
 *
 * const key = await generateKeyFromFile('SMEG_PLUS_UPG/DATA/CCT.DAT.inf', 'VF3ABCDEF12345678');
 * ```
 *
 * @param filePath - Path to the `CCT.DAT.inf` file.
 * @param vin - Vehicle Identification Number, 17 characters.
 * @returns The 16-character activation key.
 * @throws {KeygenError} If the file cannot be read or the input is invalid.
 */
export async function generateKeyFromFile(filePath: string, vin: string): Promise<string> {
	return generateKey({ vin, mapCode: await readMapCodeFromFile(filePath) });
}
