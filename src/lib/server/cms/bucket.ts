// Feature 025: big files (songs, videos) go to an S3-compatible bucket
// (Cloudflare R2, Amazon S3, Backblaze B2…) instead of the repository.
// The keys stay on the server: the browser gets a one-time upload link.
import { createHash, createHmac } from 'node:crypto';
import type { Storage } from './config';

export interface BucketKeys {
	accessKeyId: string;
	secretAccessKey: string;
}

/** The keys from the environment: S3_… or, as the Keenan sites name them, R2_… */
export function bucketKeys(env: Record<string, string | undefined> = process.env): BucketKeys | null {
	const accessKeyId = env.S3_ACCESS_KEY_ID || env.R2_ACCESS_KEY_ID;
	const secretAccessKey = env.S3_SECRET_ACCESS_KEY || env.R2_SECRET_ACCESS_KEY;
	return accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : null;
}

export const NO_KEYS = 'Uploads to the bucket need its keys on the server: set S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY';

const sha256 = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex');
const hmac = (key: string | Buffer, data: string) => createHmac('sha256', key).update(data).digest();
/** RFC 3986, as S3 wants it: everything but A-Z a-z 0-9 - _ . ~ is escaped */
const encode = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
const encodePath = (key: string) => key.split('/').map(encode).join('/');

/** A file name that is safe as a key: "Blue Dancers (live).WAV" → "blue-dancers-live.wav" */
export function keyName(name: string): string {
	const dot = name.lastIndexOf('.');
	const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
	const base = (dot > 0 ? name.slice(0, dot) : name)
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80);
	return `${base || 'file'}${ext ? `.${ext}` : ''}`;
}

const unescapeXml = (s: string) =>
	s.replace(/&(lt|gt|quot|apos|amp);/g, (_, e: string) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[e]!);

export class Bucket {
	constructor(
		readonly storage: Storage,
		private keys: BucketKeys,
		private now: () => Date = () => new Date()
	) {}

	/** The object's address on the S3 endpoint (path style, which every provider takes) */
	private objectUrl(key: string) {
		return `${this.storage.endpoint}/${encode(this.storage.bucket)}/${encodePath(key)}`;
	}

	publicUrlOf(key: string) {
		return `${this.storage.publicUrl}/${encodePath(key)}`;
	}

	/** What a field stores for an uploaded object: its public address, or its key in a private bucket (feature 038) */
	valueOf(key: string) {
		return this.storage.private ? key : this.publicUrlOf(key);
	}

	/**
	 * AWS Signature Version 4. With `query`, the signature goes in the URL
	 * (a link the browser can use for `expires` seconds); otherwise in headers.
	 */
	private sign(
		method: string,
		key: string,
		headers: Record<string, string>,
		opts: { query?: boolean; expires?: number; payload?: string; params?: Record<string, string> } = {}
	) {
		const url = new URL(this.objectUrl(key));
		const date = this.now().toISOString().replace(/[-:]|\.\d{3}/g, '');
		const day = date.slice(0, 8);
		const scope = `${day}/${this.storage.region}/s3/aws4_request`;
		const all: Record<string, string> = { ...headers, host: url.host };
		const names = Object.keys(all).map((h) => h.toLowerCase()).sort();
		const lower = Object.fromEntries(Object.entries(all).map(([k, v]) => [k.toLowerCase(), String(v).trim()]));
		const payload = opts.query ? 'UNSIGNED-PAYLOAD' : (opts.payload ?? 'UNSIGNED-PAYLOAD');
		const params = new URLSearchParams(opts.params);
		if (opts.query) {
			params.set('X-Amz-Algorithm', 'AWS4-HMAC-SHA256');
			params.set('X-Amz-Credential', `${this.keys.accessKeyId}/${scope}`);
			params.set('X-Amz-Date', date);
			params.set('X-Amz-Expires', String(opts.expires ?? 900));
			params.set('X-Amz-SignedHeaders', names.join(';'));
		} else {
			lower['x-amz-date'] = date;
			lower['x-amz-content-sha256'] = payload;
			names.push('x-amz-content-sha256', 'x-amz-date');
			names.sort();
		}
		const query = [...params.entries()]
			.map(([k, v]) => [encode(k), encode(v)])
			.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
			.map(([k, v]) => `${k}=${v}`)
			.join('&');
		const canonical = [method, url.pathname, query, names.map((n) => `${n}:${lower[n]}\n`).join(''), names.join(';'), payload].join('\n');
		const toSign = ['AWS4-HMAC-SHA256', date, scope, sha256(canonical)].join('\n');
		const signingKey = ['s3', 'aws4_request'].reduce<Buffer>((k, part) => hmac(k, part), hmac(hmac(`AWS4${this.keys.secretAccessKey}`, day), this.storage.region));
		const signature = createHmac('sha256', signingKey).update(toSign).digest('hex');
		if (opts.query) return { url: `${url.origin}${url.pathname}?${query}&X-Amz-Signature=${signature}`, headers: {} };
		const authorization = `AWS4-HMAC-SHA256 Credential=${this.keys.accessKeyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`;
		const sent = Object.fromEntries(names.filter((n) => n !== 'host').map((n) => [n, lower[n]]));
		return { url: `${url.origin}${url.pathname}${query ? `?${query}` : ''}`, headers: { ...sent, authorization } };
	}

