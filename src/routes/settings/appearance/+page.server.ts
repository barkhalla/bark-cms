import { APPEARANCES, contentLanguageOf, DEFAULT_LOOK, LAYOUTS, THEMES } from '#lib/server/cms/config.ts';
import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import { isLang } from '#lib/ui/index.ts';
import type { Actions, PageServerLoad } from './$types';

// Feature 015, on its own page since feature 020
export const load: PageServerLoad = async ({ url, locals }) => {
	const config = await getStore(locals).config();
	const { site } = config;
	return {
		/** Feature 047: English when the site doesn't say; a page in several languages uses its own codes */
		contentLanguage: contentLanguageOf(site),
		translated: !!config.i18n,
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
	},

	/** Feature 047: the language the content is written in; "other" takes the code typed beside it */
	saveContentLanguage: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const picked = get('content_language') ?? '';
		const code = (picked === 'other' ? (get('content_language_other') ?? '') : picked).trim();
		const result = await getSchemaEditor(locals).setContentLanguage(code, opts);
		return finish(result, `${resolve('/settings/appearance')}?saved=1`, 'saveContentLanguage');
	}
};
