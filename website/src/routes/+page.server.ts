import bark from '../../../package.json';
import { latestRelease } from '#lib/release.ts';
import type { PageServerLoad } from './$types';

// Runs once, when the site is built. GITHUB_TOKEN is optional: it only lifts
// GitHub's rate limit for shared build machines.
export const load: PageServerLoad = async ({ fetch }) => ({
	release: await latestRelease(fetch, bark.version, process.env.GITHUB_TOKEN)
});
