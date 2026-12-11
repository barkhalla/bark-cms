// Feature 024: pages in several languages. Shared by the server and the browser.
// A translated page is edited as one form with a group per language:
// `en.HERO`, `de.HERO`, so reading, checking and saving work as for any group.
import type { Field, I18n } from './server/cms/config.ts';
import type { Values } from './structures.ts';

export interface Locale {
	code: string;
	/** the language's name in itself: English, Deutsch, Français */
	label: string;
}

/** "de" → "Deutsch"; an unknown code stays as it is, in capitals. */
export function languageName(code: string): string {
	try {
		const name = new Intl.DisplayNames([code], { type: 'language' }).of(code);
		if (name && name !== code) return name[0].toLocaleUpperCase(code) + name.slice(1);
	} catch {
		// not a code Intl knows
	}
	return code.toUpperCase();
}

export const localesOf = (i18n: I18n): Locale[] => i18n.locales.map((code) => ({ code, label: languageName(code) }));

/** Is this a value someone wrote? */
const filled = (v: unknown): boolean =>
	Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : v !== undefined && v !== null && typeof v !== 'boolean';

/** The fields of one language: the shared ones (`translate: false`) only in the default language. */
export function fieldsFor(fields: Field[], locale: string, i18n: I18n): Field[] {
	if (locale === i18n.default) return fields;
	return fields
		.filter((f) => f.translate !== false)
		.map((f) => (f.type === 'object' ? { ...f, fields: fieldsFor(f.fields ?? [], locale, i18n) } : f));
}

/** The form's fields: one group per language. */
export function localizedFields(fields: Field[], i18n: I18n): Field[] {
	return i18n.locales.map((code) => ({
		name: code,
		label: languageName(code),
		type: 'object' as const,
		required: false,
		fields: fieldsFor(fields, code, i18n)
	}));
}

/** Copy the shared values (`translate: false`) of the default language into another one, in place. */
export function copyShared(fields: Field[], from: Record<string, unknown>, to: Record<string, unknown>) {
	for (const f of fields) {
		if (f.translate === false) {
			if (from[f.name] === undefined) delete to[f.name];
			else to[f.name] = structuredClone(from[f.name]);
		} else if (f.type === 'object') {
			const a = from[f.name];
			if (a && typeof a === 'object' && !Array.isArray(a)) {
				const b = to[f.name] && typeof to[f.name] === 'object' ? (to[f.name] as Record<string, unknown>) : (to[f.name] = {});
				copyShared(f.fields ?? [], a as Record<string, unknown>, b as Record<string, unknown>);
			}
		}
	}
}

/**
 * The fields written in the default language and empty in another, as form
 * paths ("de.EXPERIENCE.DELOITTE.POSITION"). Groups are looked into; a list
 * counts as one value.
 */
export function missing(fields: Field[], values: Values, i18n: I18n): string[] {
	const source = (values[i18n.default] as Values) ?? {};
	return i18n.locales
		.filter((l) => l !== i18n.default)
		.flatMap((l) => missingIn(fields, source, (values[l] as Values) ?? {}, `${l}.`));
}

function missingIn(fields: Field[], source: Values, target: Values, at: string): string[] {
	return fields.flatMap((f) => {
		if (f.translate === false) return [];
		if (f.type === 'object') return missingIn(f.fields ?? [], (source[f.name] as Values) ?? {}, (target[f.name] as Values) ?? {}, `${at}${f.name}.`);
		return filled(source[f.name]) && !filled(target[f.name]) ? [at + f.name] : [];
	});
}

/** Count of missing values per language. */
export function missingCount(paths: string[]): Record<string, number> {
	const out: Record<string, number> = {};
	for (const p of paths) {
		const l = p.slice(0, p.indexOf('.'));
		out[l] = (out[l] ?? 0) + 1;
	}
	return out;
}

/** Text-like fields shown in a row, in the order of the page. Groups give their path of labels. */
export function leaves(fields: Field[], at = '', trail: string[] = []): { field: Field; path: string; trail: string[] }[] {
	return fields.flatMap((f) =>
		f.type === 'object' ? leaves(f.fields ?? [], `${at}${f.name}.`, [...trail, f.label]) : [{ field: f, path: at + f.name, trail }]
	);
}

/** The value at a dotted path of groups ("EXPERIENCE.DELOITTE.POSITION"). */
export function valueAt(values: Values, path: string): unknown {
	return path.split('.').reduce<unknown>((v, k) => (v && typeof v === 'object' ? (v as Values)[k] : undefined), values);
}

/** "Copy from English": the default language's value into another, in place. `path` is "de.HERO". */
export function copyFromSource(values: Values, path: string, source: string) {
	const rest = path.slice(path.indexOf('.') + 1);
	const value = valueAt(values, `${source}.${rest}`);
	const parts = path.split('.');
	let at = values;
	for (const k of parts.slice(0, -1)) at = (at[k] && typeof at[k] === 'object' ? at[k] : (at[k] = {})) as Values;
	at[parts.at(-1)!] = structuredClone(value ?? '') as Values[string];
}
