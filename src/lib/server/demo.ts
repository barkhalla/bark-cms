import { getStore } from '@netlify/blobs';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import * as env from '$app/env/private';
import { COOKIE_PATH } from './auth.ts';
import { vercelBlob } from './vercel-blob.ts';
import { snapshotOf, SnapshotFiles, type Drafts, type DraftStore, type Snapshot } from './cms/index.ts';

// Feature 040: a demo anyone can try, without signing in. `bark build` puts
// the site's content into the server when `site: { demo: true }`; each visitor
// gets a cookie with their own id, and their changes are kept under that id
// for a few hours. A visitor never has a GitHub token, so nothing reaches the
// repository.

export const DEMO_COOKIE = 'bark_demo';
const DEMO_HOURS = 8;

// Written by `bark build` (bin/bark.mjs); missing when the demo is off.
const built = import.meta.glob('../../../bark-demo/snapshot.json', { query: '?raw', import: 'default' });

let base: Promise<SnapshotFiles | null> | undefined;

/** The site's content for the demo, or null when the demo is off. */
export function demoBase(): Promise<SnapshotFiles | null> {
	base ??= (async () => {
		const load = Object.values(built)[0];
		if (load) return new SnapshotFiles(JSON.parse((await load()) as string) as Snapshot);
		// Tests and a Node server: a content folder, read once at start
		if (process.env.BARK_DEMO_CONTENT) return new SnapshotFiles(await snapshotOf(process.env.BARK_DEMO_CONTENT));
		return null;
	})();
	return base;
}

// --- the visitor's cookie: an id, encrypted like the session ---------------------

function key() {
	return createHash('sha256').update(`bark-demo:${env.SESSION_SECRET}`).digest();
}

export function startDemo(cookies: Cookies, secure: boolean): string {
	const id = randomBytes(16).toString('hex');
	const iv = randomBytes(12);
	const cipher = createCipheriv('aes-256-gcm', key(), iv);
	const body = Buffer.concat([cipher.update(JSON.stringify({ id, exp: Date.now() + DEMO_HOURS * 3600_000 })), cipher.final()]);
	cookies.set(DEMO_COOKIE, Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url'), {
		path: COOKIE_PATH,
		httpOnly: true,
		sameSite: 'lax',
		secure,
		maxAge: DEMO_HOURS * 3600
	});
	return id;
}

export function readDemo(cookies: Cookies): string | null {
	const value = cookies.get(DEMO_COOKIE);
	if (!value || !env.SESSION_SECRET) return null;
	try {
		const raw = Buffer.from(value, 'base64url');
		const decipher = createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12));
		decipher.setAuthTag(raw.subarray(12, 28));
		const { id, exp } = JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8'));
		return exp > Date.now() && typeof id === 'string' ? id : null;
	} catch {
		return null;
	}
}

export function endDemo(cookies: Cookies) {
	cookies.delete(DEMO_COOKIE, { path: COOKIE_PATH });
}

// --- where each visitor's changes live -------------------------------------------
// Netlify Blobs on Netlify (every request may be a fresh function), memory on
// one server. Old visitors are tidied away when a new one starts.

interface Kept {
	at: number;
	drafts: Drafts;
}

const memory = new Map<string, Kept>();
let blobs: ReturnType<typeof getStore> | null | undefined;

function netlifyBlobs() {
	if (blobs === undefined) {
		try {
			blobs = getStore({ name: 'bark-demo', consistency: 'strong' });
		} catch {
			blobs = null; // not on Netlify
		}
	}
	return blobs;
}

export function draftsOf(id: string): DraftStore {
	const store = netlifyBlobs();
	// Feature 041: on Vercel, the project's Blob store when one is connected
	const vercel = store ? null : vercelBlob();
	if (vercel) {
		return {
			load: async () => (await vercel.get<Kept>(`demo/${id}.json`))?.drafts ?? {},
			save: async (drafts) => vercel.set(`demo/${id}.json`, { at: Date.now(), drafts } satisfies Kept)
		};
	}
	if (!store) {
		return {
			load: async () => structuredClone(memory.get(id)?.drafts ?? {}),
			save: async (drafts) => void memory.set(id, { at: Date.now(), drafts: structuredClone(drafts) })
		};
	}
	return {
		load: async () => ((await store.get(id, { type: 'json' })) as Kept | null)?.drafts ?? {},
		save: async (drafts) => void (await store.setJSON(id, { at: Date.now(), drafts } satisfies Kept))
	};
}

/** Forget visitors who haven't changed anything for longer than a demo lasts. */
export async function tidyDemos(now = Date.now()) {
	const old = now - DEMO_HOURS * 3600_000;
	for (const [id, kept] of memory) if (kept.at < old) memory.delete(id);
	const vercel = netlifyBlobs() ? null : vercelBlob();
	if (vercel) {
		try {
			for (const { key, at } of (await vercel.list('demo/')).slice(0, 200)) if (at < old) await vercel.delete(key);
		} catch (e) {
			console.error(`[bark] demo: ${(e as Error).message}`);
		}
		return;
	}
	const store = netlifyBlobs();
	if (!store) return;
	try {
		const { blobs: all } = await store.list();
		for (const { key } of all.slice(0, 200)) {
			const kept = (await store.get(key, { type: 'json' })) as Kept | null;
			if (!kept || kept.at < old) await store.delete(key);
		}
	} catch (e) {
		console.error(`[bark] demo: ${(e as Error).message}`);
	}
}

