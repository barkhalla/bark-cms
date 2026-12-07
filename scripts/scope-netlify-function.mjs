// Feature 004: adapter-netlify registers the SvelteKit function for "/*".
// When Hugin shares a Netlify site with the public site, limit it to the CMS
// path so the public site keeps every other URL (including its own 404 page).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const file = '.netlify/v1/functions/sveltekit-render.mjs';
const base = (process.env.HUGIN_BASE_PATH ?? '').replace(/^\/*|\/*$/g, '');

if (!base || !existsSync(file)) process.exit(0); // root deploy or not a Netlify build

const source = readFileSync(file, 'utf8');
const scoped = source.replace(
	/"path": \[\s*"\/\*"\s*\]/,
	`"path": ["/${base}", "/${base}/*"]`
);
if (scoped === source) {
	console.error(`[hugin] Could not find the function's "path" in ${file}; adapter output changed?`);
	process.exit(1);
}
writeFileSync(file, scoped);
console.log(`[hugin] Netlify function limited to /${base} and /${base}/*`);
