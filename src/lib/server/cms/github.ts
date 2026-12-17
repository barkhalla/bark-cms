import {
	ConflictError,
	gitBlobSha,
	joinPath,
	type BinaryEntry,
	type Change,
	type Expect,
	type FileEntry,
	type Files,
	type ListedFile
} from './files';

export type Role = 'admin' | 'editor';

export interface GitHubRepo {
	/** "owner/name" */
	repo: string;
	branch: string;
	/** Content root inside the repository, e.g. "src/content". "" = repository root. */
	dir: string;
	/** REST base URL, https://api.github.com (GraphQL lives at `${api}/graphql`). */
	api: string;
}

const headers = (token: string) => ({
	Authorization: `Bearer ${token}`,
	Accept: 'application/vnd.github+json',
	'X-GitHub-Api-Version': '2022-11-28'
});

/** GitHub rejected the token (expired or revoked). */
export class GitHubAuthError extends Error {}

async function call<T>(
	api: string,
	token: string,
	method: string,
	path: string,
	body?: unknown
): Promise<{ status: number; data: T }> {
	const res = await fetch(api + path, {
		method,
		headers: {
			...headers(token),
			...(body ? { 'Content-Type': 'application/json' } : {})
		},
		body: body ? JSON.stringify(body) : undefined
	});
	if (res.status === 401) throw new GitHubAuthError('GitHub sign-in expired');
	const text = await res.text();
	return { status: res.status, data: (text ? JSON.parse(text) : null) as T };
}

/**
 * Files in a GitHub repository, read and written with the signed-in person's
 * token: every commit is authored by them (FR-205), and GitHub enforces their
 * permissions as a second line of defence.
 */
export class GitHubFiles implements Files {
	constructor(
		readonly repo: GitHubRepo,
		private readonly token: string
	) {}

	private full(path: string) {
		return joinPath(this.repo.dir, path);
	}

	private rest<T>(method: string, path: string, body?: unknown) {
		return call<T>(this.repo.api, this.token, method, `/repos/${this.repo.repo}${path}`, body);
	}

	async read(path: string, ref = this.repo.branch): Promise<FileEntry | null> {
		const { status, data } = await this.rest<{ type: string; content?: string; sha: string }>(
			'GET',
			`/contents/${encodePath(this.full(path))}?ref=${encodeURIComponent(ref)}`
		);
		if (status === 404 || data?.type !== 'file') return null;
		if (status !== 200) throw new Error(`GitHub: reading ${path} failed (${status})`);
		return { path, text: Buffer.from(data.content ?? '', 'base64').toString('utf8'), sha: data.sha };
	}

	/** Raw bytes: works for files up to 100 MB, unlike the base64 JSON (1 MB). */
	async readBytes(path: string): Promise<BinaryEntry | null> {
		const res = await fetch(
			`${this.repo.api}/repos/${this.repo.repo}/contents/${encodePath(this.full(path))}?ref=${encodeURIComponent(this.repo.branch)}`,
			{ headers: { ...headers(this.token), Accept: 'application/vnd.github.raw+json' } }
		);
		if (res.status === 401) throw new GitHubAuthError('GitHub sign-in expired');
		if (res.status === 404) return null;
		if (res.status !== 200) throw new Error(`GitHub: reading ${path} failed (${res.status})`);
		const bytes = Buffer.from(await res.arrayBuffer());
		return { path, bytes, sha: gitBlobSha(bytes) };
	}

	async list(dir: string): Promise<ListedFile[]> {
		const { status, data } = await this.rest<{ type: string; name: string; sha: string; size: number }[]>(
			'GET',
			`/contents/${encodePath(this.full(dir))}?ref=${encodeURIComponent(this.repo.branch)}`
		);
		if (status === 404) return [];
		if (status !== 200) throw new Error(`GitHub: listing ${dir} failed (${status})`);
		if (!Array.isArray(data)) return []; // a file, not a folder
		return data
			.filter((e) => e.type === 'file')
			.map((e) => ({ path: joinPath(dir, e.name), sha: e.sha, size: e.size }));
	}

