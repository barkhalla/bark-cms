import { BASE } from '#lib/server/auth.ts';
import { APPEARANCES, DEFAULT_LOOK, LAYOUTS, THEMES } from '#lib/server/cms/config.ts';
import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, locals }) => {
	const config = await getStore(locals).config();
	const removeList = url.searchParams.get('removeList');
	return {
		version: await getSchemaEditor(locals).version(),
		collections: config.collections.map((c) => ({
			name: c.name,
			label: c.label,
			folder: c.folder,
			fields: c.fields.length
		})),
		// Feature 008: shared lists, with the fields that use them
		lists: Object.entries(config.lists).map(([name, items]) => ({
			name,
			items,
			usedBy: config.collections.flatMap((c) =>
				c.fields.filter((f) => f.list === name).map((f) => `${c.label} → ${f.label}`)
			)
		})),
		// Feature 009
		media: config.media ?? null,
		// Feature 012
		liveReload: config.site.liveReload,
		// Feature 015
		look: { theme: config.site.theme, appearance: config.site.appearance, layout: config.site.layout },
		liveReloadSrc: `${BASE}/live-reload.js`,
		removingList: removeList && removeList in config.lists ? removeList : null,
		removed: url.searchParams.get('removed'),
		saved: url.searchParams.get('saved')
	};
};

const items = (text: string | undefined) => (text ?? '').split(/\r?\n/).map((i) => i.trim()).filter(Boolean);
const saved = (what: string) => `${resolve('/settings')}?saved=${what}`;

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
	},

	saveList: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const name = get('name')?.trim() ?? '';
		const result = await getSchemaEditor(locals).setList(name, items(get('items')), opts);
		return finish(result, saved('list'), `list:${name}`);
	},

	addList: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).setList(get('name')?.trim() ?? '', items(get('items')), opts);
		return finish(result, saved('list'), 'addList');
	},

	removeList: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).removeList(get('name') ?? '', opts);
		return finish(result, saved('list'), `list:${get('name')}`);
	},

	saveLook: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const theme = THEMES.find((t) => t === get('theme')) ?? DEFAULT_LOOK.theme;
		const appearance = APPEARANCES.find((a) => a === get('appearance')) ?? DEFAULT_LOOK.appearance;
		const layout = LAYOUTS.find((l) => l === get('layout')) ?? DEFAULT_LOOK.layout;
		const result = await getSchemaEditor(locals).setLook({ theme, appearance, layout }, opts);
		return finish(result, saved('look'), 'saveLook');
	},

	saveSite: async ({ request, locals }) => {
		const { form, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).setSite({ liveReload: form.has('liveReload') }, opts);
		return finish(result, saved('site'), 'saveSite');
	},

	saveMedia: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).setMedia(
			{ folder: get('folder') ?? '', url: get('url') ?? '' },
			opts
		);
		return finish(result, saved('media'), 'saveMedia');
	}
};
