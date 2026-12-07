import { error, fail, redirect } from '@sveltejs/kit';
import { formToValues } from '#lib/server/cms/index.ts';
import { getStore } from '#lib/server/store.ts';
import type { Actions, PageServerLoad } from './$types';
import { resolve } from '$app/paths';

export const load: PageServerLoad = async ({ params, locals }) => {
	const collection = await getStore(locals).collection(params.collection);
	if (!collection) error(404, 'Collection not found');
	return { collection };
};

export const actions: Actions = {
	default: async ({ params, request, locals }) => {
		const store = getStore(locals);
		const collection = await store.collection(params.collection);
		if (!collection) error(404, 'Collection not found');

		const values = formToValues(collection, await request.formData());
		const result = await store.create(collection.name, values);
		if (!result.ok) return fail(400, { values, errors: result.errors });

		redirect(303, resolve('/[collection]/[slug]?saved=1', { collection: collection.name, slug: result.slug }));
	}
};
