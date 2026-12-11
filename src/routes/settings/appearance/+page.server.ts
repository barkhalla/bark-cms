import { APPEARANCES, DEFAULT_LOOK, LAYOUTS, THEMES } from '#lib/server/cms/config.ts';
import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import { isLang } from '#lib/ui/index.ts';
import type { Actions, PageServerLoad } from './$types';

// Feature 015, on its own page since feature 020
export const load: PageServerLoad = async ({ url, locals }) => {
	const { site } = await getStore(locals).config();
	return {
		version: await getSchemaEditor(locals).version(),
		look: { theme: site.theme, appearance: site.appearance, layout: site.layout },
		language: site.language,
		saved: url.searchParams.get('saved')
	};
};

export const actions: Actions = {
	saveLook: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const theme = THEMES.find((t) => t === get('theme')) ?? DEFAULT_LOOK.theme;
		const appearance = APPEARANCES.find((a) => a === get('appearance')) ?? DEFAULT_LOOK.appearance;
		const layout = LAYOUTS.find((l) => l === get('layout')) ?? DEFAULT_LOOK.layout;
		const result = await getSchemaEditor(locals).setLook({ theme, appearance, layout }, opts);
		return finish(result, `${resolve('/settings/appearance')}?saved=1`, 'saveLook');
	},

	/** Feature 029: Bark's language for everyone, or each person's browser */
	saveLanguage: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const value = get('language');
		const result = await getSchemaEditor(locals).setLanguage(isLang(value) ? value : null, opts);
		return finish(result, `${resolve('/settings/appearance')}?saved=1`, 'saveLanguage');
	}
};
