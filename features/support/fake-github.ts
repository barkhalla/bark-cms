import { createHash, randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { gitBlobSha } from '../../src/lib/server/cms/index';

/**
 * A tiny, in-memory stand-in for the parts of GitHub that Bark uses:
 * OAuth sign-in, /user, repo permissions, contents, the Git Data API,
 * the GraphQL folder query and commit history. One repo, one branch.
 *
 * Good enough to test Bark's contract with GitHub offline. It is NOT a
 * full emulation (no rate limits, no large files, no pagination).
 */
export interface FakeUser {
	login: string;
	name: string;
	/** GitHub repository role */
	role: 'admin' | 'maintain' | 'write' | 'triage' | 'read' | 'none';
}

interface Commit {
	sha: string;
	parent: string | null;
	files: Map<string, Buffer>;
	message: string;
	author: string;
	/** the GitHub account behind the commit, if any */
	login?: string;
	date: string;
}

export class FakeGitHub {
	readonly owner = 'barkhalla';
	readonly name = 'site';
	readonly branch = 'main';
	users = new Map<string, FakeUser>(); // token → user
	/** Who "is logged in on github.com" for the OAuth authorize step. */
	browserUser?: string;
	/** Answer the next code exchange like GitHub does for a wrong client secret. */
	refuseNextCode = false;
	/** Feature 060: Bark's GitHub App is installed on the repository */
	appInstalled = true;
	/** Feature 028: the tag of Bark's latest release, or null for "no release" (404) */
	latestBark: string | null = null;
	/** Feature 023: the last GitHub App manifest `bark init` sent */
	lastManifest?: Record<string, unknown>;
	private codes = new Map<string, string>(); // code → token
	private commits = new Map<string, Commit>();
	private trees = new Map<string, Map<string, Buffer>>();
	/** Blobs created with POST /git/blobs, by SHA (feature 009). */
	private blobs = new Map<string, Buffer>();
	private head!: string;
	private server?: Server;
	port = 0;

	constructor() {
		this.reset();
	}

	get repo() {
		return `${this.owner}/${this.name}`;
	}

	get url() {
		return `http://localhost:${this.port}`;
	}

	reset() {
		this.users.clear();
		this.codes.clear();
		this.commits.clear();
		this.trees.clear();
		this.blobs.clear();
		this.browserUser = undefined;
		this.refuseNextCode = false;
		this.appInstalled = true;
		this.latestBark = null;
		this.head = this.addCommit(null, new Map(), 'Initial commit', 'GitHub');
	}

	/** Returns the user's API token. */
	addUser(user: FakeUser): string {
		const token = `tok_${user.login}_${randomBytes(4).toString('hex')}`;
		this.users.set(token, user);
		return token;
	}

	tokenOf(login: string): string {
		for (const [token, user] of this.users) if (user.login === login) return token;
		throw new Error(`no fake user ${login}`);
	}

	// Direct access for Given/Then steps ------------------------------------------

	files(): Map<string, Buffer> {
		return this.commits.get(this.head)!.files;
	}

	setFile(path: string, content: string | Buffer, author = 'setup') {
		const files = new Map(this.files());
		files.set(path, Buffer.from(content));
		this.head = this.addCommit(this.head, files, `Set ${path}`, author);
	}

	removeFile(path: string) {
		const files = new Map(this.files());
		if (files.delete(path)) this.head = this.addCommit(this.head, files, `Remove ${path}`, 'setup');
	}

	history(path: string) {
		const out: Commit[] = [];
		for (let c = this.commits.get(this.head); c; c = c.parent ? this.commits.get(c.parent) : undefined) {
			const parent = c.parent ? this.commits.get(c.parent)!.files : new Map();
			// a file, or (feature 030) anything in a folder; no path: the whole repository
			const under = (k: string) => !path || k === path || k.startsWith(`${path}/`);
			const keys = new Set([...c.files.keys(), ...parent.keys()].filter(under));
			const same = (k: string) => {
				const [now, before] = [c.files.get(k), parent.get(k)];
				return now === before || (now && before && now.equals(before));
			};
			if (![...keys].every(same)) out.push(c);
		}
		return out;
	}

	// Server -----------------------------------------------------------------------

	async start(port = 0) {
		this.server = createServer((req, res) => this.handle(req, res).catch((e) => send(res, 500, { message: String(e) })));
		await new Promise<void>((resolve) => this.server!.listen(port, resolve));
		this.port = (this.server.address() as { port: number }).port;
	}

	async stop() {
		await new Promise((r) => this.server?.close(r));
	}

	/** The latest commit, for "saved in one commit" checks. */
	latest() {
		return this.commits.get(this.head)!;
	}

	private addCommit(parent: string | null, files: Map<string, Buffer>, message: string, author: string, login?: string) {
		const sha = createHash('sha1').update(randomBytes(16)).digest('hex');
		this.commits.set(sha, { sha, parent, files, message, author, login, date: new Date().toISOString() });
		return sha;
	}

	private async handle(req: IncomingMessage, res: ServerResponse) {
		const url = new URL(req.url!, this.url);
		const body = await readBody(req);
		const p = url.pathname;
		const repoBase = `/repos/${this.repo}`;

		// --- Feature 028: Bark's own latest release ---
		if (req.method === 'GET' && p === '/repos/barkhalla/bark-cms/releases/latest') {
			if (!this.latestBark) return send(res, 404, { message: 'Not Found' });
			return send(res, 200, { tag_name: this.latestBark, html_url: 'https://example.invalid/not-used' });
		}

		// --- OAuth (github.com) ---
		if (p === '/login/oauth/authorize') {
			const login = this.browserUser;
			if (!login) return send(res, 400, { message: 'no browser user' });
			const code = randomBytes(8).toString('hex');
			this.codes.set(code, this.tokenOf(login));
			const back = new URL(url.searchParams.get('redirect_uri')!);
			back.searchParams.set('code', code);
			back.searchParams.set('state', url.searchParams.get('state') ?? '');
			res.writeHead(302, { Location: back.toString() }).end();
			return;
		}
		if (p === '/login/oauth/access_token') {
			if (this.refuseNextCode) {
				this.refuseNextCode = false;
				return send(res, 200, { error: 'incorrect_client_credentials', error_description: 'The client_id and/or client_secret passed are incorrect.' });
			}
			const token = this.codes.get(body.code);
			this.codes.delete(body.code);
			return send(res, 200, token ? { access_token: token, token_type: 'bearer' } : { error: 'bad_verification_code', error_description: 'The code is invalid' });
		}

		// --- GitHub App manifest flow (feature 023): "Create GitHub App" is clicked at once ---
		if (p === '/settings/apps/new' && req.method === 'POST') {
			this.lastManifest = JSON.parse(body.manifest);
			const back = new URL(String(this.lastManifest!.redirect_url));
			back.searchParams.set('code', 'manifest-code');
			back.searchParams.set('state', url.searchParams.get('state') ?? '');
			res.writeHead(302, { Location: back.toString() }).end();
			return;
		}
		if (p === '/app-manifests/manifest-code/conversions' && req.method === 'POST') {
			return send(res, 201, {
				slug: 'bark-site',
				name: this.lastManifest?.name,
				client_id: 'Iv1.fakeclientid',
				client_secret: 'fake-client-secret',
				pem: '-----BEGIN RSA PRIVATE KEY-----\nnot kept\n-----END RSA PRIVATE KEY-----',
				html_url: `${this.url}/apps/bark-site`
			});
		}
		// Feature 060: a public app's page, found by the name Bark gave it
		if (p === '/apps/bark-barkhalla-site' && req.method === 'GET') return send(res, 200, { slug: 'bark-barkhalla-site', client_id: 'test-client' });
		if (p.startsWith('/users/') && req.method === 'GET') return send(res, 200, { login: p.slice(7), type: 'User' });

		// --- API (api.github.com) ---
		const token = (req.headers.authorization ?? '').replace(/^Bearer /, '');
		const user = this.users.get(token);
		if (!user) return send(res, 401, { message: 'Bad credentials' });
		const canRead = user.role !== 'none';
		const canWrite = ['admin', 'maintain', 'write'].includes(user.role);

		if (p === '/user') return send(res, 200, { login: user.login, name: user.name });

		// Feature 060: where the app is installed, as far as this person can see
		const seesApp = this.appInstalled && canRead;
		if (p === '/user/installations') {
			const installations = seesApp ? [{ id: 1, app_slug: 'bark-barkhalla-site', account: { login: this.owner }, repository_selection: 'selected' }] : [];
			return send(res, 200, { total_count: installations.length, installations });
		}
		if (p === '/user/installations/1/repositories' && seesApp) {
			return send(res, 200, { total_count: 1, repositories: [{ full_name: this.repo }] });
		}
		// A token of an app that isn't installed sees no repository
		if (!this.appInstalled) return send(res, 404, { message: 'Not Found' });

		if (p === repoBase && req.method === 'GET') {
			if (!canRead) return send(res, 404, { message: 'Not Found' });
			return send(res, 200, {
				full_name: this.repo,
				permissions: {
					admin: user.role === 'admin',
					maintain: ['admin', 'maintain'].includes(user.role),
					push: canWrite,
					triage: canWrite || user.role === 'triage',
					pull: true
				}
			});
		}
		if (!canRead) return send(res, 404, { message: 'Not Found' });

		if (p === '/graphql') {
			const [ref, dir] = String(body.variables.expression).split(':');
			const files = this.commits.get(ref === this.branch ? this.head : ref)!.files;
			const prefix = dir ? `${dir.replace(/\/$/, '')}/` : '';
			const entries = [...files.entries()]
				.filter(([path]) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
				// Like GitHub: binary blobs come back with text: null
				.map(([path, bytes]) => ({ name: path.slice(prefix.length), type: 'blob', object: { oid: gitBlobSha(bytes), text: bytes.includes(0) ? null : bytes.toString('utf8') } }));
			return send(res, 200, { data: { repository: { object: entries.length ? { entries } : null } } });
		}

		if (p.startsWith(`${repoBase}/contents/`) && req.method === 'GET') {
			const path = decodeURIComponent(p.slice(`${repoBase}/contents/`.length));
			const ref = url.searchParams.get('ref') ?? this.branch;
			const files = this.commits.get(ref === this.branch ? this.head : ref)?.files ?? new Map<string, Buffer>();
			const bytes = files.get(path);
			if (bytes === undefined) {
				// A folder: list its direct children, like GitHub does
				const prefix = `${path.replace(/\/$/, '')}/`;
				const children = [...files.entries()]
					.filter(([p]) => p.startsWith(prefix) && !p.slice(prefix.length).includes('/'))
					.map(([p, b]) => ({ type: 'file', name: p.slice(prefix.length), path: p, sha: gitBlobSha(b), size: b.length }));
				if (!children.length) return send(res, 404, { message: 'Not Found' });
				return send(res, 200, children);
			}
			if ((req.headers.accept ?? '').includes('raw')) {
				res.writeHead(200, { 'Content-Type': 'application/octet-stream' }).end(bytes);
				return;
			}
			return send(res, 200, { type: 'file', path, sha: gitBlobSha(bytes), content: bytes.toString('base64') });
		}

		// Feature 027: GET /git/trees/<branch>?recursive=1
		if (p.startsWith(`${repoBase}/git/trees/`) && req.method === 'GET') {
			const ref = decodeURIComponent(p.slice(`${repoBase}/git/trees/`.length));
			const files = this.commits.get(ref === this.branch ? this.head : ref)?.files;
			if (!files) return send(res, 404, { message: 'Not Found' });
			const tree = [...files.entries()].map(([path, b]) => ({ type: 'blob', path, sha: gitBlobSha(b), size: b.length }));
			return send(res, 200, { tree, truncated: false });
		}

		if (p === `${repoBase}/git/ref/heads/${this.branch}`) return send(res, 200, { object: { sha: this.head } });

		if (p.startsWith(`${repoBase}/git/commits/`) && req.method === 'GET') {
			const sha = p.split('/').pop()!;
			if (!this.commits.has(sha)) return send(res, 404, { message: 'Not Found' });
			this.trees.set(`tree-${sha}`, this.commits.get(sha)!.files);
			return send(res, 200, { sha, tree: { sha: `tree-${sha}` } });
		}

		if (!canWrite && req.method !== 'GET') return send(res, 403, { message: 'Resource not accessible by integration' });

		if (p === `${repoBase}/git/blobs` && req.method === 'POST') {
			const bytes = Buffer.from(body.content, body.encoding === 'base64' ? 'base64' : 'utf8');
			const sha = gitBlobSha(bytes);
			this.blobs.set(sha, bytes);
			return send(res, 201, { sha });
		}

		if (p === `${repoBase}/git/trees` && req.method === 'POST') {
			const files = new Map<string, Buffer>(this.trees.get(body.base_tree) ?? new Map());
			for (const item of body.tree) {
				if (item.sha === null) files.delete(item.path);
				else if (item.sha) files.set(item.path, this.blobs.get(item.sha)!);
				else files.set(item.path, Buffer.from(item.content, 'utf8'));
			}
			const sha = `tree-${randomBytes(6).toString('hex')}`;
			this.trees.set(sha, files);
			return send(res, 201, { sha });
		}

		if (p === `${repoBase}/git/commits` && req.method === 'POST') {
			const sha = this.addCommit(body.parents[0], this.trees.get(body.tree)!, body.message, user.name, user.login);
			return send(res, 201, { sha });
		}

		if (p === `${repoBase}/git/refs/heads/${this.branch}` && req.method === 'PATCH') {
			const commit = this.commits.get(body.sha)!;
			if (!body.force && commit.parent !== this.head) {
				return send(res, 422, { message: 'Update is not a fast forward' });
			}
			this.head = body.sha;
			return send(res, 200, { object: { sha: this.head } });
		}

		if (p === `${repoBase}/commits` && req.method === 'GET') {
			const path = url.searchParams.get('path') ?? '';
			return send(
				res,
				200,
				this.history(path).map((c) => ({
					sha: c.sha,
					commit: { message: c.message, author: { name: c.author, date: c.date } },
					// no avatar_url: tests stay offline, people show as their initial
					author: c.login ? { login: c.login, avatar_url: null } : null
				}))
			);
		}

		return send(res, 404, { message: `Fake GitHub has no route for ${req.method} ${p}` });
	}
}

function send(res: ServerResponse, status: number, data: unknown) {
	res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
}

async function readBody(req: IncomingMessage) {
	const chunks: Buffer[] = [];
	for await (const chunk of req) chunks.push(chunk as Buffer);
	const text = Buffer.concat(chunks).toString('utf8');
	if (!text) return {};
	try {
		return JSON.parse(text);
	} catch {
		return Object.fromEntries(new URLSearchParams(text));
	}
}

/** One fake GitHub per test run, shared by domain and @ui scenarios. */
export const fakeGitHub = new FakeGitHub();
