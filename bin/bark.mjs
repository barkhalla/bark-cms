#!/usr/bin/env node
// The `bark` command (feature 005). Used from any project that installed Bark:
//
//   bark dev   --content src/content [--port 5173]
//   bark build --base /admin [--out dist/admin] [--adapter netlify|vercel|amplify|node]
//   bark check --content src/content
//   bark init  (asks; or --repo, --branch, --site, --base, --content, --yes …)
//
// Bark builds and runs inside its OWN package folder (both SvelteKit adapters
// delete their output folders relative to the working directory) and then
// copies only its output into the project.
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG = resolve(dirname(realpathSync(fileURLToPath(import.meta.url))), '..');
const PROJECT = process.cwd();
const VITE = join(dirname(fileURLToPath(import.meta.resolve('vite/package.json'))), 'bin', 'vite.js');

const USAGE = `Bark ${JSON.parse(readFileSync(join(PKG, 'package.json'), 'utf8')).version}

Usage:
  bark dev   --content <dir> [--port <n>]
  bark build --base <path> [--out <dir>] [--adapter netlify|vercel|amplify|node]
             [--content <dir>] [--static <dir>]
  bark check --content <dir> [--strict]
  bark init  [--repo owner/name] [--branch main] [--site https://…] [--base /admin]
             [--content <dir>] [--out <dir>] [--host netlify|vercel|amplify|node]
             [--yes] [--no-install] [--skip-github]

  dev     edit the content in <dir> locally (no sign-in)
  build   build the CMS for a deploy; files go to <dir>, the CMS answers under <path>
  check   validate bark.config.yml and every entry (for CI); --strict makes
          the accessibility notes errors
  init    set Bark up in this project: config, package.json, GitHub App, secrets

  --adapter defaults to the host the build runs on: netlify (NETLIFY), vercel
  (VERCEL), amplify (AWS_APP_ID), otherwise node. --out is for netlify and node;
  vercel and amplify write where the host reads (.vercel/output, .amplify-hosting).
  --static: the site's built files, for a site without its own host output
  (default: dist, build or public, whichever exists).
  --content lets build read Settings → Site (live reload) from bark.config.yml.`;

class UsageError extends Error {}

const VALUE_FLAGS = ['content', 'port', 'base', 'out', 'adapter', 'repo', 'branch', 'site', 'static', 'host'];
/** Feature 023: flags of `bark init` that are on or off */
const SWITCHES = ['yes', 'no-install', 'skip-github', 'no-open', 'strict'];

function parse(argv) {
	const [command, ...rest] = argv;
	const flags = {};
	for (let i = 0; i < rest.length; i++) {
		const arg = rest[i];
		if (!arg.startsWith('--')) throw new UsageError(`Unexpected argument: ${arg}`);
		const [key, inline] = arg.slice(2).split('=');
		if (SWITCHES.includes(key)) {
			flags[key] = true;
			continue;
		}
		if (!VALUE_FLAGS.includes(key)) {
			throw new UsageError(`Unknown flag: --${key}`);
		}
		flags[key] = inline ?? rest[++i];
		if (flags[key] === undefined) throw new UsageError(`--${key} needs a value`);
	}
	return { command, flags };
}

