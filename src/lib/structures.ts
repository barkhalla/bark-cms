// Feature 022: values of forms with groups, repeating items and sections.
// Shared by the server (reading, saving) and the browser (adding, moving).
import type { Field } from './server/cms/config.ts';
import { copyFromSource } from './i18n.ts';

export type Value = string | boolean | string[] | Values | Item[];
export interface Values {
	[key: string]: Value;
}
/** One item of a list. `__key` names its inputs; a section also has its `type`. */
export type Item = Values & { __key: string; type?: string };

export const KEY = '__key';

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The fields of a list's items; for sections, of the item's type. */
export function fieldsOfItem(field: Field, type?: string): Field[] {
	if (field.types) return field.types.find((t) => t.name === type)?.fields ?? [];
	return field.fields ?? [];
}

/** Stored data → form values. `body` is the Markdown body when the file has one. */
export function toValues(fields: Field[], data: Record<string, unknown>, body?: string): Values {
	const out: Values = {};
	for (const f of fields) out[f.name] = toValue(f, f.type === 'markdown' && body !== undefined ? body : data[f.name]);
	return out;
}

function toValue(f: Field, raw: unknown): Value {
	switch (f.type) {
		case 'boolean':
			return raw === true;
		case 'select':
		case 'reference':
			if (f.multiple) return (Array.isArray(raw) ? raw : raw == null ? [] : [raw]).map(String);
			return raw == null ? '' : String(raw);
		case 'object':
			return toValues(f.fields ?? [], isObject(raw) ? raw : {});
		case 'list':
			// Feature 026: a list of plain values is held as items with one field, like any list
			if (f.single) return (Array.isArray(raw) ? raw : []).map((v, i) => ({ [KEY]: String(i), [f.fields![0].name]: toValue(f.fields![0], v) }) as Item);
			return (Array.isArray(raw) ? raw : []).map((item, i) => {
				const obj = isObject(item) ? item : {};
				const type = f.types ? String(obj.type ?? '') : undefined;
				return { [KEY]: String(i), ...(type !== undefined ? { type } : {}), ...toValues(fieldsOfItem(f, type), obj) } as Item;
			});
		case 'date':
			return raw instanceof Date ? raw.toISOString().slice(0, 10) : raw == null ? '' : String(raw);
		case 'datetime':
			return raw instanceof Date ? raw.toISOString().slice(0, 19) : raw == null ? '' : String(raw);
		case 'image': {
			// Feature 057: { src, alt } stays an object; a plain path stays a path
			if (!isObject(raw)) return raw == null ? '' : String(raw);
			const src = raw.src == null ? '' : String(raw.src);
			return typeof raw.alt === 'string' ? { src, alt: raw.alt } : { src };
		}
		default:
			return raw == null ? '' : String(raw);
	}
}

/** The data a new entry or item starts with: every `default`, groups filled in. */
export function defaultData(fields: Field[]): Record<string, unknown> {
	const data: Record<string, unknown> = {};
	for (const f of fields) {
		if (f.type === 'object') data[f.name] = { ...defaultData(f.fields ?? []), ...((f.default as object) ?? {}) };
		else if (f.default !== undefined) data[f.name] = f.default;
	}
	return data;
}

export function defaultValues(fields: Field[]): Values {
	return toValues(fields, defaultData(fields));
}

let counter = 0;
/** A key for an item added in this form; never a number, so it is never taken for a stored item. */
export const newKey = () => `n${Date.now().toString(36)}${(counter++).toString(36)}`;

export function newItem(field: Field, type?: string): Item {
	const fields = fieldsOfItem(field, type);
	return { [KEY]: newKey(), ...(field.types ? { type: type ?? '' } : {}), ...defaultValues(fields) } as Item;
}

/** A copy with new keys all the way down, so its inputs don't share names with the original. */
export function copyItem(field: Field, item: Item): Item {
	const fields = fieldsOfItem(field, item.type);
	const copy = { ...item, [KEY]: newKey() } as Item;
	for (const f of fields) {
		if (f.type === 'list') copy[f.name] = ((item[f.name] as Item[]) ?? []).map((i) => copyItem(f, i));
	}
	return copy;
}

/** "Hiperfoco · Nuevo" from "{{fields.title}} · {{fields.tag}}", or the first text that has a value. */
export function summaryOf(field: Field, item: Item, index: number): string {
	const type = field.types?.find((t) => t.name === item.type);
	const template = type?.summary ?? field.summary;
	const text = (v: Value | undefined) => (typeof v === 'string' ? v.trim() : '');
	if (template) {
		const filled = template.replace(/\{\{\s*fields\.([A-Za-z0-9_-]+)\s*\}\}/g, (_, name) => text(item[name]));
		// drop separators left by empty values: " ·  · x" → "x"
		const cleaned = filled
			.split(/\s+[·|,-]\s+/)
			.map((s) => s.trim())
			.filter(Boolean)
			.join(' · ');
		if (cleaned) return cleaned;
	}
	if (field.single) {
		const v = text(item[field.fields![0].name]);
		if (v) return v;
	}
	for (const f of fieldsOfItem(field, item.type)) {
		if ((f.type === 'string' || f.type === 'text') && text(item[f.name])) return text(item[f.name]);
	}
	const name = type?.label ?? field.labelSingular ?? field.label;
	return `${name[0].toUpperCase()}${name.slice(1)} ${index + 1}`;
}

