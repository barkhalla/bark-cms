// The GitHub App Bark asks GitHub to create: one manifest for `bark init` and the first-run screen (054).

/**
 * @param {{ repo: string, site: string, base: string, redirect: string }} where
 *   `site` is the site's address, `base` Bark's path in it, `redirect` where GitHub comes back with the code.
 */
export function appManifest({ repo, site, base, redirect }) {
	const [owner, name] = repo.split('/');
	return {
		// GitHub's limit is 34 characters, and app names are unique across GitHub
		name: `Bark ${owner} ${name}`.slice(0, 34).trim(),
		url: site,
		redirect_url: redirect,
		callback_urls: [`${site}${base}/auth/callback`],
		// A private app can only be signed into by the account that owns it; other
		// editors get GitHub's 404. Public grants nothing: the app reaches only the
		// repos it is installed on, and Bark checks each person's access there.
		public: true,
		hook_attributes: { url: site, active: false },
		default_permissions: { contents: 'write' }
	};
}

/**
 * Where the manifest is posted: an organization's own page, else the signed-in person's.
 * @param {string} web GitHub's address, e.g. https://github.com
 * @param {string} owner
 * @param {string} accountType "Organization" or "User"
 */
export const newAppPage = (web, owner, accountType) =>
	accountType === 'Organization' ? `${web}/organizations/${owner}/settings/apps/new` : `${web}/settings/apps/new`;

/**
 * Whether the owner is an organization; "User" when GitHub can't be asked (it asks again then).
 * @param {string} api GitHub's API address
 * @param {string} owner
 */
export async function accountType(api, owner) {
	try {
		const res = await fetch(`${api}/users/${owner}`, { headers: { accept: 'application/vnd.github+json' } });
		if (res.ok) return (await res.json()).type;
	} catch {
		// offline or rate-limited
	}
	return 'User';
}

/**
 * GitHub's answer: the code becomes the app. Null when the code was used or is wrong.
 * @param {string} api
 * @param {string} code
 * @returns {Promise<{ slug: string, name?: string, client_id: string, client_secret: string } | null>}
 */
export async function convertCode(api, code) {
	const res = await fetch(`${api}/app-manifests/${encodeURIComponent(code)}/conversions`, {
		method: 'POST',
		headers: { accept: 'application/vnd.github+json' }
	});
	return res.ok ? res.json() : null;
}

/**
 * Where the site's app is installed from, found by the name Bark gave it and checked against
 * its client ID. Null when the app was renamed or GitHub can't be asked.
 * @param {{ api: string, web: string, repo: string, clientId: string }} where
 * @returns {Promise<string | null>}
 */
export async function installPage({ api, web, repo, clientId }) {
	const slug = appManifest({ repo, site: '', base: '', redirect: '' })
		.name.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
	try {
		const res = await fetch(`${api}/apps/${slug}`, { headers: { accept: 'application/vnd.github+json' } });
		if (res.ok && (await res.json()).client_id === clientId) return `${web}/apps/${slug}/installations/new`;
	} catch {
		// offline or rate-limited
	}
	return null;
}
