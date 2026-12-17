import { redirect } from '@sveltejs/kit';
import * as env from '$app/env/private';
import { accountType, installPage, newAppPage } from '#lib/github-app.js';
import { githubRepo, readSession } from '#lib/server/auth.ts';
import { demoBase } from '#lib/server/demo.ts';
import type { PageServerLoad } from './$types';
import { resolve } from '$app/paths';

export const load: PageServerLoad = async ({ url, cookies }) => {
	const repo = githubRepo();
	if (!repo) redirect(303, resolve('/')); // local mode: nothing to sign in to
	const next = url.searchParams.get('next') ?? resolve('/');
	const error = url.searchParams.get('error');
	if (readSession(cookies) && !error) redirect(303, next);
	// Feature 060: the app isn't on the repository; say so, with the way to install it
	const missing = error === 'not-installed' || error === 'maybe-not-installed' ? error : null;
	let app: { repo: string; install: string | null; apps: string } | null = null;
	if (missing) {
		const { GITHUB_API_URL: api, GITHUB_WEB_URL: web } = env;
		const owner = repo.repo.split('/')[0];
		app = {
			repo: repo.repo,
			install: await installPage({ api, web, repo: repo.repo, clientId: env.GITHUB_CLIENT_ID ?? '' }),
			apps: newAppPage(web, owner, await accountType(api, owner)).replace(/\/new$/, '')
		};
	}
	return {
		missing,
		app,
		next,
		expired: url.searchParams.has('expired'),
		signedOut: url.searchParams.has('signedout'),
		noAccess: error === 'no-access',
		refused: error === 'github',
		// Feature 040: the site lets anyone try the CMS
		demo: !!(await demoBase())
	};
};
