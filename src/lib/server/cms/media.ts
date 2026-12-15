import { inLocale, type Config, type Media } from './config';
import { translator, type T } from '../../ui/index.ts';
import { ConflictError, gitBlobSha, joinPath, type Change, type Files, type ListedFile } from './files';
import { parseMarkdown } from './frontmatter';
import { entrySlug, parseEntry } from './entries';
import { parse as parseYaml } from 'yaml';
import { slugify } from './slug';

/** Feature 009: Netlify takes 6 MB per request, and the body arrives base64-encoded (+33 %). */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export interface MediaFile {
	name: string;
	/** What entries store, e.g. "/media/eytran.png" */
	url: string;
	size: number;
	/** "collection/slug" of every entry that uses it */
	usedBy: string[];
}

export type MediaResult = { ok: true } | { ok: false; error: string };

export type Prepared =
	| { ok: true; url: string; change?: Change; path: string }
	| { ok: false; error: string };

const IMAGE_TYPES: { ext: string; mime: string; test: (b: Buffer) => boolean }[] = [
	{ ext: 'png', mime: 'image/png', test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
	{ ext: 'jpg', mime: 'image/jpeg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
	{ ext: 'gif', mime: 'image/gif', test: (b) => /^GIF8[79]a/.test(b.subarray(0, 6).toString('latin1')) },
	{ ext: 'webp', mime: 'image/webp', test: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' },
	{ ext: 'avif', mime: 'image/avif', test: (b) => b.subarray(4, 8).toString('latin1') === 'ftyp' && /^avi[fs]$/.test(b.subarray(8, 12).toString('latin1')) }
];

/** Feature 022: other files a file field may hold, by extension. Never HTML, SVG or scripts. */
const FILE_TYPES: Record<string, string> = {
	mp3: 'audio/mpeg',
	m4a: 'audio/mp4',
	aac: 'audio/aac',
	wav: 'audio/wav',
	ogg: 'audio/ogg',
	oga: 'audio/ogg',
	flac: 'audio/flac',
	opus: 'audio/opus',
	mp4: 'video/mp4',
	webm: 'video/webm',
	pdf: 'application/pdf',
	zip: 'application/zip',
	txt: 'text/plain',
	csv: 'text/csv',
	// Aseprite sources (tre-assets): downloaded, never shown or run
	aseprite: 'application/octet-stream',
	ase: 'application/octet-stream'
};

const MIME_BY_EXT: Record<string, string> = {
	jpeg: 'image/jpeg',
	...Object.fromEntries(IMAGE_TYPES.map((t) => [t.ext, t.mime])),
	...FILE_TYPES
};

/** Feature 022: does a file of this type and name match an `accept` list ("audio/*,.pdf")? */
export function accepts(accept: string | undefined, mime: string, name: string): boolean {
	if (!accept) return true;
	const ext = `.${name.split('.').pop()!.toLowerCase()}`;
	return accept
		.split(',')
		.map((a) => a.trim().toLowerCase())
		.filter(Boolean)
		.some((a) => (a.startsWith('.') ? a === ext : a.endsWith('/*') ? mime.startsWith(a.slice(0, -1)) : a === mime));
}

/** FR-904: the type comes from the bytes, never from the name. SVG is not an image here. */
export function sniffImage(bytes: Buffer) {
	return IMAGE_TYPES.find((t) => t.test(bytes)) ?? null;
}

/** Content-Type for serving a stored file; null for anything that isn't one of our images. */
export function contentType(name: string): string | null {
	return MIME_BY_EXT[name.split('.').pop()!.toLowerCase()] ?? null;
}

/** A plain file name directly in the media folder: no folders, no "..", no hidden files. */
export function isSafeMediaName(name: string): boolean {
	return /^[A-Za-z0-9][A-Za-z0-9._ -]*$/.test(name) && !name.includes('..');
}

/** Feature 027: a file in the media folder or a subfolder of it, "my-work/alien.mp3"; every part plain. */
export function isSafeMediaPath(name: string): boolean {
	const parts = name.split('/');
	return parts.length <= 6 && parts.every(isSafeMediaName);
}

const nameOf = (path: string) => path.split('/').pop()!;

/**
 * The media folder (feature 009). Framework-free like the rest of the domain,
 * so Cucumber tests it directly on both storages.
 */
export class MediaLibrary {
	constructor(
		readonly files: Files,
		readonly config: Config & { media: Media }
	) {}

	get media(): Media {
		return this.config.media;
	}

	urlOf(name: string): string {
		return `${this.media.url}/${name}`;
	}

	/** "/media/eytran.png" → "eytran.png"; null for values outside the media folder (external URLs). */
	fileOf(value: string): string | null {
		const prefix = `${this.media.url}/`;
		if (!value.startsWith(prefix)) return null;
		const name = value.slice(prefix.length);
		return isSafeMediaPath(name) ? name : null;
	}

	/** Is this value under the media URL at all (even if the rest is malformed)? */
	owns(value: string): boolean {
		return value.startsWith(`${this.media.url}/`);
	}

	pathOf(name: string): string {
		return joinPath(this.media.folder, name);
	}

	/** "static/uploads/my-work/alien.mp3" → "my-work/alien.mp3" */
	nameIn(path: string): string {
		return path.slice(joinPath(this.media.folder).length + 1);
	}

	/** Feature 027: subfolders too, as uploads made in Sveltia or by hand often are. */
	async listed(): Promise<ListedFile[]> {
		return (await this.files.listAll(this.media.folder)).filter((f) => isSafeMediaPath(this.nameIn(f.path)));
	}

	async read(name: string) {
		if (!isSafeMediaPath(name) || !contentType(name)) return null;
		return this.files.readBytes(this.pathOf(name));
	}

	async list(): Promise<MediaFile[]> {
		const usage = await this.usage();
		return (await this.listed())
			.map((f) => {
				const name = this.nameIn(f.path);
				const url = this.urlOf(name);
				return { name, url, size: f.size, usedBy: usage.get(url) ?? [] };
			})
			.sort((a, b) => a.name.localeCompare(b.name));
	}

	/**
	 * Check an uploaded file and choose its name (FR-903, FR-904).
	 * Returns the change to commit, or none if the same bytes are already there.
	 */
	async prepare(label: string, file: File, taken?: ListedFile[], t: T = translator('en')): Promise<Prepared> {
		if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: t('error.tooLarge', { field: label, mb: 4 }) };
		const bytes = Buffer.from(await file.arrayBuffer());
		const type = sniffImage(bytes);
		if (!type) return { ok: false, error: t('error.notImage', { field: label }) };

		const existing = new Map((taken ?? (await this.listed())).map((f) => [this.nameIn(f.path), f.sha]));
		const base = slugify(file.name.replace(/\.[^.]*$/, ''), true);
		const sha = gitBlobSha(bytes);
		for (let n = 1; ; n++) {
			const name = `${n === 1 ? base : `${base}-${n}`}.${type.ext}`;
			const path = this.pathOf(name);
			const there = existing.get(name);
			if (there === sha) return { ok: true, url: this.urlOf(name), path }; // reuse
			if (there === undefined) return { ok: true, url: this.urlOf(name), path, change: { path, bytes } };
		}
	}

	/**
	 * Feature 022: a file field's upload (audio, PDF…). Its type comes from the
	 * extension, among FILE_TYPES and the images; it must match the field's `accept`.
	 */
	async prepareFile(label: string, file: File, accept?: string, taken?: ListedFile[], t: T = translator('en')): Promise<Prepared> {
		if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: t('error.tooLarge', { field: label, mb: 4 }) };
		const bytes = Buffer.from(await file.arrayBuffer());
		const image = sniffImage(bytes);
		const ext = image?.ext ?? file.name.split('.').pop()!.toLowerCase();
		const mime = image?.mime ?? FILE_TYPES[ext];
		if (!mime || !accepts(accept, mime, `x.${ext}`)) {
			return { ok: false, error: t('error.fileType', { field: label, ext }) + (accept ? ` (${accept})` : '') };
		}
		const existing = new Map((taken ?? (await this.listed())).map((f) => [this.nameIn(f.path), f.sha]));
		const base = slugify(file.name.replace(/\.[^.]*$/, ''), true) || 'file';
		const sha = gitBlobSha(bytes);
		for (let n = 1; ; n++) {
			const name = `${n === 1 ? base : `${base}-${n}`}.${ext}`;
			const path = this.pathOf(name);
			const there = existing.get(name);
			if (there === sha) return { ok: true, url: this.urlOf(name), path };
			if (there === undefined) return { ok: true, url: this.urlOf(name), path, change: { path, bytes } };
		}
	}

	/** The Media page's upload: the file alone, one commit. */
	async upload(file: File): Promise<MediaResult & { url?: string }> {
		const prepared = await this.prepare('The file', file);
		if (!prepared.ok) return prepared;
		if (prepared.change) {
			try {
				await this.files.commit([prepared.change], `Upload ${prepared.path}`, { [prepared.path]: null });
			} catch (e) {
				if (e instanceof ConflictError) return { ok: false, error: 'Someone uploaded a file with the same name — try again' };
				throw e;
			}
		}
		return { ok: true, url: prepared.url };
	}

	/** FR-906: only files no entry uses, only after confirmation. Admin-only is checked by the route. */
	async remove(name: string, confirmed: boolean): Promise<MediaResult> {
		if (!confirmed) return { ok: false, error: 'Tick the box to confirm.' };
		const file = (await this.listed()).find((f) => this.nameIn(f.path) === name);
		if (!file) return { ok: false, error: `${name} is not in the media folder` };
		const users = (await this.usage()).get(this.urlOf(name)) ?? [];
		if (users.length) return { ok: false, error: `${name} is used by ${users.join(', ')}` };
		try {
			await this.files.commit([{ path: file.path, delete: true }], `Delete ${file.path}`, { [file.path]: file.sha });
		} catch (e) {
			if (e instanceof ConflictError) return { ok: false, error: `${name} was changed by someone else — reload` };
			throw e;
		}
		return { ok: true };
	}

	/**
	 * stored URL → entries that use it, across every collection and single page.
	 * Feature 022: any string under the media URL counts, inside groups and items too.
	 */
	async usage(): Promise<Map<string, string[]>> {
		const usage = new Map<string, string[]>();
		const add = (value: unknown, entry: string) => {
			if (typeof value === 'string') {
				if (!this.owns(value)) return;
				const list = usage.get(value) ?? [];
				if (!list.includes(entry)) list.push(entry);
				usage.set(value, list);
			} else if (Array.isArray(value)) value.forEach((v) => add(v, entry));
			else if (value && typeof value === 'object') Object.values(value).forEach((v) => add(v, entry));
		};
		for (const collection of this.config.collections) {
			if (collection.kind === 'files') {
				const { i18n } = this.config;
				for (const page of (collection.pages ?? []).flatMap((p) => (p.localized ? (i18n?.locales ?? []).map((l) => ({ ...p, file: inLocale(p.file, l) })) : [p]))) {
					const file = await this.files.read(page.file);
					if (!file) continue;
					try {
						add(page.file.endsWith('.json') ? JSON.parse(file.text) : parseMarkdownOrYaml(page.file, file.text), `${collection.name}/${page.name}`);
					} catch {
						continue;
					}
				}
				continue;
			}
			for (const file of await this.files.readDir(collection.folder)) {
				const slug = entrySlug(collection, file.path);
				if (slug === null) continue;
				let data;
				try {
					({ data } = parseEntry(collection, file.text));
				} catch {
					continue;
				}
				add(data, `${collection.name}/${slug}`);
			}
		}
		return usage;
	}
}

function parseMarkdownOrYaml(path: string, text: string): unknown {
	return path.endsWith('.md') ? parseMarkdown(text).data : parseYaml(text);
}
