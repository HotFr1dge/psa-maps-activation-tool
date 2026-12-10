/**
 * Minimal type declarations for the parts of the `twofish` package used here.
 * The package ships without types.
 */
declare module 'twofish' {
	interface TwofishCipher {
		/**
		 * Encrypts `plainText` block by block (ECB mode) with `userKey`.
		 * Both inputs must be plain arrays or `Uint8Array`s.
		 */
		encrypt(userKey: Uint8Array | number[], plainText: Uint8Array | number[]): number[];
	}

	/** Creates a cipher instance. The IV is only used by the CBC methods. */
	export function twofish(iv?: Uint8Array | number[]): TwofishCipher;
}
