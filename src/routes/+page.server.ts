import { ConfigError } from '#lib/server/cms/index.ts';
import { getStore } from '#lib/server/store.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	const store = getStore();
	try {
		return {
			overview: store.config().collections.map((c) => ({
				name: c.name,
				label: c.label,
				folder: c.folder,
				count: store.list(c.name).length
			}))
		};
	} catch (e) {
		if (e instanceof ConfigError) return { overview: [] }; // the layout shows the error
		throw e;
	}
};
