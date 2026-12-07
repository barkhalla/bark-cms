import { fail, redirect } from '@sveltejs/kit';
import { getSchemaEditor, readForm } from '#lib/server/settings.ts';
import type { Actions, PageServerLoad } from './$types';

// Works even when the config is invalid, so it can be used to fix it.
export const load: PageServerLoad = ({ url }) => {
	const editor = getSchemaEditor();
	return { text: editor.text(), version: editor.version(), saved: url.searchParams.has('saved') };
};

export const actions: Actions = {
	default: async ({ request }) => {
		const { get, opts } = await readForm(request);
		const text = (get('text') ?? '').replace(/\r\n/g, '\n');
		const result = getSchemaEditor().saveRaw(text, opts);
		// Keep the user's text on failure so nothing they typed is lost
		if (!result.ok) return fail(400, { error: result.error, text });
		redirect(303, '/settings/raw?saved=1');
	}
};