/** "admin", "/admin/" → "/admin" (same rule as vite.config.ts) */
const normalizeBase = (base) => base.replace(/^\/*|\/*$/g, '').replace(/^(.+)$/, '/$1');

function run(args, env) {
	return new Promise((done, fail) => {
		const child = spawn(process.execPath, [VITE, ...args], {
			cwd: PKG,
			env: { ...process.env, ...env },
			stdio: 'inherit'
		});
		// Stopping `bark` (Ctrl+C, kill) must stop Vite too, or the port stays taken.
		for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
			process.on(signal, () => {
				child.kill(signal);
				process.exit(130);
			});
		}
		child.on('exit', (code) => (code === 0 ? done() : fail(new Error(`vite ${args[0]} failed (${code})`))));
	});
}

// --- commands -------------------------------------------------------------------

/**
 * Feature 025: the file storage keys from the project's .env and .env.local, and
 * nothing else from them. A variable already set in the shell wins.
 */
function bucketKeysFrom(dirs) {
	const keys = {};
	for (const dir of dirs) {
		for (const file of ['.env', '.env.local']) {
			const path = join(dir, file);
			if (!existsSync(path)) continue;
			for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
				const m = line.match(/^\s*(?:export\s+)?((?:S3|R2)_(?:ACCESS_KEY_ID|SECRET_ACCESS_KEY))\s*=\s*(.*?)\s*$/);
				if (m && !process.env[m[1]]) keys[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
			}
		}
	}
	return keys;
}

async function dev({ content, port = '5173' }) {
	if (!content) throw new UsageError('--content is required, e.g. --content src/content');
	const root = resolve(PROJECT, content);
	if (!existsSync(join(root, 'bark.config.yml'))) {
		throw new UsageError(`No bark.config.yml in ${root}`);
	}
	console.log(`[bark] editing ${root}`);
	const keys = bucketKeysFrom([PROJECT, root]);
	if (Object.keys(keys).length) console.log(`[bark] file storage keys from .env: ${Object.keys(keys).join(', ')}`);
	// Every `bark dev` runs Vite inside Bark's own folder; each edits its own
	// project (BARK_ROOT), so two can run at once (Vite 8 locks one per folder).
	await run(['dev', '--port', port, '--strictPort', '--bypass-lock'], {
		...keys,
		BARK_ROOT: root,
		BARK_BASE_PATH: '',
		GITHUB_REPO: '', // local mode, even if the shell has GitHub settings
		BARK_LOCAL: '1' // and say so explicitly (feature 011)
	});
}

const ADAPTERS = ['netlify', 'vercel', 'amplify', 'node'];

/** Feature 039: the host this build runs on, from the variables each one sets. */
const hostAdapter = (env = process.env) => (env.NETLIFY ? 'netlify' : env.VERCEL ? 'vercel' : env.AWS_APP_ID ? 'amplify' : 'node');

/** The content folder relative to the repository's top, or to the project without a checkout. */
function repoFolder(content) {
	const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: PROJECT, encoding: 'utf8' });
	const from = top.status === 0 ? top.stdout.trim() : PROJECT;
	const dir = resolve(PROJECT, content);
	return relative(realpathSync(from), existsSync(dir) ? realpathSync(dir) : dir).split(sep).join('/');
}

