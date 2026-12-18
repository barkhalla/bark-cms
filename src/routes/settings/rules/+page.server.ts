import { rulesLists } from '#lib/rules.ts';
import { getStore } from '#lib/server/store.ts';
import type { PageServerLoad } from './$types';

// Feature 061: Settings → Experimental → Rules lists. Nothing to save here:
// `look: rules` on a list in the configuration is the switch.
export const load: PageServerLoad = async ({ locals }) => {
	const { collections } = await getStore(locals).config();
	return {
		lists: rulesLists(collections).map(({ collection, page, field, when }) => ({
			collection: collection.label,
			page,
			field: field.label,
			when: when.map((f) => f.label)
		}))
	};
};
