import netlify from '@sveltejs/adapter-netlify';
import node from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Netlify sets NETLIFY=true during its builds. Everywhere else (your laptop,
// a Docker container, the UI tests) we build a plain Node server.
// `bark build --adapter …` (feature 005) chooses explicitly via BARK_ADAPTER.
const useNetlify = (process.env.BARK_ADAPTER || (process.env.NETLIFY ? 'netlify' : 'node')) === 'netlify';
const adapter = useNetlify ? netlify({ nodeVersion: 'nodejs22.x' }) : node();

// Feature 004: serve the CMS under a path of the site, e.g. BARK_BASE_PATH=/admin.
// "admin", "/admin/" and "/admin" all mean "/admin". Unset = root.
const base = (process.env.BARK_BASE_PATH ?? '').replace(/^\/*|\/*$/g, '').replace(/^(.+)$/, '/$1') as
	| ''
	| `/${string}`;

export default defineConfig({
	// SvelteKit's runtime imports these, but they aren't Bark's own dependencies:
	// with pnpm in a site's project, "cookie" resolved to the site's older 0.6 and
	// the build failed. Bundled, they come from SvelteKit whatever the layout.
	ssr: { noExternal: ['cookie', 'devalue', 'esm-env'] },
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter,
			// Absolute paths everywhere: cookie paths and the OAuth callback need them.
			paths: { base, relative: false },
			// Feature 011: only the CMS's own scripts run; nobody can frame it.
			// SvelteKit adds a nonce for its inline bootstrap script.
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					// Svelte style: directives and the app.html wrapper use style attributes.
					'style-src': ['self', 'unsafe-inline'],
					// Feature 018: people's GitHub avatars (FR-1807)
					'img-src': ['self', 'data:', 'https://avatars.githubusercontent.com'],
					'font-src': ['self'],
					'connect-src': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none'],
					'base-uri': ['self'],
					'object-src': ['none']
				}
			}
		})
	]
});
