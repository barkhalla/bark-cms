import { loadConfig, type Collection, type Config, type Field } from './config';
import { ConflictError, joinPath, type Files } from './files';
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
	/** Version of the file when it was read (FR-206). */
	sha: string;
}

/** Raw values as they come from a form: strings for text-like fields, booleans for checkboxes. */
export type FieldValues = Record<string, string | boolean>;

export type SaveResult =
	| { ok: true; slug: string }
	| { ok: false; errors: Record<string, string> };

export const ENTRY_CONFLICT =
	'This entry was changed by someone else — reload to see the latest version';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * All content access goes through here. Framework-free on purpose (see plan.md),
 * so Cucumber can test it directly. Storage is whatever `Files` it gets:
 * the local disk or a GitHub repository.
 */
export class ContentStore {
	private cached?: Promise<Config>;

	constructor(readonly files: Files) {}

	/** Loaded once per store; a store lives for one request. */
	config(): Promise<Config> {
		this.cached ??= loadConfig(this.files);
		return this.cached;
	}

	async collection(name: string): Promise<Collection | undefined> {
		return (await this.config()).collections.find((c) => c.name === name);
	}

	/** FR-003: newest first if there is a date field, otherwise A–Z by title. */
	async list(collectionName: string): Promise<EntrySummary[]> {
		const collection = await this.require(collectionName);
		const dateField = collection.fields.find((f) => f.type === 'date');

		const entries = (await this.files.readDir(collection.folder))
			.filter((file) => file.path.endsWith('.md'))
			.map((file): EntrySummary => {
				const slug = file.path.split('/').pop()!.slice(0, -3);
				try {
					const { data } = parseMarkdown(file.text);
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
	async get(collectionName: string, slug: string): Promise<Entry | null> {
		const collection = await this.require(collectionName);
		if (!isSafeSlug(slug)) return null;
		const file = await this.files.read(pathOf(collection, slug));
		if (!file) return null;
		const { data, body } = parseMarkdown(file.text);
		return { slug, title: titleOf(collection, data, slug), data, body, sha: file.sha };
	}

	async create(collectionName: string, values: FieldValues): Promise<SaveResult> {
		const collection = await this.require(collectionName);
		const result = applyValues(collection, {}, '', values);
		if (!result.ok) return result;

		// FR-006: never overwrite, append -2, -3, …
		const taken = new Set(
			(await this.files.readDir(collection.folder)).map((f) => f.path.split('/').pop())
		);
		const base = slugify(titleOf(collection, result.data, ''));
		let slug = base;
		for (let n = 2; taken.has(`${slug}.md`); n++) slug = `${base}-${n}`;

		const path = pathOf(collection, slug);
		try {
			await this.files.commit(
				[{ path, text: serializeMarkdown(result.data, result.body) }],
				`Create ${path}`,
				{ [path]: null } // fail instead of overwriting, even in a race
			);
		} catch (e) {
			if (e instanceof ConflictError) return { ok: false, errors: { _: ENTRY_CONFLICT } };
			throw e;
		}
		return { ok: true, slug };
	}

	/**
	 * FR-008/009: merge into the existing file, keep its name and unknown keys.
	 * FR-206: `sha` is the version the editor loaded; a newer file wins.
	 */
	async update(
		collectionName: string,
		slug: string,
		values: FieldValues,
		sha?: string
	): Promise<SaveResult> {
		const collection = await this.require(collectionName);
		const existing = await this.get(collectionName, slug);
		if (!existing) return { ok: false, errors: { _: 'Entry not found' } };
		if (sha && sha !== existing.sha) return { ok: false, errors: { _: ENTRY_CONFLICT } };

		const result = applyValues(collection, existing.data, existing.body, values);
		if (!result.ok) return result;

		const path = pathOf(collection, slug);
		try {
			await this.files.commit(
				[{ path, text: serializeMarkdown(result.data, result.body) }],
				`Update ${path}`,
				{ [path]: sha ?? existing.sha }
			);
		} catch (e) {
			if (e instanceof ConflictError) return { ok: false, errors: { _: ENTRY_CONFLICT } };
			throw e;
		}
		return { ok: true, slug };
	}

	async remove(collectionName: string, slug: string): Promise<boolean> {
		const collection = await this.require(collectionName);
		if (!isSafeSlug(slug)) return false;
		const path = pathOf(collection, slug);
		const file = await this.files.read(path);
		if (!file) return false;
		await this.files.commit([{ path, delete: true }], `Delete ${path}`, { [path]: file.sha });
		return true;
	}

	private async require(name: string): Promise<Collection> {
		const collection = await this.collection(name);
		if (!collection) throw new NotFoundError(`Unknown collection "${name}"`);
		return collection;
	}
}

export class NotFoundError extends Error {}

function pathOf(collection: Collection, slug: string): string {
	return joinPath(collection.folder, `${slug}.md`);
}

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
