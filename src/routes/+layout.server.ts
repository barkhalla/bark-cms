import { ConfigError } from '#lib/server/cms/index.ts';
import { getStore } from '#lib/server/store.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const user = locals.user
		? { name: locals.user.name, role: locals.user.role, local: !locals.user.token }
		: null;
	if (!user) return { user, collections: [], media: false, configError: null }; // sign-in page

	try {
		const { collections, media } = await getStore(locals).config();
		return {
			user,
			collections: collections.map(({ name, label }) => ({ name, label })),
			media: !!media,
			configError: null
		};
	} catch (e) {
		// Constitution IV: show the message, not a stack trace.
		if (e instanceof ConfigError) return { user, collections: [], media: false, configError: e.message };
		throw e;
	}
};
