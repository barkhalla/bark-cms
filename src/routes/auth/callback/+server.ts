import { error, redirect } from '@sveltejs/kit';
import { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, GITHUB_WEB_URL } from '$app/env/private';
import { resolve } from '$app/paths';
import { githubRepo, writeSession } from '#lib/server/auth.ts';
import { endDemo } from '#lib/server/demo.ts';
import { exchangeCode, fetchRole, fetchUser, whyNoAccess } from '#lib/server/cms/index.ts';
import type { RequestHandler } from './$types';

/** Step 2: GitHub sends the person back with a code; swap it for their token. */
export const GET: RequestHandler = async ({ url, cookies }) => {
	const repo = githubRepo();
	if (!repo || !GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) error(500, 'GitHub sign-in is not configured');

	const saved = JSON.parse(cookies.get('bark_oauth') ?? '{}') as { state?: string; next?: string };
	cookies.delete('bark_oauth', { path: resolve('/auth/callback') });
	if (!saved.state || saved.state !== url.searchParams.get('state')) {
		error(400, 'Sign-in expired or was started in another tab. Please try again.');
	}

	let token: string;
	try {
		token = await exchangeCode({
			web: GITHUB_WEB_URL,
			clientId: GITHUB_CLIENT_ID,
			clientSecret: GITHUB_CLIENT_SECRET,
			code: url.searchParams.get('code') ?? '',
			redirectUri: url.origin + resolve('/auth/callback')
		});
	} catch (e) {
		// Wrong client ID/secret, expired code… The cause is for the admin's log,
		// the person gets the sign-in page with a message, never a bare 500.
		console.error(`[bark] GitHub refused the sign-in: ${(e as Error).message}`);
		redirect(303, `${resolve('/auth/signin')}?error=github`);
	}

	if (!(await fetchRole(repo, token))) redirect(303, `${resolve('/auth/signin')}?error=${await whyNoAccess(repo, token)}`);

	const user = await fetchUser(repo.api, token);
	writeSession(cookies, { ...user, token }, url.protocol === 'https:');
	endDemo(cookies); // feature 040: signed in, the demo is over

	// Only allow paths inside the CMS as the return target
	const home = resolve('/');
	const inside = saved.next?.startsWith(home.replace(/\/$/, '') + '/') && !saved.next.startsWith('//');
	const next = inside ? saved.next! : home;
	redirect(303, next);
};
