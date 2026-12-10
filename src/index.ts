/**
 * Activation key generator for map updates in PSA Group navigation systems.
 * Runs in Node.js and in browsers; for reading files directly use
 * `psa-maps-drm-keygen/node`.
 *
 * @module
 */

export { KeygenError, type KeygenErrorCode } from './errors.ts';
export {
	generateKey,
	isValidVin,
	KEY_LENGTH,
	MAP_CODE_LENGTH,
	normalizeVin,
	readMapCode,
	VIN_LENGTH,
	type GenerateKeyOptions,
} from './keygen.ts';
