import { randomBytes } from 'node:crypto';
import { error, redirect } from '@sveltejs/kit';
import { GITHUB_CLIENT_ID, GITHUB_WEB_URL } from '$app/env/private';
import { resolve } from '$app/paths';
import type { RequestHandler } from './$types';

/** Step 1: send the person to GitHub to approve the Hugin GitHub App. */
export const GET: RequestHandler = ({ url, cookies }) => {
	if (!GITHUB_CLIENT_ID) error(500, 'GITHUB_CLIENT_ID is not set');
	const state = randomBytes(16).toString('hex');
	const next = url.searchParams.get('next') ?? resolve('/');
	cookies.set('hugin_oauth', JSON.stringify({ state, next }), {
		path: resolve('/auth/callback'),
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		maxAge: 600
	});
	const authorize = new URL(`${GITHUB_WEB_URL}/login/oauth/authorize`);
	authorize.searchParams.set('client_id', GITHUB_CLIENT_ID);
	authorize.searchParams.set('redirect_uri', url.origin + resolve('/auth/callback'));
	authorize.searchParams.set('state', state);
	// SvelteKit 3 refuses external redirects unless the origin is allowlisted.
	redirect(302, authorize.toString(), { external: [new URL(GITHUB_WEB_URL).origin] });
};
