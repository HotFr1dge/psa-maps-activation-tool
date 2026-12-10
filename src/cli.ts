#!/usr/bin/env node
/**
 * Command-line interface: `psa-maps-drm-keygen --vin <VIN> --file <CCT.DAT.inf>`.
 *
 * Exit codes: 0 success, 1 the key could not be generated, 2 usage error.
 *
 * @module
 */

import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { KeygenError } from './errors.ts';
import { generateKey } from './keygen.ts';
import { readMapCodeFromFile } from './node.ts';

const NAME = 'psa-maps-drm-keygen';

const HELP = `Usage: ${NAME} --vin <VIN> (--file <path> | --code <map code>) [--json]

Generates the activation key for a map update in PSA Group vehicles
(RT6, SMEG, SMEG+, SMEG IV2).

Options:
  -v, --vin <VIN>      Vehicle Identification Number (17 characters)
  -f, --file <path>    Path to the CCT.DAT.inf file of the map update
  -c, --code <code>    Map code (first 8 characters of CCT.DAT.inf), instead of --file
      --json           Print the result as JSON
  -h, --help           Show this help
  -V, --version        Show the version

Where to find CCT.DAT.inf on the update medium:
  RT6       \\CCT.DAT.inf
  SMEG      SMEG_UPG\\DATA\\CCT.DAT.inf
  SMEG+     SMEG_PLUS_UPG\\DATA\\CCT.DAT.inf
  SMEG IV2  SMEG_IV2_UPG\\DATA\\CCT.DAT.inf

Example:
  ${NAME} --vin VF3ABCDEF12345678 --file ./CCT.DAT.inf
`;

class UsageError extends Error {}

function readVersion(): string {
	const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
		version: string;
	};
	return pkg.version;
}

async function main(argv: string[]): Promise<void> {
	let parsed;
	try {
		parsed = parseArgs({
			args: argv,
			strict: true,
			allowPositionals: false,
			options: {
				vin: { type: 'string', short: 'v' },
				file: { type: 'string', short: 'f' },
				code: { type: 'string', short: 'c' },
				json: { type: 'boolean' },
				help: { type: 'boolean', short: 'h' },
				version: { type: 'boolean', short: 'V' },
			},
		});
	} catch (error) {
		throw new UsageError((error as Error).message);
	}
	const { values } = parsed;

	if (values.help) {
		process.stdout.write(HELP);
		return;
	}
	if (values.version) {
		process.stdout.write(`${readVersion()}\n`);
		return;
	}
	if (values.vin === undefined) {
		throw new UsageError('Missing --vin.');
	}
	if ((values.file === undefined) === (values.code === undefined)) {
		throw new UsageError('Pass exactly one of --file or --code.');
	}

	const mapCode =
		values.file === undefined ? (values.code ?? '') : await readMapCodeFromFile(values.file);
	const key = generateKey({ vin: values.vin, mapCode });

	if (values.json) {
		const vin = values.vin.trim().toUpperCase();
		process.stdout.write(`${JSON.stringify({ vin, mapCode, key })}\n`);
	} else {
		process.stdout.write(`${key}\n`);
	}
}

try {
	await main(process.argv.slice(2));
} catch (error) {
	if (error instanceof UsageError) {
		process.stderr.write(`${NAME}: ${error.message}\nRun "${NAME} --help" for usage.\n`);
		process.exitCode = 2;
	} else if (error instanceof KeygenError) {
		process.stderr.write(`${NAME}: ${error.message}\n`);
		process.exitCode = 1;
	} else {
		throw error;
	}
}
