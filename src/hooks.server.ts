import type { HandleServerError } from '@sveltejs/kit/hooks';
import { ConfigError } from '#lib/server/cms/index.ts';

// Constitution IV: configuration problems are shown as readable messages,
// even when a page's load function hits them. Everything else keeps
// SvelteKit's defaults.
export const handleError: HandleServerError = ({ kind, error }) => {
	if (kind === 'unknown' && error instanceof ConfigError) return { message: error.message };
};
