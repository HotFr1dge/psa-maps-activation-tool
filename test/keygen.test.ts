import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
	generateKey,
	generateKeyFromFile,
	isValidVin,
	KeygenError,
	normalizeVin,
	readMapCode,
	readMapCodeFromFile,
} from '../src/node.ts';

const SAMPLE_FILE = new URL('../examples/CCT.DAT.inf', import.meta.url);
const SAMPLE_MAP_CODE = 'beadefe0';
const REFERENCE_FILE = new URL('fixtures/reference-keys.txt', import.meta.url);

/** Keys produced by the original implementation (v1.0.0) for `beadefe0`. */
const REFERENCE_KEYS: Record<string, string> = {
	VF3ABCDEF12345678: 'DD5HTDYUL55YANH8',
	VR1URHNSSKW012345: 'NQY4P03CXHS476MA',
	VF7SXHMZ6HS123456: '7SU10FE3VG5LHH26',
	WP0ZZZ99ZTS392124: 'FA457EES38MZEETP',
	'00000000000000000': '9X269L0FZ16ZLDN3',
	ZZZZZZZZZZZZZZZZZ: '91Y6CMGLP4KDM54R',
	VF3ABCDE727C95C75: 'R48TA3PM7ST8FVV5',
	VF3ABCDE29J39273B: 'G85DSBME8L9GT77Y',
	VF3ABCDEMZYWZTGVW: 'UQSU3LXFP1TS5ZNF',
};

describe('generateKey', () => {
	for (const [vin, key] of Object.entries(REFERENCE_KEYS)) {
		it(`matches the original implementation for ${vin}`, () => {
			assert.equal(generateKey({ vin, mapCode: SAMPLE_MAP_CODE }), key);
		});
	}

	it('matches the original implementation for another map code', () => {
		assert.equal(
			generateKey({ vin: 'VF3ABCDEF12345678', mapCode: 'a1b2c3d4' }),
			'SL1AJYD76VUTB0MK',
		);
	});

	it('matches the original Java generator (generator.jar) on 500 random inputs', async () => {
		// Each line: <map code, 8 chars> <VIN> <key from the original Java generator>
		const lines = (await readFile(REFERENCE_FILE, 'latin1')).trimEnd().split('\n');
		assert.equal(lines.length, 500);
		for (const line of lines) {
			const mapCode = line.slice(0, 8);
			const [vin, key] = line.slice(9).split(' ');
			assert.equal(generateKey({ vin: vin ?? '', mapCode }), key, line);
		}
	});

	it('uses only the last 9 characters of the VIN', () => {
		assert.equal(
			generateKey({ vin: 'WP0ZZZ99F12345678', mapCode: SAMPLE_MAP_CODE }),
			generateKey({ vin: 'VF3ABCDEF12345678', mapCode: SAMPLE_MAP_CODE }),
		);
	});

	it('accepts lowercase VINs and surrounding whitespace', () => {
		assert.equal(
			generateKey({ vin: '  vf3abcdef12345678\n', mapCode: SAMPLE_MAP_CODE }),
			REFERENCE_KEYS.VF3ABCDEF12345678,
		);
	});

	it('rejects invalid VINs', () => {
		for (const vin of [
			'',
			'VF3ABCDEF1234567',
			'VF3ABCDEF123456789',
			'VF3ABCDEF1234567O',
			'VF3_BCDEF12345678',
		]) {
			assert.throws(
				() => generateKey({ vin, mapCode: SAMPLE_MAP_CODE }),
				(error) => error instanceof KeygenError && error.code === 'INVALID_VIN',
				vin,
			);
		}
	});

	it('rejects invalid map codes', () => {
		for (const mapCode of ['', 'beadefe', 'beadefe00', 'bead efe']) {
			assert.throws(
				() => generateKey({ vin: 'VF3ABCDEF12345678', mapCode }),
				(error) => error instanceof KeygenError && error.code === 'INVALID_MAP_CODE',
				mapCode,
			);
		}
	});
});

describe('VIN helpers', () => {
	it('normalizes VINs', () => {
		assert.equal(normalizeVin(' vf3abcdef12345678 '), 'VF3ABCDEF12345678');
	});

	it('validates VINs', () => {
		assert.equal(isValidVin('VF3ABCDEF12345678'), true);
		assert.equal(isValidVin('VF3ABCDEF1234567I'), false);
	});
});

describe('readMapCode', () => {
	it('reads the map code from bytes, ArrayBuffer and string', async () => {
		const bytes = await readFile(SAMPLE_FILE);
		assert.equal(readMapCode(bytes), SAMPLE_MAP_CODE);
		assert.equal(readMapCode(new Uint8Array(bytes).buffer), SAMPLE_MAP_CODE);
		assert.equal(readMapCode(bytes.toString('latin1')), SAMPLE_MAP_CODE);
	});

	it('rejects files that do not start with a map code', () => {
		assert.throws(() => readMapCode('abc'), { code: 'INVALID_MAP_CODE' });
		assert.throws(() => readMapCode(new Uint8Array(8)), { code: 'INVALID_MAP_CODE' });
	});
});

describe('Node.js helpers', () => {
	it('reads the map code from a file', async () => {
		assert.equal(await readMapCodeFromFile(fileURLToPath(SAMPLE_FILE)), SAMPLE_MAP_CODE);
	});

	it('generates the key from a file', async () => {
		assert.equal(
			await generateKeyFromFile(fileURLToPath(SAMPLE_FILE), 'VF3ABCDEF12345678'),
			REFERENCE_KEYS.VF3ABCDEF12345678,
		);
	});

	it('reports missing files', async () => {
		await assert.rejects(generateKeyFromFile('does-not-exist.inf', 'VF3ABCDEF12345678'), {
			name: 'KeygenError',
			code: 'FILE_READ_ERROR',
		});
	});
});