	/** Feature 027: one request for the branch's whole tree, then the files under `dir`. */
	async listAll(dir: string): Promise<ListedFile[]> {
		const { status, data } = await this.rest<{ tree: { type: string; path: string; sha: string; size?: number }[]; truncated?: boolean }>(
			'GET',
			`/git/trees/${encodeURIComponent(this.repo.branch)}?recursive=1`
		);
		if (status === 404) return [];
		if (status !== 200) throw new Error(`GitHub: listing ${dir} failed (${status})`);
		const prefix = `${this.full(dir).replace(/\/$/, '')}/`;
		return data.tree
			.filter((e) => e.type === 'blob' && e.path.startsWith(prefix))
			.map((e) => ({ path: joinPath(dir, e.path.slice(prefix.length)), sha: e.sha, size: e.size ?? 0 }));
	}

	/** One GraphQL request returns every file in the folder with its text. */
	async readDir(dir: string): Promise<FileEntry[]> {
		const [owner, name] = this.repo.repo.split('/');
		const { status, data } = await call<GraphQLTree>(this.repo.api, this.token, 'POST', '/graphql', {
			query: TREE_QUERY,
			variables: { owner, name, expression: `${this.repo.branch}:${this.full(dir)}` }
		});
		if (status !== 200) throw new Error(`GitHub: listing ${dir} failed (${status})`);
		const entries = data?.data?.repository?.object?.entries ?? [];
		return entries
			.filter((e) => e.type === 'blob' && e.object?.text != null)
			.map((e) => ({ path: joinPath(dir, e.name), text: e.object!.text!, sha: e.object!.oid }));
	}

	/** All changes become ONE commit via the Git Data API. */
	async commit(changes: Change[], message: string, expect: Expect = {}): Promise<void> {
		const ref = await this.rest<{ object: { sha: string } }>(
			'GET',
			`/git/ref/heads/${encodeURIComponent(this.repo.branch)}`
		);
		if (ref.status !== 200) throw new Error(`GitHub: branch ${this.repo.branch} not found`);
		const head = ref.data.object.sha;

		for (const [path, sha] of Object.entries(expect)) {
			const current = await this.read(path, head);
			if ((current?.sha ?? null) !== sha) throw new ConflictError(path);
		}

		const base = await this.rest<{ tree: { sha: string } }>('GET', `/git/commits/${head}`);
		const items = [];
		for (const c of changes) {
			const path = this.full(c.path);
			if ('delete' in c) items.push({ path, mode: '100644', type: 'blob', sha: null });
			else if ('text' in c) items.push({ path, mode: '100644', type: 'blob', content: c.text });
			else {
				// Binary files (feature 009) can't be sent as tree content: upload a blob first.
				const blob = await this.rest<{ sha: string }>('POST', '/git/blobs', {
					content: Buffer.from(c.bytes).toString('base64'),
					encoding: 'base64'
				});
				if (blob.status !== 201) throw new Error(`GitHub: uploading ${c.path} failed (${blob.status})`);
				items.push({ path, mode: '100644', type: 'blob', sha: blob.data.sha });
			}
		}
		const tree = await this.rest<{ sha: string }>('POST', '/git/trees', {
			base_tree: base.data.tree.sha,
			tree: items
		});
		const commit = await this.rest<{ sha: string }>('POST', '/git/commits', {
			message,
			tree: tree.data.sha,
			parents: [head]
		});
		const update = await this.rest(
			'PATCH',
			`/git/refs/heads/${encodeURIComponent(this.repo.branch)}`,
			{ sha: commit.data.sha, force: false }
		);
		// Someone pushed between our read and our write: refuse, don't force.
		if (update.status === 422 || update.status === 409) {
			throw new ConflictError(Object.keys(expect)[0] ?? changes[0].path);
		}
		if (update.status !== 200) throw new Error(`GitHub: commit failed (${update.status})`);
	}
}

// --- sign-in & roles -----------------------------------------------------------

/**
 * FR-203: Maintain/Admin → admin, Write → editor, anything else → no access.
 * Uses the `permissions` GitHub returns for the signed-in person on the repo.
 */
export function roleFrom(
	permissions: { admin?: boolean; maintain?: boolean; push?: boolean } | undefined
): Role | null {
	if (permissions?.admin || permissions?.maintain) return 'admin';
	if (permissions?.push) return 'editor';
	return null;
}

export async function fetchRole(repo: GitHubRepo, token: string): Promise<Role | null> {
	const { status, data } = await call<{ permissions?: Record<string, boolean> }>(
		repo.api,
		token,
		'GET',
		`/repos/${repo.repo}`
	);
	return status === 200 ? roleFrom(data.permissions) : null;
}

