import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig, type Collection, type Config, type Field } from './config';
import { parseMarkdown, serializeMarkdown, type Frontmatter } from './frontmatter';
import { isSafeSlug, slugify } from './slug';

export interface EntrySummary {
	slug: string;
	title: string;
	date?: string;
	error?: string;
}

export interface Entry {
	slug: string;
	title: string;
	data: Frontmatter;
	body: string;
}

/** Raw values as they come from a form: strings for text-like fields, booleans for checkboxes. */
export type FieldValues = Record<string, string | boolean>;

export type SaveResult =
	| { ok: true; slug: string }
	| { ok: false; errors: Record<string, string> };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * All content access goes through here. Framework-free on purpose (see plan.md),
 * so Cucumber can test it directly.
 */
export class ContentStore {
	constructor(readonly root: string) {}

	config(): Config {
		return loadConfig(this.root);
	}

	collection(name: string): Collection | undefined {
		return this.config().collections.find((c) => c.name === name);
	}

	/** FR-003: newest first if there is a date field, otherwise A–Z by title. */
	list(collectionName: string): EntrySummary[] {
		const collection = this.require(collectionName);
		const dir = join(this.root, collection.folder);
		if (!existsSync(dir)) return [];

		const dateField = collection.fields.find((f) => f.type === 'date');
		const entries = readdirSync(dir)
			.filter((file) => file.endsWith('.md'))
			.map((file): EntrySummary => {
				const slug = file.slice(0, -3);
				try {
					const { data } = parseMarkdown(readFileSync(join(dir, file), 'utf8'));
					const date = dateField ? data[dateField.name] : undefined;
					return {
						slug,
						title: titleOf(collection, data, slug),
						date: typeof date === 'string' ? date : undefined
					};
				} catch (e) {
					return { slug, title: slug, error: (e as Error).message };
				}
			});

		return entries.sort((a, b) =>
			dateField
				? (b.date ?? '').localeCompare(a.date ?? '') || a.title.localeCompare(b.title)
				: a.title.localeCompare(b.title)
		);
	}

	/** Returns null for unknown or unsafe slugs (FR-011). */
	get(collectionName: string, slug: string): Entry | null {
		const collection = this.require(collectionName);
		if (!isSafeSlug(slug)) return null;
		const path = this.pathOf(collection, slug);
		if (!existsSync(path)) return null;
		const { data, body } = parseMarkdown(readFileSync(path, 'utf8'));
		return { slug, title: titleOf(collection, data, slug), data, body };
	}

	create(collectionName: string, values: FieldValues): SaveResult {
		const collection = this.require(collectionName);
		const result = applyValues(collection, {}, '', values);
		if (!result.ok) return result;

		mkdirSync(join(this.root, collection.folder), { recursive: true });

		// FR-006: never overwrite, append -2, -3, …
		const base = slugify(titleOf(collection, result.data, ''));
		let slug = base;
		for (let n = 2; existsSync(this.pathOf(collection, slug)); n++) slug = `${base}-${n}`;

		writeFileSync(this.pathOf(collection, slug), serializeMarkdown(result.data, result.body), {
			flag: 'wx' // fail instead of overwriting, even in a race
		});
		return { ok: true, slug };
	}

	/** FR-008/009: merge into the existing file, keep its name and unknown keys. */
	update(collectionName: string, slug: string, values: FieldValues): SaveResult {
		const collection = this.require(collectionName);
		const existing = this.get(collectionName, slug);
		if (!existing) return { ok: false, errors: { _: 'Entry not found' } };

		const result = applyValues(collection, existing.data, existing.body, values);
		if (!result.ok) return result;

		writeFileSync(this.pathOf(collection, slug), serializeMarkdown(result.data, result.body));
		return { ok: true, slug };
	}

	remove(collectionName: string, slug: string): boolean {
		const collection = this.require(collectionName);
		if (!isSafeSlug(slug)) return false;
		const path = this.pathOf(collection, slug);
		if (!existsSync(path)) return false;
		rmSync(path);
		return true;
	}

	private require(name: string): Collection {
		const collection = this.collection(name);
		if (!collection) throw new NotFoundError(`Unknown collection "${name}"`);
		return collection;
	}

	private pathOf(collection: Collection, slug: string): string {
		return join(this.root, collection.folder, `${slug}.md`);
	}
}

export class NotFoundError extends Error {}

export function titleField(collection: Collection): Field | undefined {
	return (
		collection.fields.find((f) => f.name === 'title') ??
		collection.fields.find((f) => f.type === 'string')
	);
}

function titleOf(collection: Collection, data: Frontmatter, fallback: string): string {
	const field = titleField(collection);
	const value = field ? data[field.name] : undefined;
	return typeof value === 'string' && value.trim() ? value : fallback;
}

/**
 * Validate the submitted values and merge them into a copy of the existing
 * frontmatter. Keys that are not in the config are never touched.
 */
function applyValues(
	collection: Collection,
	existing: Frontmatter,
	existingBody: string,
	values: FieldValues
):
	| { ok: true; data: Frontmatter; body: string }
	| { ok: false; errors: Record<string, string> } {
	const data: Frontmatter = { ...existing };
	let body = existingBody;
	const errors: Record<string, string> = {};

	for (const field of collection.fields) {
		if (!(field.name in values)) continue; // not submitted → leave as is
		const raw = values[field.name];

		if (field.type === 'boolean') {
			data[field.name] = raw === true || raw === 'true' || raw === 'on';
			continue;
		}

		const value = String(raw).replace(/\r\n/g, '\n');
		const empty = value.trim() === '';

		if (field.type === 'markdown') {
			body = value;
		} else if (empty) {
			delete data[field.name];
		} else if (field.type === 'date' && !DATE.test(value.trim())) {
			errors[field.name] = `${field.label} must be a date (YYYY-MM-DD)`;
		} else {
			data[field.name] = field.type === 'string' ? value.trim() : value;
		}
	}

	for (const field of collection.fields) {
		if (!field.required || errors[field.name]) continue;
		const missing =
			field.type === 'markdown' ? body.trim() === '' : String(data[field.name] ?? '').trim() === '';
		if (missing) errors[field.name] = `${field.label} is required`;
	}

	return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data, body };
}
