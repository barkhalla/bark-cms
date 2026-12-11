import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import type { Actions, PageServerLoad } from './$types';

// Feature 020: the collections, on their own page
export const load: PageServerLoad = async ({ url, locals }) => {
	const { collections } = await getStore(locals).config();
	return {
		version: await getSchemaEditor(locals).version(),
		collections: collections.map((c) => ({
			name: c.name,
			label: c.label,
			// Feature 022: a collection of single pages has no folder
			folder: c.kind === 'files' ? null : c.folder,
			fields: c.kind === 'files' ? (c.pages ?? []).reduce((n, p) => n + p.fields.length, 0) : c.fields.length,
			// Feature 019: the collections whose reference fields point here
			pointedToBy: collections
				.filter((o) => o.fields.some((f) => f.type === 'reference' && f.collection === c.name))
				.map((o) => o.label)
		})),
		adding: url.searchParams.has('new'),
		removed: url.searchParams.get('removed')
	};
};

export const actions: Actions = {
	addCollection: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).addCollection(
			{ label: get('label') ?? '', name: get('name'), folder: get('folder') },
			opts
		);
		const name = result.ok ? result.name : '';
		return finish(
			result,
			resolve('/settings/collections/[collection]?saved=1', { collection: name ?? '' }),
			'addCollection'
		);
	}
};
