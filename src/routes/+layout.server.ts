import { ConfigError } from '#lib/server/cms/index.ts';
import { getStore } from '#lib/server/store.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const user = locals.user
		? { name: locals.user.name, role: locals.user.role, local: !locals.user.token }
		: null;
	if (!user) return { user, collections: [], configError: null }; // sign-in page

	try {
		const { collections } = await getStore(locals).config();
		return {
			user,
			collections: collections.map(({ name, label }) => ({ name, label })),
			configError: null
		};
	} catch (e) {
		// Constitution IV: show the message, not a stack trace.
		if (e instanceof ConfigError) return { user, collections: [], configError: e.message };
		throw e;
	}
};
