import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, sep } from 'node:path';

/** A text file and its version (git blob SHA, identical on disk and on GitHub). */
export interface FileEntry {
	path: string;
	text: string;
	sha: string;
}

/** A binary file and its version (feature 009). */
export interface BinaryEntry {
	path: string;
	bytes: Buffer;
	sha: string;
}

/** A file in a folder listing, without its contents. */
export interface ListedFile {
	path: string;
	sha: string;
	size: number;
}

export type Change =
	| { path: string; text: string }
	| { path: string; bytes: Uint8Array }
	| { path: string; delete: true };

/**
 * Expected versions for an atomic commit: path → SHA it must still have,
 * or null if it must not exist yet (create without overwriting).
 */
export type Expect = Record<string, string | null>;

/** Someone else changed a file since it was read. */
export class ConflictError extends Error {
	constructor(readonly path: string) {
		super(`${path} was changed by someone else`);
	}
}

/**
 * Storage seen by Bark. Paths are relative to the content root and use "/".
 * `commit` applies all changes together (one git commit on GitHub).
 */
export interface Files {
	read(path: string): Promise<FileEntry | null>;
	/** Direct child files of a folder, with contents. Missing folder → []. */
	readDir(dir: string): Promise<FileEntry[]>;
	/** A file's raw bytes (images). Missing → null. */
	readBytes(path: string): Promise<BinaryEntry | null>;
	/** Direct child files of a folder, without contents. Missing folder → []. */
	list(dir: string): Promise<ListedFile[]>;
	/** Feature 027: every file under a folder, in subfolders too, without contents. Missing folder → []. */
	listAll(dir: string): Promise<ListedFile[]>;
	commit(changes: Change[], message: string, expect?: Expect): Promise<void>;
}

/** Same algorithm as `git hash-object`, so local and GitHub versions match. */
export function gitBlobSha(content: string | Uint8Array): string {
	const body = typeof content === 'string' ? Buffer.from(content, 'utf8') : Buffer.from(content);
	return createHash('sha1')
		.update(Buffer.concat([Buffer.from(`blob ${body.length}\0`), body]))
		.digest('hex');
}

export function joinPath(...parts: string[]): string {
	return posix.join(...parts.filter(Boolean)).replace(/^\.\/?/, '');
}

/** Files on disk (local mode, features 001/002). */
export class LocalFiles implements Files {
	constructor(readonly root: string) {}

	async read(path: string): Promise<FileEntry | null> {
		const abs = join(this.root, path);
		if (!existsSync(abs)) return null;
		const text = readFileSync(abs, 'utf8');
		return { path, text, sha: gitBlobSha(text) };
	}

	async readDir(dir: string): Promise<FileEntry[]> {
		const abs = join(this.root, dir);
		if (!existsSync(abs)) return [];
		return readdirSync(abs, { withFileTypes: true })
			.filter((d) => d.isFile())
			.map((d) => {
				const text = readFileSync(join(abs, d.name), 'utf8');
				return { path: joinPath(dir, d.name), text, sha: gitBlobSha(text) };
			});
	}

	async readBytes(path: string): Promise<BinaryEntry | null> {
		const abs = join(this.root, path);
		if (!existsSync(abs) || !statSync(abs).isFile()) return null;
		const bytes = readFileSync(abs);
		return { path, bytes, sha: gitBlobSha(bytes) };
	}

	async list(dir: string): Promise<ListedFile[]> {
		const abs = join(this.root, dir);
		if (!existsSync(abs)) return [];
		return readdirSync(abs, { withFileTypes: true })
			.filter((d) => d.isFile())
			.map((d) => {
				const bytes = readFileSync(join(abs, d.name));
				return { path: joinPath(dir, d.name), sha: gitBlobSha(bytes), size: bytes.length };
			});
	}

	async listAll(dir: string): Promise<ListedFile[]> {
		const abs = join(this.root, dir);
		if (!existsSync(abs)) return [];
		return readdirSync(abs, { withFileTypes: true, recursive: true })
			.filter((d) => d.isFile())
			.map((d) => {
				const rel = posix.join(...relative(abs, join(d.parentPath, d.name)).split(sep));
				const bytes = readFileSync(join(abs, rel));
				return { path: joinPath(dir, rel), sha: gitBlobSha(bytes), size: bytes.length };
			});
	}

	async commit(changes: Change[], _message: string, expect: Expect = {}): Promise<void> {
		for (const [path, sha] of Object.entries(expect)) {
			// bytes, not text: decoding an image as UTF-8 would change its SHA
			const current = await this.readBytes(path);
			if ((current?.sha ?? null) !== sha) throw new ConflictError(path);
		}
		for (const change of changes) {
			const abs = join(this.root, change.path);
			if ('delete' in change) {
				rmSync(abs, { force: true });
				removeEmptyParents(dirname(abs), this.root);
			} else {
				mkdirSync(dirname(abs), { recursive: true });
				writeFileSync(abs, 'bytes' in change ? change.bytes : change.text);
			}
		}
	}
}

/** Git has no empty folders; mirror that locally after moves and deletes. */
function removeEmptyParents(dir: string, root: string) {
	while (dir.startsWith(root) && dir !== root && existsSync(dir) && readdirSync(dir).length === 0) {
		rmSync(dir, { recursive: true });
		dir = dirname(dir);
	}
}
