// Feature 022: forms with groups, repeating items and sections, read and checked on the server.
import { altOf, srcOf } from '../../images.ts';
import { measure } from '../../limits.ts';
import { fieldsOfItem, KEY, readForm, type Item, type Value, type Values } from '../../structures.ts';
import { translator, type T } from '../../ui/index.ts';

export { readForm };
import type { Field } from './config';

/** The file input of an image or file field is named after the field plus this (feature 009). */
export const UPLOAD_SUFFIX = '__upload';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Files chosen in image and file fields, by input path. An empty file input sends a 0-byte file: ignored. */
export function readUploads(fields: Field[], form: FormData, values: Values, prefix = ''): Record<string, File> {
	const uploads: Record<string, File> = {};
	for (const f of fields) {
		const name = prefix + f.name;
		if (f.type === 'image' || f.type === 'file') {
			const file = form.get(name + UPLOAD_SUFFIX);
			if (file instanceof File && file.size > 0) uploads[name] = file;
		} else if (f.type === 'object') {
			Object.assign(uploads, readUploads(f.fields ?? [], form, (values[f.name] as Values) ?? {}, `${name}.`));
		} else if (f.type === 'list') {
			for (const item of (values[f.name] as Item[]) ?? []) {
				Object.assign(uploads, readUploads(fieldsOfItem(f, item.type), form, item, `${name}.${item[KEY]}.`));
			}
		}
	}
	return uploads;
}

/** Set a value at an input path ("songs.n1.audio"). */
export function setAt(fields: Field[], values: Values, path: string, value: string): boolean {
	const parts = path.split('.');
	let currentFields = fields;
	let current: Values = values;
	for (let i = 0; i < parts.length; i++) {
		const field = currentFields.find((f) => f.name === parts[i]);
		if (!field) return false;
		if (i === parts.length - 1) {
			// Feature 057: a new picture keeps the text written for it
			const was = current[field.name];
			current[field.name] = field.type === 'image' && field.alt && isObject(was) ? { ...(was as Values), src: value } : value;
			return true;
		}
		if (field.type === 'object') {
			current = (current[field.name] as Values) ?? (current[field.name] = {});
			currentFields = field.fields ?? [];
		} else if (field.type === 'list') {
			const key = parts[++i];
			const item = ((current[field.name] as Item[]) ?? []).find((it) => it[KEY] === key);
			if (!item) return false;
			current = item;
			currentFields = fieldsOfItem(field, item.type);
		} else return false;
	}
	return false;
}

/** Every image and file field with its input path and current value. */
export function fileSlots(fields: Field[], values: Values, prefix = '', label = ''): { path: string; label: string; field: Field; value: string }[] {
	return fields.flatMap((f) => {
		const path = prefix + f.name;
		const here = label + f.label;
		if (f.type === 'image' || f.type === 'file') return [{ path, label: here, field: f, value: srcOf(values[f.name]) }];
		if (f.type === 'object') return fileSlots(f.fields ?? [], (values[f.name] as Values) ?? {}, `${path}.`, `${here} · `);
		if (f.type === 'list') {
			return ((values[f.name] as Item[]) ?? []).flatMap((item, i) =>
				fileSlots(fieldsOfItem(f, item.type), item, `${path}.${item[KEY]}.`, `${here} ${i + 1} · `)
			);
		}
		return [];
	});
}

export interface ApplyOptions {
	/** Single pages stored as JSON or YAML: an emptied text the file already had stays "", so the file changes no more than needed */
	keepEmpty?: boolean;
	/** Feature 029: the errors in the person's interface language (English when not given) */
	t?: T;
}

const english = translator('en');

/**
 * Check the values and merge them into a copy of the stored data. Keys that
 * aren't fields are kept, inside items too. `body`, when given, is the
 * Markdown body that a top-level `markdown` field edits. Errors are keyed by
 * input path and name the field by its labels ("Canciones 2 · Título").
 */
