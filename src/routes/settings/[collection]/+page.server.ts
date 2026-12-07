import { error } from '@sveltejs/kit';
import { FIELD_TYPES, type FieldType } from '#lib/server/cms/index.ts';
import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url }) => {
	const collection = getStore().collection(params.collection);
	if (!collection) error(404, 'Collection not found');
	return {
		collection,
		types: FIELD_TYPES,
		version: getSchemaEditor().version(),
		saved: url.searchParams.has('saved')
	};
};

const type = (value: string | undefined) =>
	FIELD_TYPES.includes(value as FieldType) ? (value as FieldType) : undefined;

export const actions: Actions = {
	updateCollection: async ({ params, request }) => {
		const { get, opts } = await readForm(request);
		const result = getSchemaEditor().updateCollection(
			params.collection,
			{ label: get('label'), folder: get('folder') },
			opts
		);
		return finish(result, `/settings/${params.collection}?saved=1`, 'updateCollection');
	},

	removeCollection: async ({ params, request }) => {
		const { opts } = await readForm(request);
		const result = getSchemaEditor().removeCollection(params.collection, opts);
		return finish(result, `/settings?removed=${params.collection}`, 'removeCollection');
	},

	addField: async ({ params, request }) => {
		const { get, form, opts } = await readForm(request);
		const result = getSchemaEditor().addField(
			params.collection,
			{
				label: get('label'),
				name: get('name'),
				type: type(get('type')),
				required: form.has('required')
			},
			opts
		);
		return finish(result, `/settings/${params.collection}?saved=1`, 'addField');
	},

	updateField: async ({ params, request }) => {
		const { get, form, opts } = await readForm(request);
		const result = getSchemaEditor().updateField(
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
		return finish(result, `/settings/${params.collection}?saved=1`, `field:${get('field')}`);
	},

	moveField: async ({ params, request }) => {
		const { get, opts } = await readForm(request);
		const result = getSchemaEditor().moveField(
			params.collection,
			get('field') ?? '',
			get('direction') === 'up' ? 'up' : 'down',
			opts
		);
		return finish(result, `/settings/${params.collection}`, `field:${get('field')}`);
	},

	removeField: async ({ params, request }) => {
		const { get, opts } = await readForm(request);
		const result = getSchemaEditor().removeField(params.collection, get('field') ?? '', opts);
		return finish(result, `/settings/${params.collection}?saved=1`, `field:${get('field')}`);
	}
};
