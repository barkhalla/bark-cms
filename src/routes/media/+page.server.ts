import { error, fail, redirect } from '@sveltejs/kit';
import { can } from '#lib/server/auth.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, locals }) => {
	const store = getStore(locals);
	const { media } = await store.config();
	if (!media) return { media: null, files: [], canRemove: false, removing: null, preview: null };

	const files = await (await store.media()).list();
	const canRemove = !!locals.user && can(locals.user.role, 'settings');
	// The confirm dialog's open state lives in the URL (feature 007)
	const remove = url.searchParams.get('remove');
	const removing = canRemove ? (files.find((f) => f.name === remove) ?? null) : null;
	// Feature 063: the file whose preview is open, and its neighbours in the list
	const at = files.findIndex((f) => f.name === url.searchParams.get('file'));
	const preview =
		at < 0
			? null
			: { file: files[at], position: at + 1, previous: files[at - 1]?.name ?? null, next: files[at + 1]?.name ?? null };
	return {
		preview,
		media,
		files,
		canRemove,
		removing,
		uploaded: url.searchParams.get('uploaded'),
		removed: url.searchParams.get('removed')
	};
};

export const actions: Actions = {
	upload: async ({ request, locals }) => {
		const file = (await request.formData()).get('file');
		if (!(file instanceof File) || file.size === 0) return fail(400, { error: (await getStore(locals).ui())('media.choose') });
		const result = await (await getStore(locals).media()).upload(file);
		if (!result.ok) return fail(400, { error: result.error });
		redirect(303, `${resolve('/media')}?uploaded=${encodeURIComponent(result.url!)}`);
	},

	/** FR-906: admins only, checked here on the server, not just by hiding the link. */
	remove: async ({ request, locals }) => {
		if (!locals.user || !can(locals.user.role, 'settings')) error(403, 'Only admins can remove files');
		const form = await request.formData();
		const name = String(form.get('file') ?? '');
		const result = await (await getStore(locals).media()).remove(name, form.get('confirm') === 'yes');
		if (!result.ok) return fail(400, { error: result.error });
		redirect(303, `${resolve('/media')}?removed=${encodeURIComponent(name)}`);
	}
};