export function applyFields(
	fields: Field[],
	existing: Record<string, unknown>,
	values: Values,
	errors: Record<string, string>,
	options: ApplyOptions = {},
	at = { path: '', label: '' },
	body?: string
): { data: Record<string, unknown>; body?: string } {
	const data: Record<string, unknown> = { ...existing };
	for (const f of fields) {
		if (!(f.name in values)) continue; // not submitted → leave as is
		const here = { path: at.path + f.name, label: at.label + f.label };
		if (errors[here.path]) continue;
		if (f.type === 'markdown' && body !== undefined) {
			body = String(values[f.name]).replace(/\r\n/g, '\n');
			continue;
		}
		applyField(f, data, values[f.name], errors, options, here);
	}
	for (const f of fields) {
		const path = at.path + f.name;
		if (!f.required || errors[path]) continue;
		const v = f.type === 'markdown' && body !== undefined ? body : f.type === 'image' ? srcOf(data[f.name]) : data[f.name];
		const missing = v == null || (Array.isArray(v) ? v.length === 0 : !isObject(v) && String(v).trim() === '');
		if (missing) errors[path] = (options.t ?? english)('error.required', { field: `${at.label}${f.label}` });
	}
	// Feature 057: a required text: a picture needs one, or Decorative
	for (const f of fields) {
		const path = at.path + f.name;
		if (f.alt !== 'required' || errors[path] || !srcOf(data[f.name]) || altOf(data[f.name]) !== undefined) continue;
		errors[path] = (options.t ?? english)('error.altMissing', { field: `${at.label}${f.label}` });
	}
	// Feature 055: a hard limit stops the save; a warning never does
	for (const f of fields) {
		const path = at.path + f.name;
		if (!f.hardLimit || errors[path] || typeof data[f.name] !== 'string') continue;
		const { over, missing } = measure(f, data[f.name] as string);
		const field = `${at.label}${f.label}`;
		const t = options.t ?? english;
		if (over) errors[path] = t('error.tooLong', { field, max: f.maxLength!, n: over });
		else if (missing) errors[path] = t('error.tooShort', { field, min: f.minLength!, n: missing });
	}
	return { data, body };
}

