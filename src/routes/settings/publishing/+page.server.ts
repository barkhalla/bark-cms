import { BASE } from '#lib/server/auth.ts';
import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import type { Actions, PageServerLoad } from './$types';

// Feature 012, on its own page since feature 020
export const load: PageServerLoad = async ({ url, locals }) => ({
	version: await getSchemaEditor(locals).version(),
	liveReload: (await getStore(locals).config()).site.liveReload,
	demo: (await getStore(locals).config()).site.demo,
	demoLink: `${BASE}/auth/demo`,
	liveReloadSrc: `${BASE}/live-reload.js`,
	saved: url.searchParams.get('saved')
});

export const actions: Actions = {
	saveSite: async ({ request, locals }) => {
		const { form, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).setSite({ liveReload: form.has('liveReload'), demo: form.has('demo') }, opts);
		return finish(result, `${resolve('/settings/publishing')}?saved=1`, 'saveSite');
	}
};
