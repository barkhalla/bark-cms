import { createHash } from 'node:crypto';
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	renameSync,
	rmdirSync,
	writeFileSync
} from 'node:fs';
import { dirname, join } from 'node:path';
import { isMap, isSeq, parseDocument, type Document, type YAMLMap, type YAMLSeq } from 'yaml';
import { CONFIG_FILE, ConfigError, validateConfig, type Config, type FieldType } from './config';
import { parseMarkdown, serializeMarkdown } from './frontmatter';
import { slugify } from './slug';

export type SchemaResult = { ok: true; name?: string } | { ok: false; error: string };

export interface SchemaOptions {
	/** Version the editor saw when the page was loaded (FR-111). */
	version?: string;
	/** Required for removals (FR-106). */
	confirmed?: boolean;
}

export interface FieldInput {
	label?: string;
	name?: string;
	type?: FieldType;
	required?: boolean;
}

/** Thrown inside an operation to stop it with a message for the editor. */
class Refused extends Error {}

export const CONFLICT =
	'The configuration was changed elsewhere — reload to see the latest version';

/** "Steam link" → "steam_link" */
export function fieldKey(label: string): string {
	return slugify(label).replace(/-/g, '_');
}

/**
 * Edits hugin.config.yml as a YAML *document*, so comments and formatting of
 * untouched lines survive (FR-110). Every change runs through `apply`:
 * version check → change → validate → content side effects → write.
 */
export class SchemaEditor {
	constructor(readonly root: string) {}

	get path() {
		return join(this.root, CONFIG_FILE);
	}

	version(): string {
		return createHash('sha1').update(readFileSync(this.path)).digest('hex').slice(0, 12);
	}

	text(): string {
		return readFileSync(this.path, 'utf8');
	}

	// --- Collections ---------------------------------------------------------

	addCollection(
		input: { label: string; name?: string; folder?: string },
		opts: SchemaOptions = {}
	): SchemaResult {
		let created = '';
		const result = this.apply(opts, (doc, before) => {
			const label = input.label.trim();
			if (!label) throw new Refused('Label is required');
			const name = input.name?.trim() || slugify(label);
			created = name;
			if (name === 'settings') throw new Refused('The collection name "settings" is reserved');
			if (before.collections.some((c) => c.name === name)) {
				throw new Refused(`A collection named "${name}" already exists`);
			}
			const collection = doc.createNode({
				name,
				label,
				folder: input.folder?.trim() || name,
				fields: [
					{ name: 'title', label: 'Title', type: 'string', required: true },
					{ name: 'body', label: 'Body', type: 'markdown' }
				]
			}) as YAMLMap;
			for (const field of (collection.get('fields') as YAMLSeq).items) {
				(field as YAMLMap).flow = true;
			}
			const items = collections(doc).items;
			// keep the blank line between collections if the file uses one
			collection.spaceBefore = items.some((c, i) => i > 0 && (c as YAMLMap).spaceBefore);
			items.push(collection);
		});
		return result.ok ? { ok: true, name: created } : result;
	}

	updateCollection(
		name: string,
		input: { label?: string; folder?: string },
		opts: SchemaOptions = {}
	): SchemaResult {
		let move: { from: string; to: string } | undefined;
		return this.apply(
			opts,
			(doc, before) => {
				const node = findCollection(doc, name);
				const current = before.collections.find((c) => c.name === name)!;
				if (input.label !== undefined) {
					if (!input.label.trim()) throw new Refused('Label is required');
					node.set('label', input.label.trim());
				}
				const folder = input.folder?.trim().replace(/^\.?\/+|\/+$/g, '');
				if (folder !== undefined && folder !== current.folder) {
					node.set('folder', folder);
					move = { from: current.folder, to: folder };
				}
			},
			() => {
				// FR-108: move the files, but never into a folder that has files
				if (!move) return;
				const from = join(this.root, move.from);
				const to = join(this.root, move.to);
				if (existsSync(to) && readdirSync(to).length > 0) {
					throw new Refused(`Folder "${move.to}" already contains files`);
				}
				if (!existsSync(from)) return;
				if (existsSync(to)) rmdirSync(to);
				mkdirSync(dirname(to), { recursive: true });
				renameSync(from, to);
			}
		);
	}

	/** Removes the collection from the config only; its files stay (FR-106). */
	removeCollection(name: string, opts: SchemaOptions = {}): SchemaResult {
		return this.apply(opts, (doc) => {
			requireConfirmation(opts);
			const items = collections(doc).items;
			items.splice(items.indexOf(findCollection(doc, name)), 1);
		});
	}

	// --- Fields --------------------------------------------------------------

	addField(collection: string, input: FieldInput, opts: SchemaOptions = {}): SchemaResult {
		return this.apply(opts, (doc) => {
			const label = input.label?.trim() ?? '';
			if (!label) throw new Refused('Label is required');
			const fields = findFields(doc, collection);
			const node = doc.createNode({
				name: input.name?.trim() || fieldKey(label),
				label,
				type: input.type ?? 'string',
				...(input.required ? { required: true } : {})
			}) as YAMLMap;
			node.flow = fields.items.some((f) => (f as YAMLMap).flow);
			fields.items.push(node);
		});
	}