function applyField(
	f: Field,
	data: Record<string, unknown>,
	raw: Value,
	errors: Record<string, string>,
	options: ApplyOptions,
	here: { path: string; label: string }
) {
	const t = options.t ?? english;
	switch (f.type) {
		case 'boolean': {
			const on = raw === true || raw === 'true' || raw === 'on';
			// JSON and YAML pages: an unticked box adds no key the file didn't have
			if (!on && options.keepEmpty && !(f.name in data)) return;
			data[f.name] = on;
			return;
		}
		case 'select':
		case 'reference': {
			const error = applyChoice(f, data, raw, here.label, t);
			if (error) errors[here.path] = error;
			return;
		}
		case 'object': {
			const before = isObject(data[f.name]) ? (data[f.name] as Record<string, unknown>) : {};
			const value = isObject(raw) ? (raw as Values) : {};
			data[f.name] = applyFields(f.fields ?? [], before, value, errors, options, { path: `${here.path}.`, label: `${here.label} · ` }).data;
			return;
		}
		case 'list': {
			const before = Array.isArray(data[f.name]) ? (data[f.name] as unknown[]) : [];
			const items = (Array.isArray(raw) ? raw : []) as Item[];
			const count = (n: number) => {
				const one = f.labelSingular ?? t('list.item');
				if (f.min !== undefined && n < f.min) errors[here.path] = t('error.atLeastItems', { field: here.label, n: f.min, one });
				else if (f.max !== undefined && n > f.max) errors[here.path] = t('error.atMostItems', { field: here.label, n: f.max, one });
			};
			if (f.single) {
				// Feature 026: plain values; an emptied one is dropped
				const child = f.fields![0];
				const values = items.flatMap((item, i) => {
					const key = item[KEY];
					const box: Record<string, unknown> = /^\d+$/.test(key) && before[Number(key)] !== undefined ? { [child.name]: before[Number(key)] } : {};
					applyField(child, box, item[child.name] ?? '', errors, options, { path: `${here.path}.${item[KEY]}.${child.name}`, label: `${here.label} ${i + 1}` });
					return box[child.name] === undefined || box[child.name] === '' ? [] : [box[child.name]];
				});
				count(values.length);
				data[f.name] = values;
				return;
			}
			count(items.length);
			data[f.name] = items.map((item, i) => {
				const key = item[KEY];
				const stored = /^\d+$/.test(key) && isObject(before[Number(key)]) ? (before[Number(key)] as Record<string, unknown>) : {};
				const at = { path: `${here.path}.${key}.`, label: `${here.label} ${i + 1} · ` };
				if (!f.types) return applyFields(f.fields ?? [], stored, item, errors, options, at).data;
				const type = String(item.type ?? stored.type ?? '');
				if (!f.types.some((t) => t.name === type)) errors[`${here.path}.${key}`] = t('error.unknownType', { field: `${here.label} ${i + 1}`, type: String(type) });
				const { type: _, ...rest } = applyFields(fieldsOfItem(f, type), stored, item, errors, options, at).data;
				return { type, ...rest };
			});
			return;
		}
	}

	// Feature 057: the picture with its text; no picture, no text
	if (f.type === 'image' && f.alt) {
		const src = srcOf(raw);
		const alt = altOf(raw);
		if (!src) {
			if (options.keepEmpty && data[f.name] !== undefined) data[f.name] = '';
			else delete data[f.name];
		} else data[f.name] = alt === undefined ? { src } : { src, alt };
		return;
	}
	const value = String(raw).replace(/\r\n/g, '\n');
	if (value.trim() === '') {
		if (options.keepEmpty && typeof data[f.name] === 'string') data[f.name] = '';
		else delete data[f.name];
		return;
	}
	if (f.type === 'color') {
		const c = value.trim().toLowerCase();
		if (!/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(c)) errors[here.path] = t('error.color', { field: here.label });
		// an unchanged value keeps how it was written (#FAE001)
		else data[f.name] = typeof data[f.name] === 'string' && (data[f.name] as string).toLowerCase() === c ? data[f.name] : c;
		return;
	}
	if (f.type === 'date' && !DATE.test(value.trim())) {
		errors[here.path] = t('error.date', { field: here.label });
		return;
	}
	// Feature 044: the time as the editor sees it; seconds, the file's separator and offset are kept
	if (f.type === 'datetime') {
		const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(:\d{2})?$/.exec(value.trim());
		if (!m) {
			errors[here.path] = t('error.datetime', { field: here.label });
			return;
		}
		const was = typeof data[f.name] === 'string' ? (data[f.name] as string) : '';
		const old = /^(\d{4}-\d{2}-\d{2})([T ])(\d{2}:\d{2})(:\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(was);
		if (old && old[1] === m[1] && old[3] === m[2] && (!m[3] || m[3] === (old[4] ?? '').slice(0, 3))) return; // unchanged
		data[f.name] = `${m[1]}${old?.[2] ?? 'T'}${m[2]}${m[3] ?? ':00'}${old?.[5] ?? ''}`;
		return;
	}
	if (f.type === 'number') {
		const n = Number(value.trim().replace(',', '.'));
		if (!Number.isFinite(n)) errors[here.path] = t('error.number', { field: here.label });
		else if (f.min !== undefined && n < f.min) errors[here.path] = t('error.min', { field: here.label, n: f.min });
		else if (f.max !== undefined && n > f.max) errors[here.path] = t('error.max', { field: here.label, n: f.max });
		else if (f.step !== undefined && Number.isInteger(f.step) && !Number.isInteger(n)) errors[here.path] = t('error.whole', { field: here.label });
		else data[f.name] = n;
		return;
	}
	// a one-line value never keeps a line break (the title field wraps, but is one line)
	data[f.name] =
		f.type === 'string' ? value.replace(/\s*[\r\n]+\s*/g, ' ').trim() : f.type === 'image' || f.type === 'file' ? value.trim() : value;
}

/**
 * Feature 008: a value must be one of the options, except the value the entry
 * already has (FR-803), so an option removed from the config never loses data.
 * Several values are stored as a list in option order; none removes the key.
 */
function applyChoice(field: Field, data: Record<string, unknown>, raw: Value, label: string, t: T): string | undefined {
	const options = field.options ?? [];
	const refused =
		field.type === 'reference' ? t('error.reference', { field: label, collection: field.collectionLabel ?? '' }) : t('error.option', { field: label });
	const before = data[field.name];
	const kept = new Set((Array.isArray(before) ? before : before == null ? [] : [before]).map(String));
	const allowed = (v: string) => options.includes(v) || kept.has(v);

	if (field.multiple) {
		const chosen = (Array.isArray(raw) ? raw : String(raw).split(',')).map((v) => String(v).trim()).filter(Boolean);
		if (chosen.some((v) => !allowed(v))) return refused;
		const ordered = [...options.filter((o) => chosen.includes(o)), ...chosen.filter((v) => !options.includes(v))];
		if (ordered.length) data[field.name] = [...new Set(ordered)];
		else delete data[field.name];
		return;
	}

	const value = String(Array.isArray(raw) ? (raw[0] ?? '') : raw).trim();
	if (!value) delete data[field.name];
	else if (!allowed(value)) return refused;
	else data[field.name] = options.includes(value) ? value : before; // unchanged unknown value: keep as written
}
