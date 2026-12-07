import { error } from '@sveltejs/kit';
import { getStore } from '#lib/server/store.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url }) => {
	const store = getStore();
	const collection = store.collection(params.collection);
	if (!collection) error(404, 'Collection not found');

	return {
		collection: { name: collection.name, label: collection.label },
		entries: store.list(collection.name),
		deleted: url.searchParams.get('deleted')
	};
};