async function build({ base, out, adapter, content, static: staticDir }) {
	if (!base) throw new UsageError('--base is required, e.g. --base /admin');
	base = normalizeBase(base);
	adapter ??= hostAdapter();
	// Feature 053: where the content sits in the repository, for a CMS without GITHUB_REPO
	if (content && !process.env.BARK_CONTENT_DIR) process.env.BARK_CONTENT_DIR = repoFolder(content);
	if (!ADAPTERS.includes(adapter)) throw new UsageError(`Unknown adapter: ${adapter} (${ADAPTERS.join(', ')})`);
	if (adapter === 'vercel' || adapter === 'amplify') {
		const liveReload = await liveReloadSetting(content);
		return adapter === 'vercel' ? buildVercel(base, liveReload, staticDir) : buildAmplify(base, liveReload, staticDir);
	}
	if (!out) throw new UsageError('--out is required, e.g. --out dist/admin');

	const target = resolve(PROJECT, out);
	if (adapter === 'netlify' && base && !target.replace(/\/+$/, '').endsWith(base)) {
		throw new UsageError(`--out must end with the base path (${base}), e.g. dist${base}`);
	}

	// Feature 012: read the setting first, so a broken config fails before the slow build
	const liveReload = await liveReloadSetting(content);

	console.log(`[bark] building for ${adapter} under ${base || '/'}`);
	await run(['build'], { BARK_BASE_PATH: base, BARK_ADAPTER: adapter, NETLIFY: adapter === 'netlify' ? 'true' : '' });

	rmSync(target, { recursive: true, force: true });
	mkdirSync(target, { recursive: true });

	if (adapter === 'node') {
		cpSync(join(PKG, 'build'), target, { recursive: true });
		writeVersion(join(target, 'client'), liveReload);
		console.log(`[bark] Node server in ${out} — start it with: node ${out}`);
		return;
	}

	// Netlify: static files under the base path…
	cpSync(join(PKG, 'build', base), target, { recursive: true });
	writeVersion(target, liveReload);

	// …and the function, renamed so it can't clash with a SvelteKit site's own function.
	const from = join(PKG, '.netlify', 'v1');
	const to = join(PROJECT, '.netlify', 'v1');
	rmSync(join(to, 'bark'), { recursive: true, force: true });
	await bundleFunction(
		{ serverless: join(from, 'sveltekit', 'serverless.js'), 'server-sveltekit-render': join(from, 'sveltekit', 'server-sveltekit-render.js') },
		join(to, 'bark')
	);
	// The server code is ES modules; say so even if the project isn't "type": "module".
	writeFileSync(join(to, 'bark', 'package.json'), '{ "type": "module" }\n');
	mkdirSync(join(to, 'functions'), { recursive: true });
	const fn = readFileSync(join(from, 'functions', 'sveltekit-render.mjs'), 'utf8')
		.replaceAll('../sveltekit/', '../bark/')
		.replace('"name": "SvelteKit server"', '"name": "Bark CMS"');
	const fnFile = join(to, 'functions', 'bark-render.mjs');
	writeFileSync(fnFile, fn);
	await import(join(PKG, 'scripts', 'scope-netlify-function.mjs')).then((m) => m.scope(fnFile, base));
	mergeNetlifyConfig(join(from, 'config.json'), join(to, 'config.json'));

	console.log(`[bark] CMS files in ${out}, Netlify function in .netlify/v1/functions/bark-render.mjs`);
}

/**
 * The function's code with every package it imports (SvelteKit, Svelte, yaml…)
 * built in. On Netlify a bare import resolves from the project's node_modules,
 * where the site may have another SvelteKit (2.x on keenan-music-player:
 * "Package subpath './env' is not defined"). Bundled, only Node's own modules
 * are left to import. Bundled here, in Bark's folder, with Bark's versions.
 */
async function bundleFunction(input, to) {
	const { build } = await import('vite');
	await build({
		configFile: false,
		root: PKG,
		logLevel: 'warn',
		publicDir: false,
		ssr: { noExternal: true, target: 'node' },
		build: {
			ssr: true,
			outDir: to,
			emptyOutDir: true,
			target: 'node22',
			minify: false,
			sourcemap: false,
			copyPublicDir: false,
			rollupOptions: {
				input,
				output: { format: 'es', entryFileNames: '[name].js', chunkFileNames: 'chunks/[name]-[hash].js' }
			}
		}
	});
}

/** Feature 039: the site's own built files, for a site without its own host output. */
function siteFiles(staticDir) {
	if (staticDir) {
		const dir = resolve(PROJECT, staticDir);
		if (!existsSync(dir)) throw new UsageError(`--static ${staticDir}: no such folder (build the site first)`);
		return dir;
	}
	const found = ['dist', 'build', 'public'].map((d) => resolve(PROJECT, d)).find((d) => existsSync(d));
	if (!found) throw new UsageError('Build the site first, or say where its files are: --static <dir>');
	return found;
}

/** "/admin" → a route source for the CMS's own URLs; "" → every URL */
const baseSource = (base) => (base ? `^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:/.*)?$` : '^/.*$');

/**
 * Feature 039: Vercel's Build Output API (.vercel/output). Bark joins the site's
 * output when its build wrote one (a framework's Vercel adapter); otherwise the
 * site's files become the static files. Bark is one function, bundled with its
 * own packages; its routes come right after Vercel serves files, before the
 * site's own routes, so a framework's catch-all never takes the CMS's URLs.
 */
