import { resolve } from '$app/paths';

/** What the pages need to know about the media folder (feature 009). Safe for the browser. */
export interface MediaInfo {
	/** Where the site serves the folder, e.g. "/media" */
	url: string;
	/** Stored URLs of the files in the folder, for suggestions */
	files: string[];
	/** Feature 022: make photos smaller in the browser before they upload */
	transform?: { quality: number; maxSize: number } | null;
	/** Feature 025: the bucket that `storage: bucket` fields upload to */
	bucket?: { publicUrl: string; maxSize: number; private?: boolean } | null;
}

/**
 * The CMS's own URL for a stored image value, or null when it isn't a file of
 * the media folder (external URLs aren't loaded: the CSP only allows the CMS's images).
 */
export function previewSrc(value: string, media: Pick<MediaInfo, 'url'>): string | null {
	const prefix = `${media.url}/`;
	if (!value.startsWith(prefix)) return null;
	const file = value.slice(prefix.length);
	// Feature 027: subfolders too; every part a plain name
	if (!file || file.split('/').some((part) => !part || part.startsWith('.'))) return null;
	return resolve('/media/[...file]', { file });
}
