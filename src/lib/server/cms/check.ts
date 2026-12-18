import { altOf, srcOf } from '../../images.ts';
import { hasLimit, measure } from '../../limits.ts';
import { markdownNotes } from './accessibility';
import { allFields, ConfigError, DATETIME_VALUE, inLocale, loadConfig, type Field } from './config';
import { joinPath, type Files } from './files';
import { entryFiles, hasBody, parseEntry } from './entries';
import { parse as parseText, roundTrip } from '../../richtext/markdown';
import { MediaLibrary } from './media';
import { parsePage } from './store';
import { rulesView } from '../../rules.ts';
import { toValues, type Item } from '../../structures.ts';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * `bark check` (feature 005): validate the config and every entry, the way
 * the editor forms would, and report every problem with its file.
 * Feature 022: single pages too, and the fields inside groups, items and sections.
 */
export async function checkContent(files: Files, options: { strict?: boolean } = {}) {
	const errors: string[] = [];
	const notes: string[] = [];
	// Feature 057: notes about accessibility, errors with --strict or check: { accessibility: error }
	const access: string[] = [];
	let config;
	try {
		config = await loadConfig(files);
	} catch (e) {
		if (e instanceof ConfigError) return { collections: 0, entries: 0, errors: [`bark.config.yml: ${e.message}`], notes };
		throw e;
	}

	// Feature 009: image paths under the media URL must point to a file
	const media = config.media ? new MediaLibrary(files, { ...config, media: config.media }) : undefined;
	const mediaFiles = new Set((await media?.listed())?.map((f) => f.path));

	// Feature 019: the slugs of every collection a reference points to
	const everyField = config.collections.flatMap((c) => allFields([...c.fields, ...(c.pages ?? []).flatMap((p) => p.fields)]));
	const slugs = new Map<string, Set<string>>();
	for (const target of new Set(everyField.map((f) => f.collection).filter(Boolean))) {
		const collection = config.collections.find((c) => c.name === target)!;
		slugs.set(target!, new Set((await entryFiles(files, collection)).map((f) => f.slug)));
	}

	function checkFields(fields: Field[], data: Record<string, unknown>, body: string | undefined, where: string, label = '') {
		for (const field of fields) {
			const name = `${label}${field.label}`;
			const stored = field.type === 'markdown' && body !== undefined ? body : data[field.name];
			// Feature 057: a picture stored as { src, alt } is checked by its path
			const value = field.type === 'image' && isObject(stored) ? srcOf(stored) : stored;
			const empty = value == null || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && !value.length);
			if (field.required && empty) errors.push(`${where}: ${name} is required`);
			else if (empty) continue;
			// Feature 055: a hard limit is an error, a suggested one a note
			if ((field.type === 'string' || field.type === 'text') && typeof value === 'string' && hasLimit(field)) {
				const { n, over, missing } = measure(field, value);
				const list = field.hardLimit ? errors : notes;
				if (over) list.push(`${where}: ${name}: ${n} characters, ${field.hardLimit ? `at most ${field.maxLength}` : `${field.maxLength} suggested`}`);
				else if (missing) list.push(`${where}: ${name}: ${n} characters, at least ${field.minLength}`);
			}
			// Feature 057
			if (field.type === 'image' && field.alt && altOf(stored) === undefined) access.push(`${where}: ${name} has no alternative text`);
			if (field.type === 'markdown' && typeof value === 'string') {
				for (const { line, note } of markdownNotes(value)) access.push(`${where}: ${name}: ${note} (line ${line})`);
			}
			// Feature 031: what the formatted editor can't show as formatting
			if (field.type === 'markdown' && field.editor !== 'plain' && typeof value === 'string') {
				if (roundTrip(value) !== value) errors.push(`${where}: ${name} would change when saved from the editor; set editor: plain on it`);
				else {
					const read = parseText(value);
					if (read.raw) notes.push(`${where}: ${name} has ${read.raw} part(s) the editor shows as Markdown`);
					// Feature 033: a short text is one paragraph
					if (field.inline && (read.doc.childCount > 1 || read.doc.firstChild?.type.name !== 'paragraph')) {
						notes.push(`${where}: ${name} is short text (inline: true) but has paragraphs, headings or lists`);
					}
				}
			}
			else if (field.type === 'date' && !DATE.test(value instanceof Date ? value.toISOString().slice(0, 10) : String(value))) {
				errors.push(`${where}: ${name} must be a date (YYYY-MM-DD)`);
			} else if (field.type === 'datetime' && !DATETIME_VALUE.test(value instanceof Date ? value.toISOString().slice(0, 19) : String(value))) {
				errors.push(`${where}: ${name} must be a date and time (YYYY-MM-DDTHH:MM)`);
			} else if (field.type === 'color' && !/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(String(value))) {
				errors.push(`${where}: ${name} must be a color like #fae001`);
			} else if (field.type === 'boolean' && typeof value !== 'boolean') {
				errors.push(`${where}: ${name} must be true or false`);
			} else if (field.type === 'number') {
				if (typeof value !== 'number') errors.push(`${where}: ${name} must be a number`);
				else if (field.min !== undefined && value < field.min) errors.push(`${where}: ${name} must be at least ${field.min}`);
				else if (field.max !== undefined && value > field.max) errors.push(`${where}: ${name} must be at most ${field.max}`);
			} else if (field.type === 'object') {
				if (!isObject(value)) errors.push(`${where}: ${name} must be a set of fields`);
				else checkFields(field.fields ?? [], value, undefined, where, `${name} · `);
			} else if (field.type === 'list') {
				if (!Array.isArray(value)) {
					errors.push(`${where}: ${name} must be a list`);
					continue;
				}
				// Feature 026
				if (field.min !== undefined && value.length < field.min) errors.push(`${where}: ${name} needs at least ${field.min}`);
				if (field.max !== undefined && value.length > field.max) errors.push(`${where}: ${name} can have at most ${field.max}`);
				if (field.single) {
					const child = field.fields![0];
					value.forEach((v, i) => checkFields([{ ...child, label: `${name} ${i + 1}` }], { [child.name]: v }, undefined, where));
					continue;
				}
				// Feature 061: a rule the ones above always come before
				if (field.rules) {
					const items = toValues([field], { [field.name]: value })[field.name] as Item[];
					for (const row of rulesView(field, items).rows) {
						if (row.never) notes.push(`${where}: ${name} ${row.n} never applies: the ones above always come first`);
					}
				}
				value.forEach((item, i) => {
					const at = `${name} ${i + 1}`;
					if (!isObject(item)) return errors.push(`${where}: ${at} must be a set of fields`);
					if (!field.types) return checkFields(field.fields ?? [], item, undefined, where, `${at} · `);
					const type = field.types.find((t) => t.name === item.type);
					if (!type) return errors.push(`${where}: ${at} has an unknown type "${item.type ?? ''}"`);
					checkFields(type.fields, item, undefined, where, `${at} · `);
				});
			} else if (field.type === 'select' || field.type === 'reference') {
				// Features 008, 019
				const values = Array.isArray(value) ? value : [value];
				const known =
					field.type === 'reference'
						? (v: string) => slugs.get(field.collection!)!.has(v)
						: (v: string) => !!field.options?.includes(v);
				const what = field.type === 'reference' ? `the ${field.collectionLabel} entries` : 'the options';
				if (field.multiple && !Array.isArray(value)) {
					errors.push(`${where}: ${name} must be a list`);
				} else if (!field.multiple && Array.isArray(value)) {
					errors.push(`${where}: ${name} must be a single value, not a list`);
				}
				for (const v of values.filter((v) => !known(String(v)))) {
					errors.push(`${where}: ${name} "${v}" is not one of ${what}`);
				}
			} else if ((field.type === 'image' || field.type === 'file') && media?.owns(String(value))) {
				const file = media.fileOf(String(value));
				if (!file || !mediaFiles.has(media.pathOf(file))) {
					errors.push(`${where}: ${name} ${value} is not in the media folder`);
				}
			}
		}
	}

	let entries = 0;
	for (const collection of config.collections) {
		// Feature 024: a translated page is a file per language
		for (const page of (collection.pages ?? []).flatMap((p) => (p.localized ? (config.i18n?.locales ?? []).map((l) => ({ ...p, file: inLocale(p.file, l) })) : [p]))) {
			const file = await files.read(page.file);
			if (!file) continue; // created on first save
			entries++;
			const where = joinPath(page.file);
			let parsed;
			try {
				parsed = parsePage(page, file.text);
			} catch (e) {
				errors.push(`${where}: ${(e as Error).message.replace(`${page.file} `, '')}`);
				continue;
			}
			checkFields(page.fields, parsed.data, page.file.endsWith('.md') ? parsed.body : undefined, where);
		}
		if (collection.kind === 'files') continue;
		const all = await entryFiles(files, collection);
		// Feature 059: an entry not written yet in a language is a note, never an error
		const loc = collection.localized;
		if (loc) {
			for (const slug of new Set(all.map((f) => f.slug))) {
				const lacking = loc.locales.filter((l) => !all.some((f) => f.slug === slug && f.locale === l));
				if (lacking.length) notes.push(`${collection.name}/${slug}: not written in ${lacking.join(', ')} yet`);
			}
		}
		for (const file of all) {
			entries++;
			const where = joinPath(file.path);
			let data, body;
			try {
				({ data, body } = parseEntry(collection, file.text));
			} catch (e) {
				errors.push(hasBody(collection) ? `${where}: unreadable frontmatter (${(e as Error).message})` : `${where}: ${(e as Error).message}`);
				continue;
			}
			checkFields(collection.fields, data, hasBody(collection) ? body : undefined, where);
		}
	}
	(options.strict || config.accessibility === 'error' ? errors : notes).push(...access);
	return { collections: config.collections.length, entries, errors, notes };
}