async function buildVercel(base, liveReload, staticDir) {
	const output = join(PROJECT, '.vercel', 'output');
	const configFile = join(output, 'config.json');
	const theirs = existsSync(configFile) ? JSON.parse(readFileSync(configFile, 'utf8')) : null;
	if (!theirs) {
		const site = siteFiles(staticDir);
		rmSync(output, { recursive: true, force: true });
		mkdirSync(output, { recursive: true });
		cpSync(site, join(output, 'static'), { recursive: true });
		console.log(`[bark] site files from ${site.slice(PROJECT.length + 1) || '.'}`);
	}

	console.log(`[bark] building for vercel under ${base || '/'}`);
	await run(['build'], { BARK_BASE_PATH: base, BARK_ADAPTER: 'vercel', NETLIFY: '', VERCEL: '1' });

	const from = join(PKG, '.vercel', 'output');
	const staticTo = join(output, 'static', ...base.split('/').filter(Boolean));
	if (base) rmSync(staticTo, { recursive: true, force: true });
	cpSync(join(from, 'static', ...base.split('/').filter(Boolean)), staticTo, { recursive: true });
	writeVersion(staticTo, liveReload);

	const fn = join(output, 'functions', '__bark.func');
	rmSync(fn, { recursive: true, force: true });
	const catchall = join(from, 'functions', '![-]', 'catchall.func');
	// where the adapter put the entry depends on where the packages are installed
	const vc = JSON.parse(readFileSync(join(catchall, '.vc-config.json'), 'utf8'));
	await bundleFunction({ index: join(catchall, vc.handler) }, fn);
	writeFileSync(join(fn, 'package.json'), '{ "type": "module" }\n');
	writeFileSync(join(fn, '.vc-config.json'), JSON.stringify({ ...vc, handler: 'index.js', framework: undefined }, null, '\t') + '\n');

	const ours = [
		{ src: `^${base}/_app/immutable/.+`, headers: { 'cache-control': 'public, immutable, max-age=31536000' }, continue: true },
		{ src: baseSource(base), dest: '/__bark' }
	];
	const routes = (theirs?.routes ?? [{ handle: 'filesystem' }]).filter((r) => r.dest !== '/__bark' && !(r.continue && r.src === ours[0].src));
	const at = routes.findIndex((r) => r.handle === 'filesystem');
	const merged = at < 0 ? [ours[0], { handle: 'filesystem' }, ours[1], ...routes] : [ours[0], ...routes.slice(0, at + 1), ours[1], ...routes.slice(at + 1)];
	// a static site's own 404 page, as its host would serve it
	if (!theirs && existsSync(join(output, 'static', '404.html'))) merged.push({ handle: 'error' }, { status: 404, src: '^(?!/__bark).*$', dest: '/404.html' });
	writeFileSync(configFile, JSON.stringify({ version: 3, ...theirs, routes: merged }, null, '\t') + '\n');

	console.log(`[bark] CMS in .vercel/output: function __bark, files under static${base}`);
}

/** Bark's variables, for a host whose compute doesn't get the project's variables at run time. */
const RUNTIME_VARS = [
	'GITHUB_REPO', 'GITHUB_BRANCH', 'GITHUB_CONTENT_DIR', 'GITHUB_API_URL', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET',
	'SESSION_SECRET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY',
	'BARK_RELEASES_URL', 'ORIGIN'
];

/**
 * Feature 039: AWS Amplify Hosting (.amplify-hosting). Amplify runs one Node
 * server, the "default" compute; Bark's Node build goes there, bundled, and its
 * files under static/<base>. Amplify gives one compute per app, so a site that
 * renders on Amplify itself needs a second Amplify app for the CMS.
 */
