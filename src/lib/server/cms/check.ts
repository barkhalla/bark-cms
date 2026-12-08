import { ConfigError, loadConfig } from './config';
import { joinPath, type Files } from './files';
import { parseMarkdown } from './frontmatter';
import { MediaLibrary } from './media';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * `bark check` (feature 005): validate the config and every entry, the way
 * the editor forms would, and report every problem with its file.
 */
export async function checkContent(files: Files) {
	const errors: string[] = [];
	let config;
	try {
		config = await loadConfig(files);
	} catch (e) {
		if (e instanceof ConfigError) return { collections: 0, entries: 0, errors: [`bark.config.yml: ${e.message}`] };
		throw e;
	}

	// Feature 009: image paths under the media URL must point to a file
	const media = config.media ? new MediaLibrary(files, { ...config, media: config.media }) : undefined;
	const mediaFiles = new Set((await media?.listed())?.map((f) => f.path));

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
				} else if (field.type === 'select' && !empty) {
					// Feature 008
					const values = Array.isArray(value) ? value : [value];
					if (field.multiple && !Array.isArray(value)) {
						errors.push(`${where}: ${field.label} must be a list`);
					} else if (!field.multiple && Array.isArray(value)) {
						errors.push(`${where}: ${field.label} must be a single value, not a list`);
					}
					for (const v of values.filter((v) => !field.options?.includes(String(v)))) {
						errors.push(`${where}: ${field.label} "${v}" is not one of the options`);
					}
				} else if (field.type === 'image' && !empty && media?.owns(String(value))) {
					const name = media.fileOf(String(value));
					if (!name || !mediaFiles.has(media.pathOf(name))) {
						errors.push(`${where}: ${field.label} ${value} is not in the media folder`);
					}
				}
			}
		}
	}
	return { collections: config.collections.length, entries, errors };
}
