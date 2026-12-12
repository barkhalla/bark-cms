import { error, json } from '@sveltejs/kit';
import { ConfigError } from '#lib/server/cms/index.ts';
import { getStore } from '#lib/server/store.ts';
import type { RequestHandler } from './$types';

/**
 * Feature 025: a one-time link to upload one file straight to the bucket,
 * for a signed-in editor (hooks.server.ts lets no one else through). The
 * browser PUTs the file there; the field then holds `value`: the file's public URL,
 * or its key in a private bucket (feature 038).
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Sign in first');
	const body = (await request.json().catch(() => null)) as { name?: unknown; type?: unknown; size?: unknown } | null;
	const name = typeof body?.name === 'string' ? body.name : '';
	const type = typeof body?.type === 'string' && /^[\w.+-]+\/[\w.+-]+$/.test(body.type) ? body.type : 'application/octet-stream';
	const size = typeof body?.size === 'number' ? body.size : -1;
	if (!name || size < 0) error(400, 'Send the file’s name, type and size');
	try {
		const bucket = await getStore(locals).bucket();
		if (size > bucket.storage.maxSize) error(413, `The file is larger than ${Math.round(bucket.storage.maxSize / 1024 / 1024)} MB`);
		const key = await bucket.freeKey(name);
		return json({ ...bucket.presignPut(key, type), value: bucket.valueOf(key) });
	} catch (e) {
		if (e instanceof ConfigError) error(409, e.message);
		throw e;
	}
};
