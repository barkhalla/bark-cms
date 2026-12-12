import { createServer, type Server } from 'node:http';

// Feature 025: an S3-compatible bucket for the tests. It keeps objects in
// memory and only checks that a request is signed with the test key (the
// signature itself was checked against Cloudflare R2 while building this).

export const FAKE_S3_PORT = 4321;
export const FAKE_S3_KEY = 'test-access-key';

class FakeS3 {
	objects = new Map<string, { body: Buffer; type: string }>();
	private server?: Server;
	/** answer every upload with this status, to test failures */
	refuse: number | null = null;

	get endpoint() {
		return `http://localhost:${FAKE_S3_PORT}`;
	}

	reset() {
		this.objects.clear();
		this.refuse = null;
	}

	async start() {
		this.server = createServer((req, res) => {
			const cors = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'PUT, GET, HEAD', 'access-control-allow-headers': 'content-type' };
			if (req.method === 'OPTIONS') return res.writeHead(204, cors).end();
			const url = new URL(req.url ?? '/', this.endpoint);
			const signed =
				url.searchParams.get('X-Amz-Credential')?.startsWith(`${FAKE_S3_KEY}/`) ||
				(req.headers.authorization ?? '').startsWith(`AWS4-HMAC-SHA256 Credential=${FAKE_S3_KEY}/`);
			// /<bucket>/<key>
			const key = decodeURIComponent(url.pathname.split('/').slice(2).join('/'));
			if (req.method === 'GET' && url.pathname.startsWith('/public/')) {
				const found = this.objects.get(decodeURIComponent(url.pathname.slice('/public/'.length)));
				return found ? res.writeHead(200, { ...cors, 'content-type': found.type }).end(found.body) : res.writeHead(404, cors).end();
			}
			if (!signed) return res.writeHead(403, cors).end('not signed');
			if (req.method === 'HEAD') return res.writeHead(this.objects.has(key) ? 200 : 404, cors).end();
			// Feature 037: ListObjectsV2 and GetObject, for presence records
			if (req.method === 'GET' && url.searchParams.get('list-type') === '2') {
				const prefix = url.searchParams.get('prefix') ?? '';
				const keys = [...this.objects.keys()].filter((k) => k.startsWith(prefix)).sort();
				const xml = `<?xml version="1.0" encoding="UTF-8"?><ListBucketResult>${keys.map((k) => `<Contents><Key>${k.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</Key></Contents>`).join('')}</ListBucketResult>`;
				return res.writeHead(200, { ...cors, 'content-type': 'application/xml' }).end(xml);
			}
			if (req.method === 'GET') {
				const found = this.objects.get(key);
				return found ? res.writeHead(200, { ...cors, 'content-type': found.type }).end(found.body) : res.writeHead(404, cors).end();
			}
			if (req.method === 'DELETE') return (this.objects.delete(key), res.writeHead(204, cors).end());
			if (req.method === 'PUT') {
				const chunks: Buffer[] = [];
				req.on('data', (c) => chunks.push(c));
				req.on('end', () => {
					if (this.refuse) return res.writeHead(this.refuse, cors).end('refused');
					this.objects.set(key, { body: Buffer.concat(chunks), type: String(req.headers['content-type'] ?? '') });
					res.writeHead(200, cors).end();
				});
				return;
			}
			res.writeHead(405, cors).end();
		});
		await new Promise<void>((done) => this.server!.listen(FAKE_S3_PORT, done));
	}

	async stop() {
		await new Promise((done) => this.server?.close(done));
	}
}

export const fakeS3 = new FakeS3();
