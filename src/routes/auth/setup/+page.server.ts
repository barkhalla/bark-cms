import { randomBytes } from 'node:crypto';
import { redirect } from '@sveltejs/kit';
import * as env from '$app/env/private';
import { resolve } from '$app/paths';
import { accountType, appManifest, convertCode, newAppPage } from '#lib/github-app.js';
import { BASE, githubRepo } from '#lib/server/auth.ts';
import { checkSetup } from '#lib/server/setup.ts';
import type { PageServerLoad } from './$types';

// Feature 054: GitHub's manifest flow from the browser. Bark keeps nothing but the state.
const STATE = 'bark_setup';

export const load: PageServerLoad = async ({ url, cookies }) => {
	const repo = githubRepo()?.repo;
	if (!repo || !checkSetup().firstRun) redirect(303, resolve('/')); // FR-5406
	const screen = resolve('/auth/setup');
	const owner = repo.split('/')[0];
	const newApp = newAppPage(env.GITHUB_WEB_URL, owner, await accountType(env.GITHUB_API_URL, owner));

	const code = url.searchParams.get('code');
	if (code) {
		const state = url.searchParams.get('state');
		if (!state || state !== cookies.get(STATE)) return { repo, step: 'wrong-state' as const };
		const app = await convertCode(env.GITHUB_API_URL, code);
		if (!app) return { repo, step: 'not-handed-over' as const, apps: newApp.replace(/\/new$/, '') };
		cookies.delete(STATE, { path: screen });
		return {
			repo,
			step: 'created' as const,
			app: {
				name: app.name ?? app.slug,
				install: `${env.GITHUB_WEB_URL}/apps/${app.slug}/installations/new`,
				values: {
					GITHUB_CLIENT_ID: app.client_id,
					GITHUB_CLIENT_SECRET: app.client_secret,
					SESSION_SECRET: randomBytes(32).toString('base64')
				}
			}
		};
	}

	const state = randomBytes(16).toString('hex');
	cookies.set(STATE, state, { path: screen, httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 3600 });
	const manifest = appManifest({ repo, site: url.origin, base: BASE, redirect: url.origin + screen });
	return { repo, step: 'start' as const, action: `${newApp}?state=${state}`, manifest: JSON.stringify(manifest) };
};
