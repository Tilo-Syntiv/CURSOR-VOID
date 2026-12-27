// Module hooks so tests can import void-src React (.tsx) sources directly.
// void-src sources import siblings as `./x.js`; map those to the `.ts` / `.tsx` file on disk.

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const esbuild = createRequire(new URL('../void-src/package.json', import.meta.url))('esbuild');

export async function resolve(specifier, context, next) {
	if (specifier.endsWith('.js') && context.parentURL?.includes('/void-src/src/')) {
		const js = new URL(specifier, context.parentURL);
		if (!existsSync(fileURLToPath(js))) {
			for (const ext of ['.ts', '.tsx']) {
				const alt = new URL(js.href.replace(/\.js$/, ext));
				if (existsSync(fileURLToPath(alt))) {
					return next(alt.href, context);
				}
			}
		}
	}
	return next(specifier, context);
}

export async function load(url, context, next) {
	if (url.endsWith('.tsx')) {
		const { code } = esbuild.transformSync(readFileSync(fileURLToPath(url), 'utf8'), {
			loader: 'tsx', format: 'esm', jsx: 'automatic', sourcefile: fileURLToPath(url),
		});
		return { format: 'module', source: code, shortCircuit: true };
	}
	return next(url, context);
}
