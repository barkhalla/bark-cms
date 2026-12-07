import { ConfigError, loadConfig } from './config';
import { joinPath, type Files } from './files';
import { parseMarkdown } from './frontmatter';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * `hugin check` (feature 005): validate the config and every entry, the way
 * the editor forms would, and report every problem with its file.
 */
export async function checkContent(files: Files) {
	const errors: string[] = [];
	let config;
	try {
		config = await loadConfig(files);
	} catch (e) {
		if (e instanceof ConfigError) return { collections: 0, entries: 0, errors: [`hugin.config.yml: ${e.message}`] };
		throw e;
	}

	let entries = 0;
	for (const collection of config.collections) {
		for (const file of await files.readDir(collection.folder)) {
			if (!file.path.endsWith('.md')) continue;
			entries++;
			const where = joinPath(file.path);
			let data, body;
			try {
				({ data, body } = parseMarkdown(file.text));
			} catch (e) {
				errors.push(`${where}: unreadable frontmatter (${(e as Error).message})`);
				continue;
			}
			for (const field of collection.fields) {
				const value = field.type === 'markdown' ? body : data[field.name];
				const empty = value == null || String(value).trim() === '';
				if (field.required && empty) errors.push(`${where}: ${field.label} is required`);
				else if (field.type === 'date' && !empty && !DATE.test(String(value))) {
					errors.push(`${where}: ${field.label} must be a date (YYYY-MM-DD)`);
				} else if (field.type === 'boolean' && !empty && typeof value !== 'boolean') {
					errors.push(`${where}: ${field.label} must be true or false`);
				}
			}
		}
	}
	return { collections: config.collections.length, entries, errors };
}