	updateField(
		collection: string,
		fieldName: string,
		input: FieldInput,
		opts: SchemaOptions = {}
	): SchemaResult {
		let rename: { from: string; to: string; folder: string } | undefined;
		return this.apply(
			opts,
			(doc, before) => {
				const node = findField(doc, collection, fieldName);
				if (input.label !== undefined) {
					if (!input.label.trim()) throw new Refused('Label is required');
					node.set('label', input.label.trim());
				}
				if (input.type !== undefined) node.set('type', input.type);
				if (input.required !== undefined) {
					if (input.required) node.set('required', true);
					else node.delete('required');
				}
				const newName = input.name?.trim();
				if (newName && newName !== fieldName) {
					node.set('name', newName);
					const c = before.collections.find((c) => c.name === collection)!;
					const type = input.type ?? c.fields.find((f) => f.name === fieldName)?.type;
					// The markdown field is the file body, not a frontmatter key
					if (type !== 'markdown') rename = { from: fieldName, to: newName, folder: c.folder };
				}
			},
			() => {
				if (rename) this.renameKeyInEntries(rename.folder, rename.from, rename.to);
			}
		);
	}

	moveField(
		collection: string,
		fieldName: string,
		direction: 'up' | 'down',
		opts: SchemaOptions = {}
	): SchemaResult {
		return this.apply(opts, (doc) => {
			const items = findFields(doc, collection).items;
			const i = items.indexOf(findField(doc, collection, fieldName));
			const j = direction === 'up' ? i - 1 : i + 1;
			if (j < 0 || j >= items.length) return; // already at the edge
			[items[i], items[j]] = [items[j], items[i]];
		});
	}

	/** Removes the field from the config only; entries keep their values (FR-106). */
	removeField(collection: string, fieldName: string, opts: SchemaOptions = {}): SchemaResult {
		return this.apply(opts, (doc) => {
			requireConfirmation(opts);
			const items = findFields(doc, collection).items;
			items.splice(items.indexOf(findField(doc, collection, fieldName)), 1);
		});
	}

	// --- Raw text (US6) --------------------------------------------------------

	saveRaw(text: string, opts: SchemaOptions = {}): SchemaResult {
		try {
			this.checkVersion(opts);
			const doc = parseDocument(text);
			if (doc.errors.length) {
				throw new ConfigError(`Config is not valid YAML: ${doc.errors[0].message}`);
			}
			validateConfig(doc.toJS());
			writeFileSync(this.path, text.endsWith('\n') ? text : text + '\n');
			return { ok: true };
		} catch (e) {
			return failure(e);
		}
	}

	// --- Pipeline ------------------------------------------------------------

	private apply(
		opts: SchemaOptions,
		change: (doc: Document, before: Config) => void,
		sideEffects?: () => void
	): SchemaResult {
		try {
			this.checkVersion(opts);
			const doc = parseDocument(this.text());
			const before = validateConfig(doc.toJS());
			change(doc, before);
			validateConfig(doc.toJS()); // FR-109: never write an invalid config
			sideEffects?.(); // pre-checks inside throw before anything is moved
			writeFileSync(this.path, doc.toString({ lineWidth: 0 }));
			return { ok: true };
		} catch (e) {
			return failure(e);
		}
	}

	private checkVersion(opts: SchemaOptions) {
		if (opts.version && opts.version !== this.version()) throw new Refused(CONFLICT);
	}

	/** FR-107: rename a frontmatter key in every entry, keeping value and position. */
	private renameKeyInEntries(folder: string, from: string, to: string) {
		const dir = join(this.root, folder);
		if (!existsSync(dir)) return;

		const files = readdirSync(dir)
			.filter((f) => f.endsWith('.md'))
			.flatMap((file) => {
				try {
					return [{ file, ...parseMarkdown(readFileSync(join(dir, file), 'utf8')) }];
				} catch {
					return []; // unreadable files are left alone
				}
			});

		const clashes = files.filter((f) => to in f.data).map((f) => f.file.slice(0, -3));
		if (clashes.length) {
			const n = clashes.length;
			throw new Refused(
				`Can't rename: ${n} ${n === 1 ? 'entry already has' : 'entries already have'} "${to}" (${clashes.join(', ')})`
			);
		}

		for (const { file, data, body } of files) {
			if (!(from in data)) continue;
			const renamed = Object.fromEntries(
				Object.entries(data).map(([k, v]) => [k === from ? to : k, v])
			);
			writeFileSync(join(dir, file), serializeMarkdown(renamed, body));
		}
	}
}

// --- helpers -----------------------------------------------------------------

function failure(e: unknown): SchemaResult {
	if (e instanceof Refused || e instanceof ConfigError) return { ok: false, error: e.message };
	throw e;
}

function requireConfirmation(opts: SchemaOptions) {
	if (!opts.confirmed) throw new Refused('Tick the box to confirm.');
}

function collections(doc: Document): YAMLSeq {
	const seq = doc.get('collections');
	if (!isSeq(seq)) throw new ConfigError('Config must define at least one collection');
	return seq;
}

function findCollection(doc: Document, name: string): YAMLMap {
	const node = collections(doc).items.find((c) => isMap(c) && c.get('name') === name);
	if (!node) throw new Refused(`Unknown collection "${name}"`);
	return node as YAMLMap;
}

function findFields(doc: Document, collection: string): YAMLSeq {
	return findCollection(doc, collection).get('fields') as YAMLSeq;
}

function findField(doc: Document, collection: string, field: string): YAMLMap {
	const node = findFields(doc, collection).items.find((f) => isMap(f) && f.get('name') === field);
	if (!node) throw new Refused(`Unknown field "${field}" in collection "${collection}"`);
	return node as YAMLMap;
}
