import { error } from '@sveltejs/kit';
import { contentType } from '#lib/server/cms/index.ts';
import { getStore } from '#lib/server/store.ts';
import type { RequestHandler } from './$types';

/**
 * FR-907: the CMS serves the media folder itself, through the same storage
 * (disk or GitHub), so previews never depend on the site being deployed.
 * Files in the folder and its subfolders (feature 027); the sign-in check in hooks applies.
 */
export const GET: RequestHandler = async ({ params, locals }) => {
	const media = await getStore(locals).media();
	const file = await media.read(params.file);
	const type = contentType(params.file);
	if (!file || !type) error(404, 'Not found');
	return new Response(new Uint8Array(file.bytes), {
		headers: {
			'Content-Type': type,
			'Content-Length': String(file.bytes.length),
			'Cache-Control': 'private, max-age=60',
			ETag: `"${file.sha}"`
		}
	});
};
