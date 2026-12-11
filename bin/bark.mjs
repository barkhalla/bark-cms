#!/usr/bin/env node
// The `bark` command (feature 005). Used from any project that installed Bark:
//
//   bark dev   --content src/content [--port 5173]
//   bark build --base /admin --out dist/admin [--adapter netlify|node]
//   bark check --content src/content
//   bark init  (asks; or --repo, --branch, --site, --base, --content, --yes …)
//
// Bark builds and runs inside its OWN package folder (both SvelteKit adapters
// delete their output folders relative to the working directory) and then
// copies only its output into the project.
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG = resolve(dirname(realpathSync(fileURLToPath(import.meta.url))), '..');
const PROJECT = process.cwd();
const VITE = join(dirname(fileURLToPath(import.meta.resolve('vite/package.json'))), 'bin', 'vite.js');

const USAGE = `Bark ${JSON.parse(readFileSync(join(PKG, 'package.json'), 'utf8')).version}

Usage:
  bark dev   --content <dir> [--port <n>]
  bark build --base <path> --out <dir> [--adapter netlify|node] [--content <dir>]
  bark check --content <dir>
  bark init  [--repo owner/name] [--branch main] [--site https://…] [--base /admin]
             [--content <dir>] [--out <dir>] [--yes] [--no-install] [--skip-github]

  dev     edit the content in <dir> locally (no sign-in)
  build   build the CMS for a deploy; files go to <dir>, the CMS answers under <path>
  check   validate bark.config.yml and every entry (for CI)
  init    set Bark up in this project: config, package.json, GitHub App, secrets

  --adapter defaults to netlify when NETLIFY is set, otherwise node.
  --content lets build read Settings → Site (live reload) from bark.config.yml.`;

class UsageError extends Error {}

const VALUE_FLAGS = ['content', 'port', 'base', 'out', 'adapter', 'repo', 'branch', 'site'];
/** Feature 023: flags of `bark init` that are on or off */
const SWITCHES = ['yes', 'no-install', 'skip-github', 'no-open'];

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

async function build({ base, out, adapter, content }) {
	if (!base) throw new UsageError('--base is required, e.g. --base /admin');
	if (!out) throw new UsageError('--out is required, e.g. --out dist/admin');
	base = normalizeBase(base);
	adapter ??= process.env.NETLIFY ? 'netlify' : 'node';
	if (!['netlify', 'node'].includes(adapter)) throw new UsageError(`Unknown adapter: ${adapter}`);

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
	await bundleFunction(join(from, 'sveltekit'), join(to, 'bark'));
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
async function bundleFunction(from, to) {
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
				input: {
					serverless: join(from, 'serverless.js'),
					'server-sveltekit-render': join(from, 'server-sveltekit-render.js')
				},
				output: { format: 'es', entryFileNames: '[name].js', chunkFileNames: 'chunks/[name]-[hash].js' }
			}
		}
	});
}

/** Feature 012: Settings → Site → Live reload, from the project's bark.config.yml. */
async function liveReloadSetting(content) {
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
	return config.site.liveReload;
}

/**
 * Next to live-reload.js (a static file of Bark): the deploy id and the setting.
 * Open pages of the site compare the id and reload when it changes.
 */
function writeVersion(dir, liveReload) {
	const id = process.env.DEPLOY_ID || process.env.COMMIT_REF || randomUUID();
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

async function check({ content }) {
	if (!content) throw new UsageError('--content is required, e.g. --content src/content');
	const { tsImport } = await import('tsx/esm/api');
	const cms = await tsImport(join(PKG, 'src/lib/server/cms/index.ts'), import.meta.url);
	const problems = await cms.checkContent(new cms.LocalFiles(resolve(PROJECT, content)));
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
