import { error } from '@sveltejs/kit';
import { getStore } from '#lib/server/store.ts';
import { editingIn } from '#lib/server/presence.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals, parent }) => {
	const store = getStore(locals);
	const collection = await store.collection(params.collection);
	if (!collection) error(404, 'Collection not found');

	return {
		collection: { name: collection.name, label: collection.label },
		mediaUrl: (await store.config()).media?.url ?? null,
		// Feature 017: in Panes the layout has listed them already
		entries: (await parent()).pane?.entries ?? (await store.list(collection.name)),
		// Feature 018 (FR-1805): who else has which entry open
		editing: locals.user?.token ? await editingIn(collection.name, locals.user.login) : {},
		deleted: url.searchParams.get('deleted')
	};
};
