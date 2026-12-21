import { deflateSync } from 'node:zlib';

/** CRC-32 as PNG chunks need it. */
function crc32(bytes: Buffer): number {
	let crc = ~0;
	for (const byte of bytes) {
		crc ^= byte;
		for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
	}
	return ~crc >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
	const length = Buffer.alloc(4);
	length.writeUInt32BE(data.length);
	const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(body));
	return Buffer.concat([length, body, crc]);
}

/**
 * A real, valid 2×2 PNG. `shade` changes the pixels, so two images with
 * different shades have different bytes (and different git SHAs).
 */
export function png(shade = 0): Buffer {
	const header = Buffer.alloc(13);
	header.writeUInt32BE(2, 0); // width
	header.writeUInt32BE(2, 4); // height
	header[8] = 8; // bit depth
	header[9] = 2; // colour type: RGB
	const row = Buffer.from([0, shade, 120, 200, 200, 120, shade]); // filter byte + 2 pixels
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(Buffer.concat([row, row]))),
		chunk('IEND', Buffer.alloc(0))
	]);
}

/** Feature 066: a valid PNG of any size, grey, for pictures wider than the editor */
export function sizedPng(width: number, height: number): Buffer {
	const header = Buffer.alloc(13);
	header.writeUInt32BE(width, 0);
	header.writeUInt32BE(height, 4);
	header[8] = 8;
	header[9] = 2;
	const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, 160)]);
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))),
		chunk('IEND', Buffer.alloc(0))
	]);
}

export const isPng = (bytes: Buffer | undefined) =>
	!!bytes && bytes.subarray(0, 8).equals(png().subarray(0, 8));

/** What a test "uploads" for a file name: a PNG for .png names, text otherwise. */
export function fileFor(name: string, shade = 0): File {
	const bytes =
		name === 'fake.png' || !/\.(png)$/i.test(name)
			? Buffer.from(name.endsWith('.svg') ? '<svg xmlns="http://www.w3.org/2000/svg"/>' : 'just text\n')
			: png(shade);
	return new File([bytes], name, { type: name.endsWith('.png') ? 'image/png' : 'text/plain' });
}
