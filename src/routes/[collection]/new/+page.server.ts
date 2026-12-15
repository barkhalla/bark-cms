import { error, fail, redirect } from '@sveltejs/kit';
import { formToUploads, formToValues, structureOp } from '#lib/server/cms/index.ts';
import { defaultValues } from '#lib/structures.ts';
import { getStore, mediaInfo } from '#lib/server/store.ts';
import { contentLanguageOf, writingFor } from '#lib/server/cms/config.ts';
import { contentLang } from '#lib/direction.ts';
import type { Actions, PageServerLoad } from './$types';
import { resolve } from '$app/paths';

export const load: PageServerLoad = async ({ params, locals }) => {
	const store = getStore(locals);
	const collection = await store.collection(params.collection);
	if (!collection || collection.kind === 'files') error(404, 'Collection not found');
	// Feature 019: reference fields list the entries they can point to
	const withChoices = await store.withChoices(collection);
	// Feature 022: a new entry starts from the defaults
	return { collection: withChoices, media: await mediaInfo(store), values: defaultValues(withChoices.fields), writing: writingFor(await store.config(), `${collection.name}/new`),
		content: contentLang(contentLanguageOf((await store.config()).site))
	};
};

export const actions: Actions = {
	default: async ({ params, request, locals }) => {
		const store = getStore(locals);
		const collection = await store.collection(params.collection);
		if (!collection || collection.kind === 'files') error(404, 'Collection not found');

		const form = await request.formData();
		// Feature 022 (FR-2205): an add, move or remove button, without JavaScript
		const op = structureOp(collection.fields, form);
		if (op) return { values: op.values, open: op.open, errors: {}, pending: true };
		const values = formToValues(collection, form);
		const result = await store.create(collection.name, values, formToUploads(collection, form));
		if (!result.ok) return fail(400, { values, errors: result.errors });

		redirect(303, resolve('/[collection]/[slug]?saved=1', { collection: collection.name, slug: encodeURIComponent(result.slug) }));
	}
};