/**
 * Feature 060: whether Bark's GitHub App is installed on the repository, as far as the
 * signed-in person can see. Null when GitHub doesn't say.
 */
export async function appInstalled(repo: GitHubRepo, token: string): Promise<boolean | null> {
	type Installations = { installations?: { id: number; account?: { login?: string }; repository_selection?: string }[] };
	type Repositories = { total_count?: number; repositories?: { full_name: string }[] };
	const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
	const owner = repo.repo.split('/')[0];
	const list = await call<Installations>(repo.api, token, 'GET', '/user/installations?per_page=100');
	if (list.status !== 200) return null;
	for (const { id, account, repository_selection } of list.data.installations ?? []) {
		if (!same(account?.login ?? '', owner)) continue;
		if (repository_selection === 'all') return true;
		for (let page = 1; page <= 10; page++) {
			const { status, data } = await call<Repositories>(repo.api, token, 'GET', `/user/installations/${id}/repositories?per_page=100&page=${page}`);
			if (status !== 200) return null;
			if (data.repositories?.some((r) => same(r.full_name, repo.repo))) return true;
			if (page * 100 >= (data.total_count ?? 0)) break;
		}
	}
	return false;
}

export type NoAccess = 'no-access' | 'not-installed' | 'maybe-not-installed';

/**
 * Feature 060: what to tell someone GitHub gave no role. The repository's owner always has
 * access, so for them a missing app is certain; for anyone else it's one of two reasons.
 */
export async function whyNoAccess(repo: GitHubRepo, token: string): Promise<NoAccess> {
	try {
		if ((await appInstalled(repo, token)) !== false) return 'no-access';
		const { login } = await fetchUser(repo.api, token);
		return login.toLowerCase() === repo.repo.split('/')[0].toLowerCase() ? 'not-installed' : 'maybe-not-installed';
	} catch {
		return 'no-access';
	}
}

export async function fetchUser(api: string, token: string) {
	const { data } = await call<{ login: string; name: string | null; avatar_url?: string | null }>(api, token, 'GET', '/user');
	return { login: data.login, name: data.name || data.login, avatar: data.avatar_url ?? null };
}

export async function exchangeCode(opts: {
	web: string;
	clientId: string;
	clientSecret: string;
	code: string;
	redirectUri: string;
}): Promise<string> {
	const res = await fetch(`${opts.web}/login/oauth/access_token`, {
		method: 'POST',
		headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
		body: JSON.stringify({
			client_id: opts.clientId,
			client_secret: opts.clientSecret,
			code: opts.code,
			redirect_uri: opts.redirectUri
		})
	});
	const data = (await res.json()) as { access_token?: string; error_description?: string };
	if (!data.access_token) throw new Error(data.error_description ?? 'GitHub sign-in failed');
	return data.access_token;
}

/** Commits that touched a file (or anything in a folder; "" = the content root), newest first (US4). */
export async function fetchHistory(repo: GitHubRepo, token: string, path: string, perPage = 20) {
	const full = joinPath(repo.dir, path);
	const { data } = await call<
		{
			sha: string;
			commit: { message: string; author: { name: string; date: string } };
			/** the GitHub account, when the commit's email belongs to one */
			author?: { login: string; avatar_url: string } | null;
		}[]
	>(
		repo.api,
		token,
		'GET',
		`/repos/${repo.repo}/commits?sha=${encodeURIComponent(repo.branch)}${full ? `&path=${encodeURIComponent(full)}` : ''}&per_page=${perPage}`
	);
	return (data ?? []).map((c) => ({
		sha: c.sha,
		message: c.commit.message.split('\n')[0],
		author: c.commit.author.name,
		login: c.author?.login ?? null,
		avatar: c.author?.avatar_url ?? null,
		date: c.commit.author.date
	}));
}

// --- internals ------------------------------------------------------------------

const TREE_QUERY = `query ($owner: String!, $name: String!, $expression: String!) {
  repository(owner: $owner, name: $name) {
    object(expression: $expression) {
      ... on Tree { entries { name type object { ... on Blob { oid text } } } }
    }
  }
}`;

interface GraphQLTree {
	data?: {
		repository?: {
			object?: {
				entries?: { name: string; type: string; object?: { oid: string; text?: string | null } }[];
			} | null;
		};
	};
}

function encodePath(path: string) {
	return path.split('/').map(encodeURIComponent).join('/');
}
