import { getStore } from '@netlify/blobs';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';
import type { Bucket } from './cms/bucket.ts';
import { vercelBlob, type JsonStore } from './vercel-blob.ts';

// Feature 018: who has which entry open for editing. A hint, never a lock: the
// save-time version check (FR-206) is what keeps edits from being lost, so a
// stale or missing record costs at most a warning (FR-1802).
//
// Bark has no database. On Netlify every request may run in a fresh function,
// so the records live in Netlify Blobs; on Vercel in a Blob store when one is
// connected (feature 041); else (feature 039) in the site's media bucket, sealed;
// on a single Node server, in memory.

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

/** Feature 041: records in the project's private Vercel Blob store. */
class VercelBlobBackend implements Backend {
	constructor(private store: JsonStore) {}
	private path = (key: string) => `presence/${encodeURIComponent(key)}.json`;
	async get(key: string) {
		return (await this.store.get<Editor[]>(this.path(key))) ?? [];
	}
	async set(key: string, editors: Editor[]) {
		if (editors.length) await this.store.set(this.path(key), editors);
		else await this.store.delete(this.path(key));
	}
	async keys(prefix: string) {
		const all = await this.store.list(`presence/${encodeURIComponent(prefix)}`);
		return all.map(({ key }) => decodeURIComponent(key.slice('presence/'.length, -'.json'.length)));
	}
	async clear() {}
}

/**
 * Feature 039: records in the media bucket, which is often public. Each record
 * is encrypted (AES-GCM, key from SESSION_SECRET) and named by a keyed hash, so
 * a reader of the bucket learns neither who is editing nor which entry.
 */
export class SealedBucketBackend implements Backend {
	private key: Buffer;
	constructor(
		private bucket: Bucket,
		secret: string,
		private root = '.bark/presence/'
	) {
		this.key = createHash('sha256').update(`bark-presence:${secret}`).digest();
	}
	private hash(text: string) {
		return createHmac('sha256', this.key).update(text).digest('hex').slice(0, 32);
	}
	private objectOf(key: string) {
		const slash = key.indexOf('/');
		return `${this.root}${this.hash(key.slice(0, slash))}/${this.hash(key)}.bin`;
	}
	private seal(key: string, editors: Editor[]) {
		const iv = randomBytes(12);
		const cipher = createCipheriv('aes-256-gcm', this.key, iv);
		const body = Buffer.concat([cipher.update(JSON.stringify({ key, editors })), cipher.final()]);
		return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
	}
	private open(text: string): { key: string; editors: Editor[] } | null {
		try {
			const raw = Buffer.from(text, 'base64');
			const decipher = createDecipheriv('aes-256-gcm', this.key, raw.subarray(0, 12));
			decipher.setAuthTag(raw.subarray(12, 28));
			return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8'));
		} catch {
			return null; // another secret, or not ours: nobody
		}
	}
	async get(key: string) {
		const text = await this.bucket.read(this.objectOf(key));
		const record = text ? this.open(text) : null;
		return record?.key === key ? record.editors : [];
	}
	async set(key: string, editors: Editor[]) {
		const object = this.objectOf(key);
		if (editors.length) await this.bucket.put(object, new TextEncoder().encode(this.seal(key, editors)), 'application/octet-stream');
		else await this.bucket.remove(object);
	}
	async keys(prefix: string) {
		const where = prefix ? `${this.root}${this.hash(prefix.replace(/\/$/, ''))}/` : this.root;
		const keys: string[] = [];
		for (const object of await this.bucket.list(where)) {
			const text = await this.bucket.read(object);
			const record = text ? this.open(text) : null;
			if (!record) continue;
			// a record nobody renewed is gone for good: tidy it away
			if (!fresh(record.editors).length) await this.bucket.remove(object).catch(() => {});
			else keys.push(record.key);
		}
		return keys;
	}
	async clear() {}
}

let blobs: Backend | null | undefined;
let memory: Backend | undefined;
let vercelBackend: Backend | undefined;
const sealed = new Map<string, Backend>();

/**
 * Where the records live: Netlify Blobs on Netlify, the media bucket where the
 * site has one (feature 039), memory on a single server. `bucket` is asked for
 * only when there are no Blobs, and may fail: then memory.
 */
async function open(bucket?: () => Promise<Bucket | null>): Promise<Backend> {
	if (blobs === undefined) {
		try {
			// Throws outside Netlify, where there is no Blobs environment
			blobs = new BlobsBackend(getStore({ name: 'bark-presence', consistency: 'strong' }));
		} catch {
			blobs = null;
		}
	}
	if (blobs) return blobs;
	const vercel = vercelBlob();
	if (vercel) return (vercelBackend ??= new VercelBlobBackend(vercel));
	const secret = process.env.SESSION_SECRET;
	const b = secret && bucket ? await bucket().catch(() => null) : null;
	if (b && secret) {
		const id = `${b.storage.endpoint}/${b.storage.bucket}`;
		if (!sealed.has(id)) sealed.set(id, new SealedBucketBackend(b, secret));
		return sealed.get(id)!;
	}
	return (memory ??= new MemoryBackend());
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

/** Feature 039: the site's media bucket, asked for only when there are no Netlify Blobs. */
export type BucketSource = () => Promise<Bucket | null>;

/** Record (or renew) `me` editing the entry; returns the others editing it. */
export function touch(collection: string, slug: string, me: Omit<Editor, 'at'>, bucket?: BucketSource): Promise<Editor[]> {
	return safely([], async () => {
		const b = await open(bucket);
		const key = keyOf(collection, slug);
		const others = fresh(await b.get(key)).filter((e) => e.login !== me.login);
		await b.set(key, [...others, { ...me, at: Date.now() }]);
		return others;
	});
}

/** `login` closed the entry. */
export function leave(collection: string, slug: string, login: string, bucket?: BucketSource): Promise<void> {
	return safely(undefined, async () => {
		const b = await open(bucket);
		const key = keyOf(collection, slug);
		await b.set(key, fresh(await b.get(key)).filter((e) => e.login !== login));
	});
}

/** Who else is editing this entry, without recording anyone. */
export function editing(collection: string, slug: string, except: string, bucket?: BucketSource): Promise<Editor[]> {
	return safely([], async () => fresh(await (await open(bucket)).get(keyOf(collection, slug))).filter((e) => e.login !== except));
}

/** slug → the others editing it, for the entries of one collection (FR-1805). */
export async function editingIn(collection: string, except: string, bucket?: BucketSource): Promise<Record<string, Editor[]>> {
	const all = await editingAll(except, `${collection}/`, bucket);
	return Object.fromEntries(Object.entries(all).map(([key, editors]) => [key.slice(collection.length + 1), editors]));
}

/** "collection/slug" → the others editing it, everywhere (feature 030: the home page's list). */
export function editingAll(except: string, prefix = '', bucket?: BucketSource): Promise<Record<string, Editor[]>> {
	return safely({}, async () => {
		const b = await open(bucket);
		const out: Record<string, Editor[]> = {};
		for (const key of await b.keys(prefix)) {
			const others = fresh(await b.get(key)).filter((e) => e.login !== except);
			if (others.length) out[key] = others;
		}
		return out;
	});
}

/** Tests only: the test server runs every scenario in one process. */
export async function clearPresence() {
	return (await open()).clear();
}
