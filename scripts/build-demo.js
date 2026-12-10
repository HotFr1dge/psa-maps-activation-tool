// Builds the browser demo (demo/) into site/ for GitHub Pages.
import { copyFile, mkdir, rm } from 'node:fs/promises';
import { build } from 'esbuild';

const outdir = 'site';

await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });

await build({
	entryPoints: ['demo/main.ts'],
	outfile: `${outdir}/main.js`,
	bundle: true,
	format: 'esm',
	platform: 'browser',
	target: 'es2022',
	minify: true,
	sourcemap: true,
	logLevel: 'info',
});

await Promise.all(
	['index.html', 'style.css'].map((file) => copyFile(`demo/${file}`, `${outdir}/${file}`)),
);