	/** Is there an object with this key? */
	async exists(key: string): Promise<boolean> {
		const { url, headers } = this.sign('HEAD', key, {});
		const res = await fetch(url, { method: 'HEAD', headers });
		if (res.status === 404) return false;
		if (res.ok) return true;
		throw new Error(`The bucket answered ${res.status} when looking for ${key}`);
	}

	/** A key under the prefix that isn't taken yet: song.mp3, song-2.mp3, … */
	async freeKey(name: string): Promise<string> {
		const file = keyName(name);
		const dot = file.lastIndexOf('.');
		const [base, ext] = dot > 0 ? [file.slice(0, dot), file.slice(dot)] : [file, ''];
		for (let n = 1; n < 20; n++) {
			const key = `${this.storage.prefix}${n === 1 ? base : `${base}-${n}`}${ext}`;
			if (!(await this.exists(key))) return key;
		}
		return `${this.storage.prefix}${base}-${Date.now().toString(36)}${ext}`;
	}

	/** A link the browser can PUT this one file to, for 15 minutes. */
	presignPut(key: string, contentType: string): { url: string; headers: Record<string, string> } {
		const headers = { 'content-type': contentType || 'application/octet-stream' };
		return { url: this.sign('PUT', key, headers, { query: true, expires: 900 }).url, headers };
	}

	/** Delete an object (tests and tools; the editor never deletes from the bucket). */
	async remove(key: string): Promise<void> {
		const { url, headers } = this.sign('DELETE', key, {});
		const res = await fetch(url, { method: 'DELETE', headers });
		if (!res.ok && res.status !== 404) throw new Error(`The bucket refused the delete (${res.status})`);
	}

	/** The object's text, or null when there is none (feature 039: presence records). */
	async read(key: string): Promise<string | null> {
		const { url, headers } = this.sign('GET', key, {});
		const res = await fetch(url, { headers });
		if (res.status === 404) return null;
		if (!res.ok) throw new Error(`The bucket answered ${res.status} when reading ${key}`);
		return res.text();
	}

	/** Every key under `prefix` (feature 039: presence records; at most 1000, plenty for those). */
	async list(prefix: string): Promise<string[]> {
		const { url, headers } = this.sign('GET', '', {}, { params: { 'list-type': '2', prefix } });
		const res = await fetch(url, { headers });
		if (!res.ok) throw new Error(`The bucket answered ${res.status} when listing ${prefix}`);
		return [...(await res.text()).matchAll(/<Key>([^<]*)<\/Key>/g)].map((m) => unescapeXml(m[1]));
	}

	/** Upload from the server (a form sent without JavaScript). */
	async put(key: string, body: Uint8Array<ArrayBuffer>, contentType: string): Promise<void> {
		const { url, headers } = this.sign('PUT', key, { 'content-type': contentType || 'application/octet-stream' }, { payload: sha256(body) });
		const res = await fetch(url, { method: 'PUT', headers, body });
		if (!res.ok) throw new Error(`The bucket refused the upload (${res.status}): ${(await res.text()).slice(0, 200)}`);
	}
}
