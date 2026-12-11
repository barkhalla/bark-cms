import type { Collection, Field } from './config';
import type { FieldValues, Uploads } from './store';
import { readForm, readUploads, UPLOAD_SUFFIX } from './values';
import { applyOp, parseOp } from '../../structures.ts';

export { UPLOAD_SUFFIX };

/**
 * Read a submitted form into field values. Shared by the SvelteKit form
 * actions and the Cucumber steps, so tests exercise the same code path.
 * Feature 022: groups, repeating items and sections are read by input path.
 */
export function formToValues(collection: Collection | { fields: Field[] }, form: FormData): FieldValues {
	return readForm(collection.fields, form);
}

/** Files chosen in image and file fields, by input path ("portrait", "songs.2.audio"). */
export function formToUploads(collection: Collection | { fields: Field[] }, form: FormData): Uploads {
	return readUploads(collection.fields, form, readForm(collection.fields, form));
}

/** FR-010: a delete only happens with the confirm checkbox ticked. */
export function isDeleteConfirmed(form: FormData): boolean {
	return form.get('confirm') === 'yes';
}

/**
 * Feature 022 (FR-2205): without JavaScript, the add, move, copy and remove
 * buttons post the form. The change is applied to what was typed and sent
 * back, not saved. Null when the form was sent by Save.
 */
export function structureOp(fields: Field[], form: FormData): { values: FieldValues; open: Record<string, string> } | null {
	const op = parseOp(String(form.get('__op') ?? ''));
	if (!op) return null;
	const values = readForm(fields, form);
	const key = applyOp(fields, values, op);
	return { values, open: key ? { [op.path]: key } : {} };
}