/** Feature 022 (FR-2205): what a structure button does, written as "add|songs", "up|songs|3"… */
export type Op =
	| { action: 'add'; path: string; type?: string }
	| { action: 'remove' | 'up' | 'down' | 'copy'; path: string; key: string }
	/** Feature 024: "Copy from English": `path` is "de.HERO", `source` the language copied from */
	| { action: 'translate'; path: string; source: string };

export function parseOp(text: string): Op | null {
	const [action, path, arg] = text.split('|');
	if (!path) return null;
	if (action === 'add') return { action, path, ...(arg ? { type: arg } : {}) };
	if (action === 'translate' && arg) return { action, path, source: arg };
	if ((action === 'remove' || action === 'up' || action === 'down' || action === 'copy') && arg) return { action, path, key: arg };
	return null;
}

/** The list a path names ("sections.3.items"), with its field. */
export function findList(fields: Field[], values: Values, path: string): { field: Field; items: Item[]; owner: Values } | null {
	const parts = path.split('.');
	let currentFields = fields;
	let current: Values = values;
	for (let i = 0; i < parts.length; i++) {
		const field = currentFields.find((f) => f.name === parts[i]);
		if (!field) return null;
		if (i === parts.length - 1) {
			if (field.type !== 'list') return null;
			if (!Array.isArray(current[field.name])) current[field.name] = [];
			return { field, items: current[field.name] as Item[], owner: current };
		}
		if (field.type === 'object') {
			current = current[field.name] as Values;
			currentFields = field.fields ?? [];
		} else if (field.type === 'list') {
			const key = parts[++i];
			const item = ((current[field.name] as Item[]) ?? []).find((it) => it[KEY] === key);
			if (!item) return null;
			current = item;
			currentFields = fieldsOfItem(field, item.type);
		} else return null;
	}
	return null;
}

/** Apply a structure button to the values in place. Returns the key of the item to open, if any. */
export function applyOp(fields: Field[], values: Values, op: Op): string | null {
	if (op.action === 'translate') {
		copyFromSource(values, op.path, op.source);
		return null;
	}
	const list = findList(fields, values, op.path);
	if (!list) return null;
	const { field, items } = list;
	if (op.action === 'add') {
		if (field.types && !field.types.some((t) => t.name === op.type)) return null;
		const item = newItem(field, op.type);
		items.push(item);
		return item[KEY];
	}
	const i = items.findIndex((it) => it[KEY] === op.key);
	if (i < 0) return null;
	if (op.action === 'remove') {
		items.splice(i, 1);
		return null;
	}
	if (op.action === 'copy') {
		const copy = copyItem(field, items[i]);
		items.splice(i + 1, 0, copy);
		return copy[KEY];
	}
	const j = op.action === 'up' ? i - 1 : i + 1;
	if (j < 0 || j >= items.length) return op.key;
	[items[i], items[j]] = [items[j], items[i]];
	return op.key;
}

const isKey = (k: string) => /^[A-Za-z0-9]+$/.test(k);

/**
 * A submitted form → values. Inputs are named by path: `seo.title`, and for a
 * list one hidden `songs` input per item (its key, in page order) plus
 * `songs.<key>.title`. Unticked checkboxes are not sent, so booleans use has().
 */
/** Feature 057: the path, the text, and Decorative (an empty text on purpose) */
function readImage(form: FormData, name: string): Values {
	const src = String(form.get(name) ?? '').trim();
	const decorative = form.has(`${name}__decorative`);
	const alt = decorative ? '' : String(form.get(`${name}__alt`) ?? '').replace(/\s+/g, ' ').trim();
	return alt || decorative ? { src, alt } : { src };
}

export function readForm(fields: Field[], form: FormData, prefix = ''): Values {
	const out: Values = {};
	for (const f of fields) {
		const name = prefix + f.name;
		if (f.type === 'boolean') out[f.name] = form.has(name);
		else if ((f.type === 'select' || f.type === 'reference') && f.multiple) out[f.name] = form.getAll(name).map(String).filter(Boolean);
		else if (f.type === 'object') out[f.name] = readForm(f.fields ?? [], form, `${name}.`);
		else if (f.type === 'list') {
			out[f.name] = form
				.getAll(name)
				.map(String)
				.filter(isKey)
				.map((key) => {
					const at = `${name}.${key}.`;
					const type = f.types ? String(form.get(`${at}type`) ?? '') : undefined;
					return { [KEY]: key, ...(type !== undefined ? { type } : {}), ...readForm(fieldsOfItem(f, type), form, at) } as Item;
				});
		} else if (f.type === 'image' && f.alt) out[f.name] = readImage(form, name);
		else out[f.name] = String(form.get(name) ?? '');
	}
	return out;
}

