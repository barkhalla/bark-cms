import { error, fail, redirect } from '@sveltejs/kit';
import { formToUploads, formToValues } from '#lib/server/cms/index.ts';
import { getStore, mediaInfo } from '#lib/server/store.ts';
import type { Actions, PageServerLoad } from './$types';
import { resolve } from '$app/paths';

export const load: PageServerLoad = async ({ params, locals }) => {
	const store = getStore(locals);
	const collection = await store.collection(params.collection);
	if (!collection) error(404, 'Collection not found');
	// Feature 019: reference fields list the entries they can point to
	return { collection: await store.withChoices(collection), media: await mediaInfo(store) };
};

export const actions: Actions = {
	default: async ({ params, request, locals }) => {
		const store = getStore(locals);
		const collection = await store.collection(params.collection);
		if (!collection) error(404, 'Collection not found');

		const form = await request.formData();
		const values = formToValues(collection, form);
		const result = await store.create(collection.name, values, formToUploads(collection, form));
		if (!result.ok) return fail(400, { values, errors: result.errors });

		redirect(303, resolve('/[collection]/[slug]?saved=1', { collection: collection.name, slug: result.slug }));
	}
};
