import { ConfigError } from '#lib/server/cms/index.ts';
import { DEFAULT_LOOK, type Look } from '#lib/server/cms/config.ts';
import { getStore } from '#lib/server/store.ts';
import { githubRepo } from '#lib/server/auth.ts';
import type { LayoutServerLoad } from './$types';
import { languageName, missingCount } from '#lib/i18n.ts';
import { newerBark } from '#lib/server/updates.ts';
import type { Lang } from '#lib/ui/index.ts';

export const load: LayoutServerLoad = async ({ locals }) => {
	const user = locals.user
		? {
				name: locals.user.name,
				login: locals.user.login,
				avatar: locals.user.avatar,
				role: locals.user.role,
				local: !locals.user.token && !locals.user.demo,
				// Feature 040: a demo visitor works on their own copy, not on the repository
				demo: !!locals.user.demo,
				repo: locals.user.demo ? null : (githubRepo()?.repo ?? null)
			}
		: null;
	// Feature 029: the site's language (Settings → Appearance), else the browser's (hooks.server.ts), else English.
	// Before sign-in the configuration can't be read yet: the browser's language then.
	const language = (site: Lang | null = null): Lang => (locals.lang = site ?? locals.lang ?? 'en');
	const fallback = (look: Look = DEFAULT_LOOK) => {
		locals.look = look; // hooks.server.ts puts it on <html> (FR-1503)
		return look;
	};
	if (!user) return { user, collections: [], media: false, configError: null, look: fallback(), update: null, lang: language() }; // sign-in page
	// Feature 028: only admins hear about a newer Bark, since only they can update the site
	const update = user.role === 'admin' && !user.demo ? await newerBark() : null;

	try {
		const store = getStore(locals);
		const { collections, media, site, storage } = await store.config();
		if (storage && !user.demo) locals.bucket = { endpoint: storage.endpoint, publicUrl: storage.private ? '' : new URL(storage.publicUrl).origin };
		// Feature 024: what is missing in each translated page, by language
		const gaps = await Promise.all(collections.map((c) => (c.pages?.some((p) => p.localized) ? store.missingIn(c) : {})));
		// Feature 059: entries with no file yet in a language, counted per language
		const without = await Promise.all(
			collections.map(async (c) => (c.localized ? (await store.list(c.name).catch(() => [])).flatMap((e) => (e.missing ?? []).map((l) => `${l}.${e.slug}`)) : []))
		);
		return {
			user,
			// Feature 022: single pages show under their collection in the sidebar
			collections: collections.map(({ name, label, pages }, i) => ({
				name,
				label,
				missing: Object.entries(missingCount(without[i])).map(([code, n]) => ({ code, n, label: languageName(code) })),
				pages:
					pages?.map((p) => ({
						name: p.name,
						label: p.label,
						missing: Object.entries(missingCount((gaps[i] as Record<string, string[]>)[p.name] ?? [])).map(([code, n]) => ({ code, n, label: languageName(code) }))
					})) ?? null
			})),
			media: !!media,
			configError: null,
			look: fallback({ theme: site.theme, appearance: site.appearance, layout: site.layout }),
			update,
			lang: language(site.language)
		};
	} catch (e) {
		// Constitution IV: show the message, not a stack trace.
		if (e instanceof ConfigError) return { user, collections: [], media: false, configError: e.message, look: fallback(), update, lang: language() };
		throw e;
	}
};
