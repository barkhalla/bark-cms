import netlify from '@sveltejs/adapter-netlify';
import node from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Netlify sets NETLIFY=true during its builds. Everywhere else (your laptop,
// a Docker container, the UI tests) we build a plain Node server.
// `hugin build --adapter …` (feature 005) chooses explicitly via HUGIN_ADAPTER.
const useNetlify = (process.env.HUGIN_ADAPTER || (process.env.NETLIFY ? 'netlify' : 'node')) === 'netlify';
const adapter = useNetlify ? netlify({ nodeVersion: 'nodejs22.x' }) : node();

// Feature 004: serve the CMS under a path of the site, e.g. HUGIN_BASE_PATH=/admin.
// "admin", "/admin/" and "/admin" all mean "/admin". Unset = root.
const base = (process.env.HUGIN_BASE_PATH ?? '').replace(/^\/*|\/*$/g, '').replace(/^(.+)$/, '/$1') as
	| ''
	| `/${string}`;

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter,
			// Absolute paths everywhere: cookie paths and the OAuth callback need them.
			paths: { base, relative: false }
		})
	]
});
