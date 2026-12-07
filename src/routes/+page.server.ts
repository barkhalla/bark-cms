import { ConfigError } from '#lib/server/cms/index.ts';
import { getStore } from '#lib/server/store.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const store = getStore(locals);
	try {
		const { collections } = await store.config();
		return {
			overview: await Promise.all(
				collections.map(async (c) => ({
					name: c.name,
					label: c.label,
					folder: c.folder,
					count: (await store.list(c.name)).length
				}))
			)
		};
	} catch (e) {
		if (e instanceof ConfigError) return { overview: [] }; // the layout shows the error
		throw e;
	}
};
