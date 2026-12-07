import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, locals }) => {
	const { collections } = await getStore(locals).config();
	return {
		version: await getSchemaEditor(locals).version(),
		collections: collections.map((c) => ({
			name: c.name,
			label: c.label,
			folder: c.folder,
			fields: c.fields.length
		})),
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
			resolve('/settings/[collection]?saved=1', { collection: name ?? '' }),
			'addCollection'
		);
	}
};
