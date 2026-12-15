import { getStore, presenceBucket } from '#lib/server/store.ts';
import { editingIn } from '#lib/server/presence.ts';
import type { LayoutServerLoad } from './$types';

// Feature 017: in Panes the collection's entries stay beside every page of it.
// In the Sidebar layout nothing is loaded here (FR-1704).
export const load: LayoutServerLoad = async ({ params, parent, locals }) => {
	const { look, configError } = await parent();
	if (look.layout !== 'panes' || configError) return { pane: null };

	const store = getStore(locals);
	const collection = await store.collection(params.collection);
	// the page itself says "not found"; single pages have no entries to list (feature 022)
	if (!collection || collection.kind === 'files') return { pane: null };

	return {
		pane: {
			name: collection.name,
			label: collection.label,
			entries: await store.list(collection.name),
			// Feature 018: as of loading the pane; the editor itself stays current
			editing: locals.user?.token ? await editingIn(collection.name, locals.user.login, presenceBucket(locals)) : {}
		}
	};
};
