import { redirect } from '@sveltejs/kit';
import { githubRepo, readSession } from '#lib/server/auth.ts';
import type { PageServerLoad } from './$types';
import { resolve } from '$app/paths';

export const load: PageServerLoad = ({ url, cookies }) => {
	const repo = githubRepo();
	if (!repo) redirect(303, resolve('/')); // local mode: nothing to sign in to
	const next = url.searchParams.get('next') ?? resolve('/');
	const error = url.searchParams.get('error');
	if (readSession(cookies) && !error) redirect(303, next);
	return {
		repo: repo.repo,
		next,
		expired: url.searchParams.has('expired'),
		signedOut: url.searchParams.has('signedout'),
		noAccess: error === 'no-access',
		refused: error === 'github'
	};
};
