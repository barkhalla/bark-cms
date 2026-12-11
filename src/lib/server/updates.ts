// Feature 028: is a newer Bark out? Bark asks GitHub for its latest release, at most
// every few hours, and only for admins (editors can't update the site). Any failure
// (offline, rate-limited, a GitHub Enterprise API without this repo) means "no news":
// never an error on the page.
import * as env from '$app/env/private';
import { BARK_VERSION } from '#lib/version.ts';

export interface BarkUpdate {
	version: string;
	url: string;
}

const HOURS = 3_600_000;
const FOUND_FOR = 6 * HOURS;
const FAILED_FOR = 1 * HOURS;
const WAIT_AT_MOST = 1500; // ms a page waits for a first answer; later pages read the cache

let cache: { at: number; ttl: number; latest: string | null } | null = null;
let pending: Promise<string | null> | null = null;

const parse = (v: string) => (/^v?(\d+)\.(\d+)\.(\d+)$/.exec(v.trim()) ?? []).slice(1).map(Number);

/** True when version a is newer than b ("0.1.10" is newer than "0.1.9"). */
export function isNewer(a: string, b: string) {
	const [x, y] = [parse(a), parse(b)];
	if (x.length !== 3 || y.length !== 3) return false;
	for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
	return false;
}

async function fetchLatest(): Promise<string | null> {
	try {
		const res = await fetch(env.BARK_RELEASES_URL, {
			headers: { accept: 'application/vnd.github+json', 'user-agent': 'bark-cms' },
			signal: AbortSignal.timeout(5000)
		});
		if (!res.ok) return null;
		const { tag_name } = (await res.json()) as { tag_name?: unknown };
		return typeof tag_name === 'string' && parse(tag_name).length === 3 ? tag_name.replace(/^v/, '') : null;
	} catch {
		return null;
	}
}

function refresh() {
	pending ??= fetchLatest().then((latest) => {
		// Tests change the release between scenarios: no cache there
		const ttl = process.env.BARK_TEST_HOOKS === '1' ? 0 : latest ? FOUND_FOR : FAILED_FOR;
		cache = { at: Date.now(), ttl, latest };
		pending = null;
		return latest;
	});
	return pending;
}

/** The newer release, or null: from the cache, or after a short wait on a cold start. */
export async function newerBark(): Promise<BarkUpdate | null> {
	if (env.BARK_RELEASES_URL === 'off') return null;
	let latest: string | null;
	if (cache && Date.now() - cache.at < cache.ttl) latest = cache.latest;
	else latest = await Promise.race([refresh(), new Promise<null>((r) => setTimeout(() => r(null), WAIT_AT_MOST))]);
	if (!latest || !isNewer(latest, BARK_VERSION)) return null;
	// The link is built here, never taken from the response
	return { version: latest, url: `https://github.com/barkhalla/bark-cms/releases/tag/v${latest}` };
}
