import { ConfigError } from '#lib/server/cms/index.ts';
import { getStore } from '#lib/server/store.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => {
	try {
		const { collections } = getStore().config();
		return {
			collections: collections.map(({ name, label }) => ({ name, label })),
			configError: null
		};
	} catch (e) {
		// Constitution IV: show the message, not a stack trace.
		if (e instanceof ConfigError) return { collections: [], configError: e.message };
		throw e;
	}
};
