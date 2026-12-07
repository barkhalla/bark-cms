import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const { collections } = getStore().config();
	return {
		version: getSchemaEditor().version(),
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
	addCollection: async ({ request }) => {
		const { get, opts } = await readForm(request);
		const result = getSchemaEditor().addCollection(
			{ label: get('label') ?? '', name: get('name'), folder: get('folder') },
			opts
		);
		const name = result.ok ? result.name : '';
		return finish(result, `/settings/${name}?saved=1`, 'addCollection');
	}
};
