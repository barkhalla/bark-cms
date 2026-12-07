import { parse } from 'yaml';
import type { Files } from './files';

export const FIELD_TYPES = ['string', 'text', 'date', 'boolean', 'markdown'] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export interface Field {
	name: string;
	label: string;
	type: FieldType;
	required: boolean;
}

export interface Collection {
	name: string;
	label: string;
	folder: string;
	fields: Field[];
}

export interface Config {
	collections: Collection[];
}

export const CONFIG_FILE = 'hugin.config.yml';

/** An error meant to be shown to the editor as-is (Constitution IV). */
export class ConfigError extends Error {}

export async function loadConfig(files: Files): Promise<Config> {
	const file = await files.read(CONFIG_FILE);
	if (!file) throw new ConfigError(`Config file not found: ${CONFIG_FILE}`);

	let raw: unknown;
	try {
		raw = parse(file.text);
	} catch (e) {
		throw new ConfigError(`Config is not valid YAML: ${(e as Error).message}`);
	}
	return validateConfig(raw);
}

export function validateConfig(raw: unknown): Config {
	const list = (raw as { collections?: unknown })?.collections;
	if (!Array.isArray(list) || list.length === 0) {
		throw new ConfigError('Config must define at least one collection');
	}

	const names = new Set<string>();
	const collections = list.map((c: Record<string, unknown>): Collection => {
		const name = String(c?.name ?? '');
		if (!/^[a-z0-9-]+$/.test(name)) {
			throw new ConfigError(`Collection name "${name}" may only use a-z, 0-9 and "-"`);
		}
		if (name === 'settings' || name === 'auth') {
			throw new ConfigError(`The collection name "${name}" is reserved`);
		}
		if (names.has(name)) throw new ConfigError(`Collection "${name}" is defined twice`);
		names.add(name);

		const folder = typeof c.folder === 'string' ? c.folder.replace(/^\.?\/+|\/+$/g, '') : '';
		if (!folder) throw new ConfigError(`Collection "${name}" needs a folder`);
		if (folder.split(/[\\/]/).includes('..')) {
			throw new ConfigError(`Collection "${name}" folder must stay inside the content root`);
		}

		if (!Array.isArray(c.fields) || c.fields.length === 0) {
			throw new ConfigError(`Collection "${name}" needs at least one field`);
		}
		const fieldNames = new Set<string>();
		const fields = c.fields.map((f: Record<string, unknown>): Field => {
			const fieldName = String(f?.name ?? '');
			if (!fieldName) throw new ConfigError(`A field in collection "${name}" has no name`);
			if (!/^[A-Za-z0-9_-]+$/.test(fieldName)) {
				throw new ConfigError(
					`Field name "${fieldName}" in collection "${name}" may only use letters, digits, "_" and "-"`
				);
			}
			if (fieldNames.has(fieldName)) {
				throw new ConfigError(`Field "${fieldName}" is defined twice in collection "${name}"`);
			}
			fieldNames.add(fieldName);
			const type = String(f.type ?? 'string');
			if (!FIELD_TYPES.includes(type as FieldType)) {
				throw new ConfigError(
					`Field "${fieldName}" in collection "${name}" has unknown type "${type}"`
				);
			}
			return {
				name: fieldName,
				label: String(f.label ?? fieldName),
				type: type as FieldType,
				required: f.required === true && type !== 'boolean'
			};
		});
		if (fields.filter((f) => f.type === 'markdown').length > 1) {
			throw new ConfigError(`Collection "${name}" can only have one markdown field`);
		}

		return { name, label: String(c.label ?? name), folder, fields };
	});

	return { collections };
}
