/** Machine-readable reasons a key cannot be generated. */
export type KeygenErrorCode = 'INVALID_VIN' | 'INVALID_MAP_CODE' | 'FILE_READ_ERROR';

/** Error thrown for invalid input to the key generator. */
export class KeygenError extends Error {
	/** What went wrong, for programmatic handling. */
	readonly code: KeygenErrorCode;

	constructor(code: KeygenErrorCode, message: string, options?: ErrorOptions) {
		super(message, options);
		this.name = 'KeygenError';
		this.code = code;
	}
}
