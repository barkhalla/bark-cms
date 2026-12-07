import { error } from '@sveltejs/kit';
import { FIELD_TYPES, type FieldType } from '#lib/server/cms/index.ts';
import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const collection = await getStore(locals).collection(params.collection);
	if (!collection) error(404, 'Collection not found');
	return {
		collection,
		types: FIELD_TYPES,
		version: await getSchemaEditor(locals).version(),
		saved: url.searchParams.has('saved')
	};
};

const type = (value: string | undefined) =>
	FIELD_TYPES.includes(value as FieldType) ? (value as FieldType) : undefined;

export const actions: Actions = {
	updateCollection: async ({ params, request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).updateCollection(
			params.collection,
			{ label: get('label'), folder: get('folder') },
			opts
		);
		return finish(result, resolve('/settings/[collection]?saved=1', params), 'updateCollection');
	},

	removeCollection: async ({ params, request, locals }) => {
		const { opts } = await readForm(request);
		const result = await getSchemaEditor(locals).removeCollection(params.collection, opts);
		return finish(result, `${resolve('/settings')}?removed=${params.collection}`, 'removeCollection');
	},

	addField: async ({ params, request, locals }) => {
		const { get, form, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).addField(
			params.collection,
			{
				label: get('label'),
				name: get('name'),
				type: type(get('type')),
				required: form.has('required')
			},
			opts
		);
		return finish(result, resolve('/settings/[collection]?saved=1', params), 'addField');
	},

	updateField: async ({ params, request, locals }) => {
		const { get, form, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).updateField(
			params.collection,
			get('field') ?? '',
			{
				label: get('label'),
				name: get('name'),
				type: type(get('type')),
				required: form.has('required')
			},
			opts
		);
		return finish(result, resolve('/settings/[collection]?saved=1', params), `field:${get('field')}`);
	},

	moveField: async ({ params, request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).moveField(
			params.collection,
			get('field') ?? '',
			get('direction') === 'up' ? 'up' : 'down',
			opts
		);
		return finish(result, resolve('/settings/[collection]', params), `field:${get('field')}`);
	},

	removeField: async ({ params, request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).removeField(params.collection, get('field') ?? '', opts);
		return finish(result, resolve('/settings/[collection]?saved=1', params), `field:${get('field')}`);
	}
};
