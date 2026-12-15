// The latest Bark release, for every version label on the page (spec 048).
// The build asks GitHub; when GitHub doesn't answer, package.json's version is
// used, so a label is never empty. The browser may later show a newer tag.

export const REPO = 'barkhalla/bark-cms';
export const REPO_URL = `https://github.com/${REPO}`;
export const RELEASES_URL = `${REPO_URL}/releases`;
export const LATEST_API = `https://api.github.com/repos/${REPO}/releases/latest`;

export type Release = {
	/** The tag, e.g. "v0.4.6". */
	version: string;
	/** ISO date of publication, or null when it isn't known. */
	date: string | null;
	url: string;
};

const TAG = /^v(\d+)\.(\d+)\.(\d+)$/;

/** The release GitHub calls latest, or package.json's version when it can't say. */
export async function latestRelease(fetcher: typeof fetch, packageVersion: string, token?: string): Promise<Release> {
	try {
		const res = await fetcher(LATEST_API, {
			headers: { accept: 'application/vnd.github+json', ...(token ? { authorization: `Bearer ${token}` } : {}) }
		});
		if (res.ok) {
			const body = (await res.json()) as { tag_name?: unknown; published_at?: unknown; html_url?: unknown };
			if (typeof body.tag_name === 'string' && TAG.test(body.tag_name)) {
				return {
					version: body.tag_name,
					date: typeof body.published_at === 'string' ? body.published_at : null,
					url: typeof body.html_url === 'string' ? body.html_url : `${RELEASES_URL}/tag/${body.tag_name}`
				};
			}
		}
	} catch {
		// No connection: fall through to package.json.
	}
	const version = `v${packageVersion.replace(/^v/, '')}`;
	return { version, date: null, url: `${RELEASES_URL}/tag/${version}` };
}

/** The newer of two tags; anything that isn't a vX.Y.Z tag loses. */
export function newerOf(current: string, heard: string): string {
	const a = TAG.exec(current);
	const b = TAG.exec(heard);
	if (!b) return current;
	if (!a) return heard;
	for (let i = 1; i <= 3; i++) {
		if (Number(b[i]) !== Number(a[i])) return Number(b[i]) > Number(a[i]) ? heard : current;
	}
	return current;
}

/** "15 December 2026"; empty when the date isn't known. */
export function formatReleaseDate(date: string | null): string {
	if (!date) return '';
	const d = new Date(date);
	return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
