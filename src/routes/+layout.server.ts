import { ConfigError } from '#lib/server/cms/index.ts';
import { DEFAULT_LOOK, type Look } from '#lib/server/cms/config.ts';
import { getStore } from '#lib/server/store.ts';
import { githubRepo } from '#lib/server/auth.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const user = locals.user
		? {
				name: locals.user.name,
				login: locals.user.login,
				avatar: locals.user.avatar,
				role: locals.user.role,
				local: !locals.user.token,
				repo: githubRepo()?.repo ?? null
			}
		: null;
	const fallback = (look: Look = DEFAULT_LOOK) => {
		locals.look = look; // hooks.server.ts puts it on <html> (FR-1503)
		return look;
	};
	if (!user) return { user, collections: [], media: false, configError: null, look: fallback() }; // sign-in page

	try {
		const { collections, media, site } = await getStore(locals).config();
		return {
			user,
			// Feature 022: single pages show under their collection in the sidebar
			collections: collections.map(({ name, label, pages }) => ({
				name,
				label,
				pages: pages?.map((p) => ({ name: p.name, label: p.label })) ?? null
			})),
			media: !!media,
			configError: null,
			look: fallback({ theme: site.theme, appearance: site.appearance, layout: site.layout })
		};
	} catch (e) {
		// Constitution IV: show the message, not a stack trace.
		if (e instanceof ConfigError) return { user, collections: [], media: false, configError: e.message, look: fallback() };
		throw e;
	}
};
