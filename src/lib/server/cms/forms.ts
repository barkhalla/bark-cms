import type { Collection } from './config';
import type { FieldValues, Uploads } from './store';

/** The file input of an image field is named after the field plus this (feature 009). */
export const UPLOAD_SUFFIX = '__upload';

/**
 * Read a submitted form into field values. Shared by the SvelteKit form
 * actions and the Cucumber steps, so tests exercise the same code path.
 * Unchecked checkboxes are not sent by browsers, so booleans are read with has(),
 * and a multiple choice is every ticked box (none ticked → empty list).
 */
export function formToValues(collection: Collection, form: FormData): FieldValues {
	const values: FieldValues = {};
	for (const field of collection.fields) {
		if (field.type === 'boolean') values[field.name] = form.has(field.name);
		else if ((field.type === 'select' || field.type === 'reference') && field.multiple) {
			values[field.name] = form.getAll(field.name).map(String).filter(Boolean);
		} else values[field.name] = String(form.get(field.name) ?? '');
	}
	return values;
}

/** Files chosen in image fields. An empty file input sends a 0-byte file: ignored. */
export function formToUploads(collection: Collection, form: FormData): Uploads {
	const uploads: Uploads = {};
	for (const field of collection.fields) {
		if (field.type !== 'image') continue;
		const file = form.get(field.name + UPLOAD_SUFFIX);
		if (file instanceof File && file.size > 0) uploads[field.name] = file;
	}
	return uploads;
}

/** FR-010: a delete only happens with the confirm checkbox ticked. */
export function isDeleteConfirmed(form: FormData): boolean {
	return form.get('confirm') === 'yes';
}
