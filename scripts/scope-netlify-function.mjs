// Feature 004/005: adapter-netlify registers the SvelteKit function for "/*".
// When Hugin shares a Netlify site with a public site, limit it to the CMS
// path so the public site keeps every other URL (including its own 404 page).
//
// Used by `hugin build` (bin/hugin.mjs) and, for a standalone deploy, by
// netlify.toml: node scripts/scope-netlify-function.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function scope(file, base) {
	base = (base ?? '').replace(/^\/*|\/*$/g, '');
	if (!base || !existsSync(file)) return false; // root deploy or not a Netlify build

	const source = readFileSync(file, 'utf8');
	const scoped = source.replace(/"path": \[\s*"\/\*"\s*\]/, `"path": ["/${base}", "/${base}/*"]`);
	if (scoped === source) {
		throw new Error(`Could not find the function's "path" in ${file}; adapter output changed?`);
	}
	writeFileSync(file, scoped);
	console.log(`[hugin] Netlify function limited to /${base} and /${base}/*`);
	return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	scope('.netlify/v1/functions/sveltekit-render.mjs', process.env.HUGIN_BASE_PATH);
}
