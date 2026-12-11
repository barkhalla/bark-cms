import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import type { Actions, PageServerLoad } from './$types';

// Feature 009, on its own page since feature 020
export const load: PageServerLoad = async ({ url, locals }) => ({
	version: await getSchemaEditor(locals).version(),
	media: (await getStore(locals).config()).media ?? null,
	saved: url.searchParams.get('saved')
});

export const actions: Actions = {
	saveMedia: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).setMedia({ folder: get('folder') ?? '', url: get('url') ?? '' }, opts);
		return finish(result, `${resolve('/settings/media')}?saved=1`, 'saveMedia');
	},
	// Feature 022
	saveTransform: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).setTransform(
			{ on: get('on') === 'on', quality: get('quality') ?? '', maxSize: get('max_size') ?? '' },
			opts
		);
		return finish(result, `${resolve('/settings/media')}?saved=1`, 'saveTransform');
	}
};
