import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
const SAMPLE_FILE = fileURLToPath(new URL('../examples/CCT.DAT.inf', import.meta.url));

function run(...args: string[]) {
	return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
}

describe('cli', () => {
	it('prints the key for a file', () => {
		const result = run('--vin', 'VF3ABCDEF12345678', '--file', SAMPLE_FILE);
		assert.equal(result.status, 0, result.stderr);
		assert.equal(result.stdout, 'DD5HTDYUL55YANH8\n');
	});

	it('prints the key for a map code', () => {
		const result = run('-v', 'VF3ABCDEF12345678', '-c', 'beadefe0');
		assert.equal(result.status, 0, result.stderr);
		assert.equal(result.stdout, 'DD5HTDYUL55YANH8\n');
	});

	it('prints JSON', () => {
		const result = run('--vin', 'vf3abcdef12345678', '--code', 'beadefe0', '--json');
		assert.equal(result.status, 0, result.stderr);
		assert.deepEqual(JSON.parse(result.stdout), {
			vin: 'VF3ABCDEF12345678',
			mapCode: 'beadefe0',
			key: 'DD5HTDYUL55YANH8',
		});
	});

	it('prints help and version', () => {
		assert.match(run('--help').stdout, /^Usage: psa-maps-drm-keygen/);
		assert.match(run('--version').stdout, /^\d+\.\d+\.\d+/);
	});

	it('exits with 2 on usage errors', () => {
		for (const args of [
			[],
			['--vin', 'VF3ABCDEF12345678'],
			['--unknown'],
			['--vin', 'X', '-f', 'a', '-c', 'b'],
		]) {
			const result = run(...args);
			assert.equal(result.status, 2, args.join(' '));
			assert.match(result.stderr, /--help/);
		}
	});

	it('exits with 1 on invalid input', () => {
		const result = run('--vin', 'TOO-SHORT', '--code', 'beadefe0');
		assert.equal(result.status, 1);
		assert.match(result.stderr, /Invalid VIN/);
		assert.equal(result.stdout, '');
	});

	it('exits with 1 when the file cannot be read', () => {
		const result = run('--vin', 'VF3ABCDEF12345678', '--file', 'does-not-exist.inf');
		assert.equal(result.status, 1);
		assert.match(result.stderr, /Cannot read map file/);
	});
});
