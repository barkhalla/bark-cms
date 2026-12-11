import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import type { Actions, PageServerLoad } from './$types';

// Feature 008, on its own page since feature 020
export const load: PageServerLoad = async ({ url, locals }) => {
	const config = await getStore(locals).config();
	const removeList = url.searchParams.get('removeList');
	return {
		version: await getSchemaEditor(locals).version(),
		lists: Object.entries(config.lists).map(([name, items]) => ({
			name,
			items,
			usedBy: config.collections.flatMap((c) =>
				c.fields.filter((f) => f.list === name).map((f) => `${c.label} → ${f.label}`)
			)
		})),
		removingList: removeList && removeList in config.lists ? removeList : null,
		saved: url.searchParams.get('saved')
	};
};

const items = (text: string | undefined) => (text ?? '').split(/\r?\n/).map((i) => i.trim()).filter(Boolean);
const saved = () => `${resolve('/settings/lists')}?saved=1`;

export const actions: Actions = {
	saveList: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const name = get('name')?.trim() ?? '';
		const result = await getSchemaEditor(locals).setList(name, items(get('items')), opts);
		return finish(result, saved(), `list:${name}`);
	},

	addList: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).setList(get('name')?.trim() ?? '', items(get('items')), opts);
		return finish(result, saved(), 'addList');
	},

	removeList: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).removeList(get('name') ?? '', opts);
		return finish(result, saved(), `list:${get('name')}`);
	}
};
