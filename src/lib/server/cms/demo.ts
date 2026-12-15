// Feature 040: a demo anyone can try. The site's content as it was when the
// site was built (the snapshot), plus one visitor's own changes on top. Nothing
// here can reach GitHub or the bucket.
import { resolve } from 'node:path';
import { gitBlobSha, ConflictError, joinPath, LocalFiles, type BinaryEntry, type Change, type Expect, type FileEntry, type Files, type ListedFile } from './files.ts';

/** One file of the snapshot: text, or bytes in base64 (images). */
export type SnapshotFile = { path: string; text: string } | { path: string; base64: string };

export interface Snapshot {
	files: SnapshotFile[];
}

/** A visitor's change to one file. */
export type Draft = { text: string } | { base64: string } | { gone: true };
export type Drafts = Record<string, Draft>;

/** Where a visitor's changes are kept between requests. */
export interface DraftStore {
	load(): Promise<Drafts>;
	save(drafts: Drafts): Promise<void>;
}

/** How much a visitor may change: the drafts as JSON, at most. */
export const DEMO_LIMIT_BYTES = 3 * 1024 * 1024;

export class DemoLimitError extends Error {
	constructor() {
		super(`The demo keeps up to ${DEMO_LIMIT_BYTES / 1024 / 1024} MB of changes. Remove a picture, or start the demo again.`);
	}
}

type Item = { text: string } | { bytes: Buffer };

const bytesOf = (item: Item) => ('bytes' in item ? item.bytes : Buffer.from(item.text, 'utf8'));
const textOf = (item: Item) => ('text' in item ? item.text : item.bytes.toString('utf8'));
const inDir = (path: string, dir: string) => (dir ? path.startsWith(`${dir}/`) : true);
const isChild = (path: string, dir: string) => inDir(path, dir) && !path.slice(dir ? dir.length + 1 : 0).includes('/');

/** The site's content as the build saw it. Read-only. */
export class SnapshotFiles implements Files {
	private items = new Map<string, Item>();

	constructor(snapshot: Snapshot) {
		for (const f of snapshot.files) {
			this.items.set(f.path, 'text' in f ? { text: f.text } : { bytes: Buffer.from(f.base64, 'base64') });
		}
	}

	paths() {
		return [...this.items.keys()];
	}

	item(path: string): Item | undefined {
		return this.items.get(path);
	}

	async read(path: string): Promise<FileEntry | null> {
		const item = this.items.get(path);
		return item ? { path, text: textOf(item), sha: gitBlobSha(bytesOf(item)) } : null;
	}
	async readDir(dir: string) {
		return Promise.all(this.paths().filter((p) => isChild(p, dir)).map(async (p) => (await this.read(p))!));
	}
	async readBytes(path: string): Promise<BinaryEntry | null> {
		const item = this.items.get(path);
		return item ? { path, bytes: bytesOf(item), sha: gitBlobSha(bytesOf(item)) } : null;
	}
	async list(dir: string) {
		return this.listed(this.paths().filter((p) => isChild(p, dir)));
	}
	async listAll(dir: string) {
		return this.listed(this.paths().filter((p) => inDir(p, dir)));
	}
	private listed(paths: string[]): ListedFile[] {
		return paths.map((path) => {
			const bytes = bytesOf(this.items.get(path)!);
			return { path, sha: gitBlobSha(bytes), size: bytes.length };
		});
	}
	async commit(): Promise<void> {
		throw new Error('The snapshot is read-only');
	}
}

/**
 * The snapshot with one visitor's drafts on top. A save checks versions like
 * GitHub does, so the demo behaves like the real thing, and is kept in the
 * visitor's drafts only.
 */
export class DemoFiles implements Files {
	private drafts?: Promise<Drafts>;

	constructor(
		readonly base: SnapshotFiles,
		private store: DraftStore
	) {}

	private load() {
		this.drafts ??= this.store.load();
		return this.drafts;
	}

	private async item(path: string): Promise<Item | null> {
		const draft = (await this.load())[path];
		if (draft) return 'gone' in draft ? null : 'text' in draft ? { text: draft.text } : { bytes: Buffer.from(draft.base64, 'base64') };
		return this.base.item(path) ?? null;
	}

	private async paths(): Promise<string[]> {
		const drafts = await this.load();
		const all = new Set([...this.base.paths(), ...Object.keys(drafts)]);
		return [...all].filter((p) => !(drafts[p] && 'gone' in drafts[p])).sort();
	}

	async read(path: string): Promise<FileEntry | null> {
		const item = await this.item(path);
		return item ? { path, text: textOf(item), sha: gitBlobSha(bytesOf(item)) } : null;
	}
	async readDir(dir: string) {
		const paths = (await this.paths()).filter((p) => isChild(p, dir));
		return Promise.all(paths.map(async (p) => (await this.read(p))!));
	}
	async readBytes(path: string): Promise<BinaryEntry | null> {
		const item = await this.item(path);
		return item ? { path, bytes: bytesOf(item), sha: gitBlobSha(bytesOf(item)) } : null;
	}
	async list(dir: string) {
		return this.listed((await this.paths()).filter((p) => isChild(p, dir)));
	}
	async listAll(dir: string) {
		return this.listed((await this.paths()).filter((p) => inDir(p, dir)));
	}
	private async listed(paths: string[]): Promise<ListedFile[]> {
		return Promise.all(
			paths.map(async (path) => {
				const bytes = bytesOf((await this.item(path))!);
				return { path, sha: gitBlobSha(bytes), size: bytes.length };
			})
		);
	}

	async commit(changes: Change[], _message: string, expect: Expect = {}): Promise<void> {
		for (const [path, sha] of Object.entries(expect)) {
			const current = await this.readBytes(path);
			if ((current?.sha ?? null) !== sha) throw new ConflictError(path);
		}
		const drafts = { ...(await this.load()) };
		for (const change of changes) {
			const path = joinPath(change.path);
			if ('delete' in change) {
				if (this.base.item(path)) drafts[path] = { gone: true };
				else delete drafts[path];
			} else if ('bytes' in change) {
				drafts[path] = { base64: Buffer.from(change.bytes).toString('base64') };
			} else {
				drafts[path] = { text: change.text };
			}
		}
		if (Buffer.byteLength(JSON.stringify(drafts)) > DEMO_LIMIT_BYTES) throw new DemoLimitError();
		await this.store.save(drafts);
		this.drafts = Promise.resolve(drafts);
	}
}

/** Every file of a content folder: what `bark build` puts into the server for the demo. */
export async function snapshotOf(dir: string): Promise<Snapshot> {
	const files = new LocalFiles(resolve(dir));
	const listed = await files.listAll('');
	return {
		files: await Promise.all(
			listed.map(async ({ path }) => {
				const bytes = (await files.readBytes(path))!.bytes;
				const text = bytes.toString('utf8');
				const isText = !text.includes('\0') && Buffer.from(text, 'utf8').equals(bytes);
				return isText ? { path, text } : { path, base64: bytes.toString('base64') };
			})
		)
	};
}

/** Drafts in memory: tests, and a single Node server. */
export class MemoryDrafts implements DraftStore {
	constructor(private drafts: Drafts = {}) {}
	async load() {
		return structuredClone(this.drafts);
	}
	async save(drafts: Drafts) {
		this.drafts = structuredClone(drafts);
	}
}
