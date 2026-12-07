import { fail, redirect } from '@sveltejs/kit';
import { getSchemaEditor, readForm } from '#lib/server/settings.ts';
import type { Actions, PageServerLoad } from './$types';
import { resolve } from '$app/paths';

// Works even when the config is invalid, so it can be used to fix it.
export const load: PageServerLoad = async ({ url, locals }) => {
	const editor = getSchemaEditor(locals);
	return {
		text: await editor.text(),
		version: await editor.version(),
		saved: url.searchParams.has('saved')
	};
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const { get, opts } = await readForm(request);
		const text = (get('text') ?? '').replace(/\r\n/g, '\n');
		const result = await getSchemaEditor(locals).saveRaw(text, opts);
		// Keep the user's text on failure so nothing they typed is lost
		if (!result.ok) return fail(400, { error: result.error, text });
		redirect(303, resolve('/settings/raw?saved=1'));
	}
};