async function buildAmplify(base, liveReload, staticDir) {
	const output = join(PROJECT, '.amplify-hosting');
	const manifestFile = join(output, 'deploy-manifest.json');
	const theirs = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : null;
	const ourCompute = existsSync(join(output, 'compute', 'default', 'bark-env.json'));
	if (theirs?.computeResources?.length && !ourCompute) {
		throw new UsageError(
			'This site already runs its own server on Amplify, and Amplify allows one per app. Put the CMS in a second Amplify app (bark build --base /).'
		);
	}
	if (!theirs) {
		const site = base ? siteFiles(staticDir) : null;
		rmSync(output, { recursive: true, force: true });
		mkdirSync(join(output, 'static'), { recursive: true });
		if (site) cpSync(site, join(output, 'static'), { recursive: true });
		if (site) console.log(`[bark] site files from ${site.slice(PROJECT.length + 1) || '.'}`);
	}

	console.log(`[bark] building for amplify under ${base || '/'}`);
	await run(['build'], { BARK_BASE_PATH: base, BARK_ADAPTER: 'node', NETLIFY: '' });

	const built = join(PKG, 'build');
	const staticTo = join(output, 'static', ...base.split('/').filter(Boolean));
	if (base) rmSync(staticTo, { recursive: true, force: true });
	cpSync(join(built, 'client', ...base.split('/').filter(Boolean)), staticTo, { recursive: true });
	writeVersion(staticTo, liveReload);

	const compute = join(output, 'compute', 'default');
	rmSync(compute, { recursive: true, force: true });
	await bundleFunction({ server: join(built, 'index.js') }, compute);
	cpSync(join(built, 'client'), join(compute, 'client'), { recursive: true });
	if (existsSync(join(built, 'prerendered'))) cpSync(join(built, 'prerendered'), join(compute, 'prerendered'), { recursive: true });
	writeFileSync(join(compute, 'package.json'), '{ "type": "module" }\n');
	// Amplify's compute doesn't see the app's variables at run time: keep Bark's,
	// and only Bark's, next to the server (never under static/).
	const vars = Object.fromEntries(RUNTIME_VARS.filter((k) => process.env[k]).map((k) => [k, process.env[k]]));
	writeFileSync(join(compute, 'bark-env.json'), JSON.stringify(vars) + '\n', { mode: 0o600 });
	writeFileSync(
		join(compute, 'index.js'),
		`import { readFileSync } from 'node:fs';
const vars = JSON.parse(readFileSync(new URL('./bark-env.json', import.meta.url), 'utf8'));
for (const [k, v] of Object.entries(vars)) process.env[k] ??= v;
process.env.PORT ??= '3000';
process.env.BODY_SIZE_LIMIT ??= '5M';
if (!process.env.ORIGIN) {
	process.env.PROTOCOL_HEADER ??= 'x-forwarded-proto';
	process.env.HOST_HEADER ??= 'x-forwarded-host';
}
await import('./server.js');
`
	);

	const compute_ = { kind: 'Compute', src: 'default' };
	const ours = [
		{ path: `${base}/_app/immutable/*`, target: { kind: 'Static', cacheControl: 'public, max-age=31536000, immutable' } },
		{ path: `${base}/*.*`, target: { kind: 'Static' }, fallback: compute_ },
		...(base ? [{ path: base, target: compute_ }] : []),
		{ path: `${base}/*`, target: compute_ }
	];
	const isOurs = (r) => r.path === base || r.path.startsWith(`${base}/`);
	const rest = base ? (theirs?.routes ?? [{ path: '/*', target: { kind: 'Static' } }]).filter((r) => !isOurs(r)) : [];
	const version = JSON.parse(readFileSync(join(PKG, 'package.json'), 'utf8')).version;
	const manifest = {
		version: 1,
		framework: theirs?.framework ?? { name: 'bark-cms', version },
		...theirs,
		routes: [...ours, ...rest],
		computeResources: [{ name: 'default', runtime: 'nodejs22.x', entrypoint: 'index.js' }]
	};
	writeFileSync(manifestFile, JSON.stringify(manifest, null, '\t') + '\n');
	console.log(`[bark] CMS in .amplify-hosting: compute "default", files under static${base || '/'}`);
	if (Object.keys(vars).length) console.log(`[bark] variables for the server: ${Object.keys(vars).join(', ')}`);
}

/**
 * Feature 012: Settings → Site → Live reload, from the project's bark.config.yml.
 * Feature 040: with `site: { demo: true }`, the content goes into Bark's server
 * as the demo's starting point; without it, an earlier build's copy is removed.
 */
