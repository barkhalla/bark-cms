// Feature 053: the repository, branch and content folder the host's build knows about.

export type HostRepo = { repo: string; branch?: string; dir?: string };
type Env = Record<string, string | undefined>;

const onGitHub = (url = '') => url.match(/^(?:https:\/\/|git@)github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
const folder = (dir = '') => dir.replace(/^\.?\/+|\/+$/g, '').replace(/^\.$/, '');

/** Read while the host builds (FR-5301, FR-5302, FR-5304, FR-5305). */
export function fromHost(env: Env): HostRepo | null {
	let repo: string | undefined;
	let branch: string | undefined;
	if (env.NETLIFY) {
		const m = onGitHub(env.REPOSITORY_URL);
		if (m) repo = `${m[1]}/${m[2]}`;
		if (env.CONTEXT === 'production') branch = env.BRANCH;
	} else if (env.VERCEL) {
		if (env.VERCEL_GIT_PROVIDER === 'github' && env.VERCEL_GIT_REPO_OWNER && env.VERCEL_GIT_REPO_SLUG) {
			repo = `${env.VERCEL_GIT_REPO_OWNER}/${env.VERCEL_GIT_REPO_SLUG}`;
		}
		if (env.VERCEL_ENV === 'production') branch = env.VERCEL_GIT_COMMIT_REF;
	} else if (env.AWS_APP_ID) {
		const m = onGitHub(env.AWS_CLONE_URL);
		if (m) repo = `${m[1]}/${m[2]}`;
	}
	if (!repo) return null;
	const dir = folder(env.BARK_CONTENT_DIR);
	return { repo, ...(branch ? { branch } : {}), ...(dir ? { dir } : {}) };
}

/** What the CMS edits: its own variables first (FR-5303), then what the build wrote. */
export function repoSettings(env: Env, built: HostRepo | null): { repo: string; branch: string; dir: string } | null {
	const host = env.GITHUB_REPO ? null : built;
	const repo = env.GITHUB_REPO || host?.repo;
	if (!repo) return null;
	return { repo, branch: env.GITHUB_BRANCH || host?.branch || 'main', dir: folder(env.GITHUB_CONTENT_DIR ?? host?.dir) };
}
