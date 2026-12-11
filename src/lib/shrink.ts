// Feature 022 (FR-2207): a photo made smaller in the browser before it uploads.

/** PNG and JPEG (and large WebP); GIFs may move and AVIF is already small, so they go as they are. */
const SHRINKS = /^image\/(png|jpeg|webp)$/;

export interface Shrunk {
	file: File;
	width: number;
	height: number;
}

/** A WebP whose longest side is at most `maxSize`, or null when the browser can't or it wouldn't help. */
export async function shrink(file: File, { quality, maxSize }: { quality: number; maxSize: number }): Promise<Shrunk | null> {
	if (!SHRINKS.test(file.type)) return null;
	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch {
		return null;
	}
	const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
	const width = Math.max(1, Math.round(bitmap.width * scale));
	const height = Math.max(1, Math.round(bitmap.height * scale));
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height);
	bitmap.close();
	const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', quality / 100));
	// a browser without WebP encoding answers with a PNG: send the original instead
	if (!blob || blob.type !== 'image/webp') return null;
	if (blob.size >= file.size && scale === 1) return null;
	return { file: new File([blob], `${file.name.replace(/\.[^.]*$/, '')}.webp`, { type: 'image/webp' }), width, height };
}

export function size(bytes: number) {
	return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
