import { del, get, list, put } from '@vercel/blob';

// Feature 041: Vercel Blob, Vercel's counterpart of Netlify Blobs. Connecting a
// Blob store to the project gives it BLOB_READ_WRITE_TOKEN (or BLOB_STORE_ID,
// with Vercel's own OIDC sign-in); Bark then keeps "who is editing" and the
// demo's visitors there. The store must be private.

export interface JsonStore {
	get<T>(key: string): Promise<T | null>;
	set(key: string, value: unknown): Promise<void>;
	delete(key: string): Promise<void>;
	/** Keys under a prefix, with when each was last written. */
	list(prefix: string): Promise<{ key: string; at: number }[]>;
}

const ROOT = 'bark/';

/** The project's Blob store, or null when none is connected. */
export function vercelBlob(): JsonStore | null {
	if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) return null;
	return {
		async get<T>(key: string) {
			const found = await get(ROOT + key, { access: 'private', useCache: false });
			if (!found || !found.stream) return null;
			return JSON.parse(await new Response(found.stream).text()) as T;
		},
		async set(key, value) {
			await put(ROOT + key, JSON.stringify(value), {
				access: 'private',
				addRandomSuffix: false,
				allowOverwrite: true,
				contentType: 'application/json',
				cacheControlMaxAge: 60
			});
		},
		async delete(key) {
			await del(ROOT + key);
		},
		async list(prefix) {
			const out: { key: string; at: number }[] = [];
			let cursor: string | undefined;
			do {
				const page = await list({ prefix: ROOT + prefix, cursor, limit: 1000 });
				for (const b of page.blobs) out.push({ key: b.pathname.slice(ROOT.length), at: new Date(b.uploadedAt).getTime() });
				cursor = page.hasMore ? page.cursor : undefined;
			} while (cursor);
			return out;
		}
	};
}