async function liveReloadSetting(content) {
	const demoFile = join(PKG, 'bark-demo', 'snapshot.json');
	rmSync(dirname(demoFile), { recursive: true, force: true });
	if (!content) {
		console.log('[bark] live reload: off (add --content <dir> so the build can read Settings → Site)');
		return false;
	}
	const { tsImport } = await import('tsx/esm/api');
	const cms = await tsImport(join(PKG, 'src/lib/server/cms/index.ts'), import.meta.url);
	let config;
	try {
		config = await cms.loadConfig(new cms.LocalFiles(resolve(PROJECT, content)));
	} catch (e) {
		throw new UsageError(`${content}/bark.config.yml: ${e.message}`);
	}
	console.log(`[bark] live reload: ${config.site.liveReload ? 'on' : 'off'}`);
	if (config.site.demo) {
		const snapshot = await cms.snapshotOf(resolve(PROJECT, content));
		const text = JSON.stringify(snapshot);
		mkdirSync(dirname(demoFile), { recursive: true });
		writeFileSync(demoFile, text);
		const mb = (Buffer.byteLength(text) / 1024 / 1024).toFixed(1);
		console.log(`[bark] demo: on (${snapshot.files.length} files, ${mb} MB)`);
		if (Number(mb) > 20) console.warn('[bark] demo: the content is large; every demo visitor loads it');
	}
	return config.site.liveReload;
}

/**
 * Next to live-reload.js (a static file of Bark): the deploy id and the setting.
 * Open pages of the site compare the id and reload when it changes.
 */
function writeVersion(dir, liveReload) {
	const env = process.env;
	const id = env.DEPLOY_ID || env.VERCEL_DEPLOYMENT_ID || (env.AWS_JOB_ID && `${env.AWS_BRANCH}-${env.AWS_JOB_ID}`) || env.COMMIT_REF || randomUUID();
	writeFileSync(join(dir, 'version.json'), JSON.stringify({ id, liveReload }) + '\n');
}

/** Keep the project's own Netlify settings and add Bark's cache headers. */
function mergeNetlifyConfig(fromFile, toFile) {
	if (!existsSync(fromFile)) return;
	const ours = JSON.parse(readFileSync(fromFile, 'utf8'));
	const theirs = existsSync(toFile) ? JSON.parse(readFileSync(toFile, 'utf8')) : {};
	const headers = [...(theirs.headers ?? [])];
	for (const h of ours.headers ?? []) {
		if (!headers.some((x) => x.for === h.for)) headers.push(h);
	}
	writeFileSync(toFile, JSON.stringify({ ...theirs, headers }, null, '\t'));
}

async function check({ content, strict }) {
	if (!content) throw new UsageError('--content is required, e.g. --content src/content');
	const { tsImport } = await import('tsx/esm/api');
	const cms = await tsImport(join(PKG, 'src/lib/server/cms/index.ts'), import.meta.url);
	const problems = await cms.checkContent(new cms.LocalFiles(resolve(PROJECT, content)), { strict: !!strict });
	if (problems.errors.length) {
		for (const e of problems.errors) console.error(`✗ ${e}`);
		console.error(`\n${problems.errors.length} problem(s) in ${content}`);
		process.exit(1);
	}
	console.log(`✓ ${problems.collections} collections, ${problems.entries} entries`);
	for (const n of problems.notes ?? []) console.log(`  · ${n}`);
}

// --- main -----------------------------------------------------------------------

try {
	const { command, flags } = parse(process.argv.slice(2));
	if (command === 'dev') await dev(flags);
	else if (command === 'build') await build(flags);
	else if (command === 'check') await check(flags);
	else if (command === 'init') {
		const { init, InitError } = await import('./init.mjs');
		try {
			await init(PROJECT, flags);
		} catch (e) {
			if (e instanceof InitError) throw new UsageError(e.message);
			throw e;
		}
	}
	else throw new UsageError(command ? `Unknown command: ${command}` : 'No command given');
} catch (e) {
	if (e instanceof UsageError) {
		console.error(`bark: ${e.message}\n\n${USAGE}`);
		process.exit(2);
	}
	console.error(`bark: ${e.message}`);
	process.exit(1);
}
