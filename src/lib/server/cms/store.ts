import { ConfigError, loadConfig, type Collection, type Config, type Field, type Media } from './config';
import { ConflictError, joinPath, type Change, type Expect, type Files } from './files';
import { MediaLibrary } from './media';
import { parseMarkdown, serializeMarkdown, type Frontmatter } from './frontmatter';
import { isSafeSlug, slugify } from './slug';

export interface EntrySummary {
	slug: string;
	title: string;
	date?: string;
	/** Feature 009: the stored value of the first image field with `preview: true` */
	thumbnail?: string;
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

/**
 * Raw values as they come from a form: strings for text-like fields, booleans
 * for checkboxes, lists for multiple choices (feature 008).
 */
export type FieldValues = Record<string, string | boolean | string[]>;

/** Files chosen in the form's image fields, by field name (feature 009). */
export type Uploads = Record<string, File>;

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

	/**
	 * Feature 019: the collection with each reference field's choices filled
	 * in: `options` the slugs and `labels` their titles, A–Z by title. Other
	 * collections are read once each, only when a field points to them.
	 */
	async withChoices(collection: Collection): Promise<Collection> {
		if (!collection.fields.some((f) => f.type === 'reference')) return collection;
		const read = new Map<string, Promise<EntrySummary[]>>();
		const fields = await Promise.all(
			collection.fields.map(async (field) => {
				if (field.type !== 'reference') return field;
				const target = field.collection!;
				if (!read.has(target)) read.set(target, this.list(target));
				const entries = (await read.get(target)!)
					.filter((e) => !e.error)
					.sort((a, b) => a.title.localeCompare(b.title));
				return {
					...field,
					options: entries.map((e) => e.slug),
					labels: Object.fromEntries(entries.map((e) => [e.slug, e.title]))
				};
			})
		);
		return { ...collection, fields };
	}

	/** The media folder (feature 009). */
	async media(): Promise<MediaLibrary> {
		const config = await this.config();
		if (!config.media) throw new ConfigError('Set the media folder in Settings first (media: folder and url)');
		return new MediaLibrary(this.files, config as Config & { media: Media });
	}

	/** FR-003: newest first if there is a date field, otherwise A–Z by title. */
	async list(collectionName: string): Promise<EntrySummary[]> {
		const collection = await this.require(collectionName);
		const dateField = collection.fields.find((f) => f.type === 'date');
		const previewField = collection.fields.find((f) => f.type === 'image' && f.preview);

		const entries = (await this.files.readDir(collection.folder))
			.filter((file) => file.path.endsWith('.md'))
			.map((file): EntrySummary => {
				const slug = file.path.split('/').pop()!.slice(0, -3);
				try {
					const { data } = parseMarkdown(file.text);
					const date = dateField ? data[dateField.name] : undefined;
					const thumbnail = previewField ? data[previewField.name] : undefined;
					return {
						slug,
						title: titleOf(collection, data, slug),
						date: typeof date === 'string' ? date : undefined,
						...(typeof thumbnail === 'string' && thumbnail ? { thumbnail } : {})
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

	async create(collectionName: string, values: FieldValues, uploads: Uploads = {}): Promise<SaveResult> {
		const collection = await this.withChoices(await this.require(collectionName));
		const media = await this.images(collection, values, uploads, {});
		const result = applyValues(collection, {}, '', media.values, media.errors);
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
				[...media.changes, { path, text: serializeMarkdown(result.data, result.body) }],
				`Create ${path}`,
				{ ...media.expect, [path]: null } // fail instead of overwriting, even in a race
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
		sha?: string,
		uploads: Uploads = {}
	): Promise<SaveResult> {
		const collection = await this.withChoices(await this.require(collectionName));
		const existing = await this.get(collectionName, slug);
		if (!existing) return { ok: false, errors: { _: 'Entry not found' } };
		if (sha && sha !== existing.sha) return { ok: false, errors: { _: ENTRY_CONFLICT } };

		const media = await this.images(collection, values, uploads, existing.data);
		const result = applyValues(collection, existing.data, existing.body, media.values, media.errors);
		if (!result.ok) return result;

		const path = pathOf(collection, slug);
		try {
			await this.files.commit(
				[...media.changes, { path, text: serializeMarkdown(result.data, result.body) }],
				`Update ${path}`,
				{ ...media.expect, [path]: sha ?? existing.sha }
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

	/**
	 * Feature 009: turn uploads into media files that go into the entry's commit,
	 * and check that paths under the media URL point to existing files.
	 */
	private async images(collection: Collection, values: FieldValues, uploads: Uploads, existing: Frontmatter) {
		const changes: Change[] = [];
		const expect: Expect = {};
		const errors: Record<string, string> = {};
		const out: FieldValues = { ...values };
		const fields = collection.fields.filter((f) => f.type === 'image');
		if (!fields.length) return { values: out, changes, expect, errors };

		const media = await this.media();
		const listed = await media.listed();
		for (const field of fields) {
			const file = uploads[field.name];
			if (file && file.size > 0) {
				const prepared = await media.prepare(field.label, file, listed);
				if (!prepared.ok) {
					errors[field.name] = prepared.error;
					continue;
				}
				out[field.name] = prepared.url;
				if (prepared.change) {
					changes.push(prepared.change);
					expect[prepared.path] = null; // never overwrite another upload
					listed.push({ path: prepared.path, sha: '', size: file.size });
				}
				continue;
			}
			const value = String(values[field.name] ?? '').trim();
			if (!value || !media.owns(value) || value === existing[field.name]) continue;
			const name = media.fileOf(value);
			if (!name || !listed.some((f) => f.path === media.pathOf(name))) {
				errors[field.name] = `${field.label}: ${value} is not in the media folder`;
			}
		}
		return { values: out, changes, expect, errors };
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
	values: FieldValues,
	known: Record<string, string> = {}
):
	| { ok: true; data: Frontmatter; body: string }
	| { ok: false; errors: Record<string, string> } {
	const data: Frontmatter = { ...existing };
	let body = existingBody;
	const errors: Record<string, string> = { ...known };

	for (const field of collection.fields) {
		if (!(field.name in values) || errors[field.name]) continue; // not submitted → leave as is
		const raw = values[field.name];

		if (field.type === 'boolean') {
			data[field.name] = raw === true || raw === 'true' || raw === 'on';
			continue;
		}

		if (field.type === 'select' || field.type === 'reference') {
			const error = applyChoice(field, data, raw);
			if (error) errors[field.name] = error;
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
			// a one-line value never keeps a line break (the title field wraps, but is one line)
			data[field.name] =
				field.type === 'string' ? value.replace(/\s*[\r\n]+\s*/g, ' ').trim() : field.type === 'image' ? value.trim() : value;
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

/**
 * Feature 008: a value must be one of the options, except the value the entry
 * already has (FR-803), so an option removed from the config never loses data.
 * Several values are stored as a list in option order; none removes the key.
 */
function applyChoice(field: Field, data: Frontmatter, raw: FieldValues[string]): string | undefined {
	const options = field.options ?? [];
	const refused =
		field.type === 'reference'
			? `${field.label} must be one of the ${field.collectionLabel} entries`
			: `${field.label} must be one of the options`;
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
