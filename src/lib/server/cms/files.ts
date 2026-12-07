import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';

/** A text file and its version (git blob SHA, identical on disk and on GitHub). */
export interface FileEntry {
	path: string;
	text: string;
	sha: string;
}

export type Change = { path: string; text: string } | { path: string; delete: true };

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
 * Storage seen by Hugin. Paths are relative to the content root and use "/".
 * `commit` applies all changes together (one git commit on GitHub).
 */
export interface Files {
	read(path: string): Promise<FileEntry | null>;
	/** Direct child files of a folder, with contents. Missing folder → []. */
	readDir(dir: string): Promise<FileEntry[]>;
	commit(changes: Change[], message: string, expect?: Expect): Promise<void>;
}

/** Same algorithm as `git hash-object`, so local and GitHub versions match. */
export function gitBlobSha(text: string): string {
	const body = Buffer.from(text, 'utf8');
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

	async commit(changes: Change[], _message: string, expect: Expect = {}): Promise<void> {
		for (const [path, sha] of Object.entries(expect)) {
			const current = await this.read(path);
			if ((current?.sha ?? null) !== sha) throw new ConflictError(path);
		}
		for (const change of changes) {
			const abs = join(this.root, change.path);
			if ('delete' in change) {
				rmSync(abs, { force: true });
				removeEmptyParents(dirname(abs), this.root);
			} else {
				mkdirSync(dirname(abs), { recursive: true });
				writeFileSync(abs, change.text);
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
