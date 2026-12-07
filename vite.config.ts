import netlify from '@sveltejs/adapter-netlify';
import node from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Netlify sets NETLIFY=true during its builds. Everywhere else (your laptop,
// a Docker container, the UI tests) we build a plain Node server.
const adapter = process.env.NETLIFY ? netlify({ nodeVersion: 'nodejs22.x' }) : node();

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter
		})
	]
});
