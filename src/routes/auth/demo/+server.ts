import { error, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { githubRepo, readSession } from '#lib/server/auth.ts';
import { demoBase, startDemo, tidyDemos } from '#lib/server/demo.ts';
import type { RequestHandler } from './$types';

/**
 * Feature 040: the way into the demo, for anyone, when the site has it on
 * (`site: { demo: true }`). Someone already signed in keeps their real session.
 */
export const GET: RequestHandler = async ({ url, cookies }) => {
	if (!githubRepo() || !(await demoBase())) error(404, 'This site has no demo.');
	if (!readSession(cookies)) {
		startDemo(cookies, url.protocol === 'https:');
		void tidyDemos();
	}
	redirect(303, resolve('/'));
};
