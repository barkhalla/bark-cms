import { ConfigError } from '#lib/server/cms/index.ts';
import { DEFAULT_LOOK, type Look } from '#lib/server/cms/config.ts';
import { getStore } from '#lib/server/store.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const user = locals.user
		? { name: locals.user.name, role: locals.user.role, local: !locals.user.token }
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
			collections: collections.map(({ name, label }) => ({ name, label })),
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
