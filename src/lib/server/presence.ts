import { getStore } from '@netlify/blobs';

// Feature 018: who has which entry open for editing. A hint, never a lock: the
// save-time version check (FR-206) is what keeps edits from being lost, so a
// stale or missing record costs at most a warning (FR-1802).
//
// Bark has no database. On Netlify every request may run in a fresh function,
// so the records live in Netlify Blobs; on a single Node server, in memory.

/** A record not renewed for this long no longer counts (FR-1802). */
export const PRESENCE_TTL_MS = 2 * 60_000;
/** How often an open editor renews its record (FR-1804). */
export const PRESENCE_RENEW_MS = 30_000;

export interface Editor {
	login: string;
	name: string;
	avatar: string | null;
	/** ms since epoch, last renewed */
	at: number;
}

interface Backend {
	get(key: string): Promise<Editor[]>;
	set(key: string, editors: Editor[]): Promise<void>;
	keys(prefix: string): Promise<string[]>;
	clear(): Promise<void>;
}

class MemoryBackend implements Backend {
	private records = new Map<string, Editor[]>();
	async get(key: string) {
		return this.records.get(key) ?? [];
	}
	async set(key: string, editors: Editor[]) {
		if (editors.length) this.records.set(key, editors);
		else this.records.delete(key);
	}
	async keys(prefix: string) {
		return [...this.records.keys()].filter((k) => k.startsWith(prefix));
	}
	async clear() {
		this.records.clear();
	}
}

class BlobsBackend implements Backend {
	constructor(private store: ReturnType<typeof getStore>) {}
	async get(key: string) {
		return ((await this.store.get(key, { type: 'json' })) as Editor[] | null) ?? [];
	}
	async set(key: string, editors: Editor[]) {
		if (editors.length) await this.store.setJSON(key, editors);
		else await this.store.delete(key);
	}
	async keys(prefix: string) {
		return (await this.store.list({ prefix })).blobs.map((b) => b.key);
	}
	async clear() {}
}

let backend: Backend | undefined;
function open(): Backend {
	if (!backend) {
		try {
			// Throws outside Netlify, where there is no Blobs environment
			backend = new BlobsBackend(getStore({ name: 'bark-presence', consistency: 'strong' }));
		} catch {
			backend = new MemoryBackend();
		}
	}
	return backend;
}

const keyOf = (collection: string, slug: string) => `${collection}/${slug}`;
const fresh = (editors: Editor[], now = Date.now()) => editors.filter((e) => now - e.at < PRESENCE_TTL_MS);

/** Presence must never stop anyone from editing: a storage failure means "nobody". */
async function safely<T>(fallback: T, work: () => Promise<T>): Promise<T> {
	try {
		return await work();
	} catch (e) {
		console.error(`[bark] presence: ${(e as Error).message}`);
		return fallback;
	}
}

/** Record (or renew) `me` editing the entry; returns the others editing it. */
export function touch(collection: string, slug: string, me: Omit<Editor, 'at'>): Promise<Editor[]> {
	return safely([], async () => {
		const b = open();
		const key = keyOf(collection, slug);
		const others = fresh(await b.get(key)).filter((e) => e.login !== me.login);
		await b.set(key, [...others, { ...me, at: Date.now() }]);
		return others;
	});
}

/** `login` closed the entry. */
export function leave(collection: string, slug: string, login: string): Promise<void> {
	return safely(undefined, async () => {
		const b = open();
		const key = keyOf(collection, slug);
		await b.set(key, fresh(await b.get(key)).filter((e) => e.login !== login));
	});
}

/** Who else is editing this entry, without recording anyone. */
export function editing(collection: string, slug: string, except: string): Promise<Editor[]> {
	return safely([], async () => fresh(await open().get(keyOf(collection, slug))).filter((e) => e.login !== except));
}

/** slug → the others editing it, for the entries of one collection (FR-1805). */
export async function editingIn(collection: string, except: string): Promise<Record<string, Editor[]>> {
	const all = await editingAll(except, `${collection}/`);
	return Object.fromEntries(Object.entries(all).map(([key, editors]) => [key.slice(collection.length + 1), editors]));
}

/** "collection/slug" → the others editing it, everywhere (feature 030: the home page's list). */
export function editingAll(except: string, prefix = ''): Promise<Record<string, Editor[]>> {
	return safely({}, async () => {
		const b = open();
		const out: Record<string, Editor[]> = {};
		for (const key of await b.keys(prefix)) {
			const others = fresh(await b.get(key)).filter((e) => e.login !== except);
			if (others.length) out[key] = others;
		}
		return out;
	});
}

/** Tests only: the test server runs every scenario in one process. */
export function clearPresence() {
	return open().clear();
}
