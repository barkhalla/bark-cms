import { resolve } from 'node:path';
import { BARK_ROOT } from '$app/env/private';
import { ContentStore, DemoFiles, fetchHistory, GitHubFiles, LocalFiles, SchemaEditor, type Files } from './cms/index.ts';
import { draftsOf } from './demo.ts';
import { githubRepo } from './auth.ts';
import type { MediaInfo } from '../media.ts';
import type { Bucket } from './cms/bucket.ts';

/**
 * Storage for this request: the local folder, or the GitHub repository
 * accessed with the signed-in person's own token.
 */
export function filesFor(locals: App.Locals): Files {
	// Feature 040: a demo visitor sees the site's content with their own changes on top
	if (locals.user?.demo) {
		if (!locals.demoBase) throw new Error('The demo is off');
		return new DemoFiles(locals.demoBase, draftsOf(locals.user.demo));
	}
	const repo = githubRepo();
	if (!repo) return new LocalFiles(resolve(BARK_ROOT));
	if (!locals.user?.token) throw new Error('Not signed in');
	return new GitHubFiles(repo, locals.user.token);
}

export function getStore(locals: App.Locals): ContentStore {
	return new ContentStore(filesFor(locals), locals.lang ?? null);
}

// Feature 039: the bucket for "who is editing" off Netlify. Reading it needs the
// configuration (a GitHub request), so it is kept for a few minutes.
let presenceBucketCache: { at: number; bucket: Bucket | null } | undefined;
const PRESENCE_BUCKET_FOR = 5 * 60_000;

/** The site's media bucket, or null without one; for presence.ts, which asks only off Netlify. */
export function presenceBucket(locals: App.Locals): () => Promise<Bucket | null> {
	return async () => {
		if (presenceBucketCache && Date.now() - presenceBucketCache.at < PRESENCE_BUCKET_FOR) return presenceBucketCache.bucket;
		const bucket = await getStore(locals).bucket().catch(() => null);
		presenceBucketCache = { at: Date.now(), bucket };
		return bucket;
	};
}

export function getSchemaEditor(locals: App.Locals): SchemaEditor {
	return new SchemaEditor(filesFor(locals), locals.lang ?? null);
}

/** Feature 009: what entry forms and lists need about the media folder (null if not set up). */
export async function mediaInfo(store: ContentStore): Promise<MediaInfo | null> {
	const { media, storage } = await store.config();
	const bucket = storage ? { publicUrl: storage.publicUrl, maxSize: storage.maxSize, ...(storage.private ? { private: true } : {}) } : null;
	if (!media) return bucket ? { url: '', files: [], transform: null, bucket } : null;
	const library = await store.media();
	return {
		url: media.url,
		files: (await library.listed()).map((f) => library.urlOf(library.nameIn(f.path))),
		transform: media.transform ? { quality: media.transform.quality, maxSize: media.transform.maxSize } : null,
		bucket
	};
}

/**
 * Feature 018 (FR-1801): who last changed a file, for the conflict message.
 * Feature 030: path "" = anything in the content, for the home page.
 * Null in local mode, or when GitHub can't say.
 */
export async function lastChange(locals: App.Locals, path: string) {
	const repo = githubRepo();
	if (!repo || !locals.user?.token) return null;
	try {
		const [latest] = await fetchHistory(repo, locals.user.token, path, 1);
		return latest ? { name: latest.author, login: latest.login, avatar: latest.avatar, date: latest.date } : null;
	} catch {
		return null;
	}
}
