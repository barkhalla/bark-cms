import type { Collection } from './config';
import type { FieldValues } from './store';

/**
 * Read a submitted form into field values. Shared by the SvelteKit form
 * actions and the Cucumber steps, so tests exercise the same code path.
 * Unchecked checkboxes are not sent by browsers, so booleans are read with has().
 */
export function formToValues(collection: Collection, form: FormData): FieldValues {
	const values: FieldValues = {};
	for (const field of collection.fields) {
		if (field.type === 'boolean') values[field.name] = form.has(field.name);
		else values[field.name] = String(form.get(field.name) ?? '');
	}
	return values;
}

/** FR-010: a delete only happens with the confirm checkbox ticked. */
export function isDeleteConfirmed(form: FormData): boolean {
	return form.get('confirm') === 'yes';
}
