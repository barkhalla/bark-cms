// `bark init` (feature 023): sets Bark up in a project in one go. It writes a
// starter bark.config.yml from the content it finds, adds Bark to package.json,
// creates the GitHub App through GitHub's manifest flow, and hands over the
// secrets: to Netlify when its CLI is there, else printed once.
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const GITHUB_WEB = process.env.BARK_GITHUB_WEB || 'https://github.com'; // tests point both at a fake
const GITHUB_API = process.env.BARK_GITHUB_API || 'https://api.github.com';
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.astro', '.svelte-kit', '.netlify', '.vercel', '.next', '.vscode', 'coverage']);
const DATA_DIRS = /^(content|data|i18n|locales?|lang|langs|translations|messages)$/i;
const NAME = /^[A-Za-z0-9_-]+$/;
// Feature 050: the site gets the Bark that ran init, by its release tag
const VERSION = JSON.parse(readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf8')).version;

export class InitError extends Error {}

// --- asking ------------------------------------------------------------------------

/** Questions with a default; with --yes, or without a terminal, the default is the answer. */
function asker(yes) {
	const interactive = !yes && process.stdin.isTTY;
	const rl = interactive ? createInterface({ input: process.stdin, output: process.stdout }) : null;
	return {
		async text(question, fallback) {
			if (!rl) return fallback ?? '';
			const answer = (await rl.question(`${question}${fallback ? ` (${fallback})` : ''}: `)).trim();
			return answer || fallback || '';
		},
		async yesNo(question, fallback = true) {
			if (!rl) return fallback;
			const answer = (await rl.question(`${question} ${fallback ? '[Y/n]' : '[y/N]'} `)).trim().toLowerCase();
			return answer ? answer.startsWith('y') : fallback;
		},
		close: () => rl?.close()
	};
}

// --- what the project already says ------------------------------------------------

const git = (project, ...args) => {
	try {
		return execFileSync('git', args, { cwd: project, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
	} catch {
		return '';
	}
};

/** "https://github.com/a/b.git", "git@github.com:a/b.git" → "a/b" */
export function repoOf(url) {
	return url.match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?\/?$/)?.[1] ?? '';
}

function readJson(file) {
	return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
}

/** The site's public URL, from the framework's config or package.json. */
function siteUrlOf(project, pkg) {
	for (const name of readdirSync(project)) {
		if (!/^(astro|vite|svelte)\.config\.(mjs|js|ts|cjs)$/.test(name)) continue;
		const found = readFileSync(join(project, name), 'utf8').match(/\bsite\s*:\s*['"`](https?:\/\/[^'"`]+)['"`]/);
		if (found) return found[1].replace(/\/+$/, '');
	}
	return typeof pkg?.homepage === 'string' && /^https?:\/\//.test(pkg.homepage) ? pkg.homepage.replace(/\/+$/, '') : '';
}

/** Where the site's build writes its files: netlify.toml's publish, else the framework's folder. */
function outputOf(project, pkg) {
	const toml = join(project, 'netlify.toml');
	const publish = existsSync(toml) && readFileSync(toml, 'utf8').match(/^\s*publish\s*=\s*["']([^"']+)["']/m);
	if (publish) return publish[1].replace(/^\.\//, '').replace(/\/+$/, '');
	const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
	return deps['@sveltejs/kit'] ? 'build' : 'dist';
}

/** Feature 039: the host, from the files each one reads; null when none is there. */
export function hostOf(project) {
	if (existsSync(join(project, 'netlify.toml')) || existsSync(join(project, '.netlify'))) return 'netlify';
	if (existsSync(join(project, 'vercel.json')) || existsSync(join(project, '.vercel'))) return 'vercel';
	if (existsSync(join(project, 'amplify.yml'))) return 'amplify';
	return null;
}

export const HOSTS = {
	netlify: { name: 'Netlify', ignore: '.netlify', vars: 'Netlify → Site configuration → Environment variables' },
	vercel: { name: 'Vercel', ignore: '.vercel', vars: 'Vercel → your project → Settings → Environment Variables' },
	amplify: { name: 'AWS Amplify', ignore: '.amplify-hosting', vars: 'Amplify → your app → Hosting → Environment variables' },
	node: { name: 'your server', ignore: null, vars: "your server's environment" }
};

/** Feature 039: Amplify builds with amplify.yml; it must publish .amplify-hosting. */
function amplifyYml(pm) {
	const install = pm === 'pnpm' ? 'corepack enable && pnpm install --frozen-lockfile' : pm === 'yarn' ? 'yarn install --frozen-lockfile' : 'npm ci';
	return `version: 1
frontend:
  phases:
    preBuild:
      commands:
        - ${install}
    build:
      commands:
        - ${pm} run build
  artifacts:
    baseDirectory: .amplify-hosting
    files:
      - '**/*'
`;
}

// --- a starter configuration -------------------------------------------------------

const humanize = (key) => {
	const words = key
		.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
		.replace(/[_-]+/g, ' ')
		.trim()
		.toLowerCase();
	return words ? words[0].toUpperCase() + words.slice(1) : key;
};

const slug = (text) =>
	text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '') || 'page';

/** "en" → "English", "de" → "Deutsch": a language file is named after its language, in that language. */
function pageLabel(base) {
	if (/^[a-z]{2}(-[A-Z]{2})?$/.test(base)) {
		try {
			const name = new Intl.DisplayNames([base], { type: 'language' }).of(base);
			if (name && name !== base) return name[0].toUpperCase() + name.slice(1);
		} catch {
			// not a language code after all
		}
	}
	return humanize(base);
}

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Date);
const IMAGE = /^(\/|https?:\/\/).*\.(png|jpe?g|gif|webp|avif)$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Fields that would edit these values: one sample per file (or per item).
 * Keys Bark can't name (with dots, spaces…) and lists of plain values are left
 * out, and said so; the files keep them, since Bark keeps keys it doesn't know.
 */
export function inferFields(samples, where, skipped) {
	const keys = [...new Set(samples.flatMap((s) => Object.keys(s)))];
	const fields = [];
	for (const key of keys) {
		if (!NAME.test(key) || key === 'type') {
			skipped.push(`${where}${key} (a field name may only use letters, digits, "_" and "-")`);
			continue;
		}
		const values = samples.map((s) => s[key]).filter((v) => v !== undefined && v !== null);
		const field = { name: key, label: humanize(key) };
		const v = values[0];
		if (v === undefined) field.type = 'string';
		else if (typeof v === 'boolean') field.type = 'boolean';
		else if (typeof v === 'number') field.type = 'number';
		else if (v instanceof Date || (typeof v === 'string' && DATE.test(v))) field.type = 'date';
		else if (typeof v === 'string') {
			const texts = values.filter((x) => typeof x === 'string');
			if (texts.every((x) => IMAGE.test(x))) field.type = 'image';
			else field.type = texts.some((x) => x.length > 80 || x.includes('\n') || x.includes('<')) ? 'text' : 'string';
		} else if (isObject(v)) {
			const inner = inferFields(values.filter(isObject), `${where}${key}.`, skipped);
			if (!inner.length) continue;
			Object.assign(field, { type: 'object', fields: inner });
		} else if (Array.isArray(v)) {
			const flat = values.flat();
			const items = flat.filter(isObject);
			// feature 026: a list of plain values: texts, numbers or colors
			const plain = flat.filter((x) => typeof x === 'string' || typeof x === 'number');
			if (plain.length && plain.length === flat.length) {
				const colors = plain.every((x) => typeof x === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(x));
				const type = colors ? 'color' : plain.every((x) => typeof x === 'number') ? 'number' : 'string';
				const name = colors ? 'color' : 'value';
				Object.assign(field, { type: 'list', field: { name, label: humanize(name), type } });
				fields.push(field);
				continue;
			}
			if (!items.length || items.length !== flat.length) {
				skipped.push(`${where}${key} (a list of mixed values)`);
				continue;
			}
			const inner = inferFields(items, `${where}${key}.`, skipped);
			if (!inner.length) continue;
			Object.assign(field, { type: 'list', fields: inner });
		} else continue;
		fields.push(field);
	}
	return fields;
}

/** Folders worth looking into, inside the content root. */
function* walk(dir, depth = 0) {
	if (depth > 4) return;
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (!entry.isDirectory() || SKIP.has(entry.name) || entry.name.startsWith('.')) continue;
		const path = join(dir, entry.name);
		yield path;
		yield* walk(path, depth + 1);
	}
}

/**
 * bark.config.yml for the content under `root`: a collection per folder of
 * Markdown files, and single pages for JSON and YAML files in folders named
 * like content (content, data, i18n, locales…). Pages with the same fields
 * share them with a YAML anchor.
 */
/** Feature 024: a file named after a language: en.json, de.yml, pt-BR.json */
const LOCALE_FILE = /^[a-z]{2,3}(-[A-Za-z]{2,4})?\.(json|ya?ml)$/;

/** YAML front matter; `bark init` passes Bark's own reader, which knows TOML and JSON too (feature 052) */
const yamlFrontmatter = (text) => ({ data: YAML.parse(text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '') ?? {} });

export function starterConfig(root, parseMarkdown = yamlFrontmatter) {
	const skipped = [];
	const collections = [];
	const names = new Set();
	let i18n;
	const unique = (name) => {
		let n = name;
		for (let i = 2; names.has(n); i++) n = `${name}-${i}`;
		names.add(n);
		return n;
	};
	const parse = (file) => {
		const text = readFileSync(file, 'utf8');
		return file.endsWith('.json') ? JSON.parse(text) : YAML.parse(text);
	};

	for (const dir of [root, ...walk(root)]) {
		const files = readdirSync(dir).filter((f) => statSync(join(dir, f)).isFile());
		const rel = relative(root, dir).split(sep).join('/');

		const markdown = files.filter((f) => f.endsWith('.md') && !/^(readme|license|changelog|contributing)\.md$/i.test(f));
		if (markdown.length && dir !== root) {
			const samples = markdown.map((f) => {
				try {
					return parseMarkdown(readFileSync(join(dir, f), 'utf8')).data ?? {};
				} catch {
					return {};
				}
			});
			const fields = inferFields(samples.filter(isObject), `${rel}/*.md: `, skipped).filter((f) => f.name !== 'body');
			fields.push({ name: 'body', label: 'Body', type: 'markdown' });
			collections.push({ name: unique(slug(basename(dir))), label: humanize(basename(dir)), folder: rel, fields });
		}

		if (!DATA_DIRS.test(basename(dir)) || dir === root) continue;
		const pages = [];
		// feature 024: en.json and de.json are one page in two languages
		const byLocale = files.filter((f) => LOCALE_FILE.test(f));
		const ext = byLocale.length > 1 && new Set(byLocale.map((f) => f.split('.').pop())).size === 1 ? byLocale[0].split('.').pop() : null;
		if (ext && !i18n) {
			const read = byLocale.flatMap((f) => {
				try {
					const data = parse(join(dir, f));
					return isObject(data) ? [{ code: f.split('.')[0], data }] : [];
				} catch {
					skipped.push(`${rel}/${f} (can't be read)`);
					return [];
				}
			});
			if (read.length > 1) {
				const size = (d) => JSON.stringify(d).length;
				const first = read.find((r) => r.code === 'en') ?? [...read].sort((a, b) => size(b.data) - size(a.data))[0];
				i18n = { locales: [first.code, ...read.filter((r) => r !== first).map((r) => r.code)], default: first.code };
				const fields = inferFields(read.map((r) => r.data), `${rel}/{locale}.${ext}: `, skipped);
				if (fields.length) pages.push({ name: 'site-texts', label: 'Site texts', file: `${rel}/{locale}.${ext}`, fields });
				files.splice(0, files.length, ...files.filter((f) => !byLocale.includes(f)));
			}
		}
		for (const f of files.filter((f) => /\.(json|ya?ml)$/.test(f))) {
			let data;
			try {
				data = parse(join(dir, f));
			} catch {
				skipped.push(`${rel}/${f} (can't be read)`);
				continue;
			}
			if (!isObject(data)) continue;
			const base = f.replace(/\.[^.]+$/, '');
			const fields = inferFields([data], `${rel}/${f}: `, skipped);
			if (fields.length) pages.push({ name: slug(base), label: pageLabel(base), file: `${rel}/${f}`, fields });
		}
		if (pages.length) {
			const label = /^(i18n|locales?|lang|langs|translations|messages)$/i.test(basename(dir)) ? 'Texts' : humanize(basename(dir));
			collections.push({ name: unique(slug(label)), label, files: pages });
		}
	}

	const media = ['public', 'static'].find((d) => existsSync(join(root, d)));
	const doc = new YAML.Document({
		...(media ? { media: { folder: media, url: '' } } : {}),
		...(i18n ? { i18n } : {}),
		collections
	});
	// pages with the same fields write them once
	const seen = new Map();
	let anchors = 0;
	YAML.visit(doc, {
		Pair(_, pair) {
			if (pair.key?.value !== 'fields' || !YAML.isSeq(pair.value)) return;
			const key = JSON.stringify(pair.value.toJSON());
			const first = seen.get(key);
			if (first) {
				first.anchor ??= `fields${++anchors}`;
				pair.value = doc.createAlias(first);
			} else seen.set(key, pair.value);
		}
	});
	for (const node of seen.values()) for (const item of node.items) item.flow = !item.get('fields');
	const locales = doc.getIn(['i18n', 'locales'], true);
	if (locales) locales.flow = true;
	return { text: doc.toString({ lineWidth: 0 }), collections, skipped, media, i18n };
}

// --- package.json --------------------------------------------------------------

export function addToPackage(pkg, { content, base, out, host = 'netlify', version = VERSION }) {
	const changes = [];
	const notes = [];
	const kept = pkg.dependencies?.['bark-cms'] ?? pkg.devDependencies?.['bark-cms'];
	if (kept) {
		notes.push(`kept bark-cms as it is (${kept})`);
		if (!String(kept).includes('#')) notes.push(`it has no release tag, so installs follow main; pin one with #v${version}`);
	} else {
		pkg.devDependencies ??= {};
		pkg.devDependencies['bark-cms'] = `github:barkhalla/bark-cms#v${version}`;
		changes.push(`added bark-cms to devDependencies, pinned to v${version}`);
	}
	pkg.scripts ??= {};
	if (!pkg.scripts.cms) {
		pkg.scripts.cms = `bark dev --content ${content}`;
		changes.push(`added "cms": edit the content locally with npm run cms`);
	}
	const build =
		host === 'vercel' || host === 'amplify'
			? `bark build --base ${base} --static ${out} --content ${content}`
			: `bark build --base ${base} --out ${out}${base} --content ${content}`;
	if (!pkg.scripts.build) {
		pkg.scripts.build = build;
		changes.push(`added "build": ${build}`);
	} else if (!pkg.scripts.build.includes('bark build')) {
		pkg.scripts.build = `${pkg.scripts.build} && ${build}`;
		changes.push(`"build" now also runs: ${build}`);
	}
	return { changes, notes };
}

// --- the GitHub App --------------------------------------------------------------

function openBrowser(url) {
	const [cmd, args] =
		process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
	spawnSync(cmd, args, { stdio: 'ignore' });
}

const page = (title, body) =>
	`<!doctype html><meta charset="utf-8"><title>${title}</title><body style="font:16px/1.5 system-ui;max-width:34rem;margin:4rem auto;padding:0 1.25rem">${body}</body>`;

const escape = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * GitHub's manifest flow: a local page posts the filled-in form to GitHub,
 * the person clicks "Create", GitHub sends them back here with a code, and the
 * code becomes the app's client id and secret. The private key is not kept.
 */
export async function createGitHubApp({ repo, site, base, open = true }) {
	const [owner, name] = repo.split('/');
	const state = randomBytes(16).toString('hex');
	let account = 'User';
	try {
		const res = await fetch(`${GITHUB_API}/users/${owner}`, { headers: { accept: 'application/vnd.github+json' } });
		if (res.ok) account = (await res.json()).type;
	} catch {
		// offline or rate-limited: GitHub asks anyway when the account is wrong
	}
	const newApp = account === 'Organization' ? `${GITHUB_WEB}/organizations/${owner}/settings/apps/new` : `${GITHUB_WEB}/settings/apps/new`;

	return new Promise((done, fail) => {
		const server = createServer(async (req, res) => {
			const url = new URL(req.url, 'http://localhost');
			if (url.pathname === '/') {
				const manifest = {
					name: `Bark ${name}`.slice(0, 34),
					url: site,
					redirect_url: `http://localhost:${server.address().port}/created`,
					callback_urls: [`${site}${base}/auth/callback`],
					// A private app can only be signed into by the account that owns it; other
					// editors get GitHub's 404. Public grants nothing: the app reaches only the
					// repos it is installed on, and Bark checks each person's access there.
					public: true,
					hook_attributes: { url: site, active: false },
					default_permissions: { contents: 'write' }
				};
				res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
				res.end(
					page(
						'Create the GitHub App',
						`<h1>Create the GitHub App</h1><p>GitHub opens with the form filled in for <b>${escape(repo)}</b>. Check it and click <b>Create GitHub App</b>.</p>
<form method="post" action="${newApp}?state=${state}"><input type="hidden" name="manifest" value="${escape(JSON.stringify(manifest))}"><button>Continue to GitHub</button></form>
<script>document.forms[0].submit()</script>`
					)
				);
				return;
			}
			if (url.pathname !== '/created') {
				res.writeHead(404).end();
				return;
			}
			if (url.searchParams.get('state') !== state) {
				res.writeHead(400, { 'content-type': 'text/html; charset=utf-8' });
				res.end(page('Not this one', '<p>This answer is not for this <code>bark init</code>. Run it again.</p>'));
				return;
			}
			try {
				const r = await fetch(`${GITHUB_API}/app-manifests/${encodeURIComponent(url.searchParams.get('code') ?? '')}/conversions`, {
					method: 'POST',
					headers: { accept: 'application/vnd.github+json' }
				});
				if (!r.ok) throw new InitError(`GitHub didn't hand over the app (${r.status}). Run bark init again.`);
				const app = await r.json();
				const install = `${GITHUB_WEB}/apps/${app.slug}/installations/new`;
				res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
				res.end(
					page(
						'GitHub App created',
						`<h1>Created “${escape(app.name ?? app.slug)}”</h1><p>One more step: <a href="${install}">install it on ${escape(repo)}</a> (choose “Only select repositories”). Then go back to the terminal.</p>`
					)
				);
				server.close();
				done({ clientId: app.client_id, clientSecret: app.client_secret, slug: app.slug, install });
			} catch (e) {
				res.writeHead(500, { 'content-type': 'text/html; charset=utf-8' });
				res.end(page('Something went wrong', `<p>${escape(e.message)}</p>`));
				server.close();
				fail(e);
			}
		});
		server.listen(0, '127.0.0.1', () => {
			const local = `http://localhost:${server.address().port}/`;
			console.log(`\nCreating the GitHub App. If no browser opens, open ${local}`);
			if (open) openBrowser(local);
		});
	});
}

// --- the secrets -----------------------------------------------------------------

function netlifyLinked(project) {
	const which = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['netlify'], { encoding: 'utf8' });
	if (which.status !== 0) return false;
	return spawnSync('netlify', ['status'], { cwd: project, encoding: 'utf8' }).stdout?.includes('Site Id') ?? false;
}

// --- the command -----------------------------------------------------------------

export async function init(project, flags) {
	const ask = asker(flags.yes);
	try {
		const pkgFile = join(project, 'package.json');
		const pkg = readJson(pkgFile);
		if (!pkg) throw new InitError('No package.json here. Run bark init in the root of your site.');

		console.log('Setting up Bark CMS. Press Enter to keep the value in brackets.\n');
		const repo = flags.repo ?? (await ask.text('GitHub repository (owner/name)', repoOf(git(project, 'remote', 'get-url', 'origin'))));
		if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new InitError(`"${repo}" is not a GitHub repository (owner/name).`);
		const branchGuess = git(project, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD').replace(/^origin\//, '') || 'main';
		const branch = flags.branch ?? (await ask.text('Branch the CMS edits', branchGuess));
		const site = (flags.site ?? (await ask.text('Site URL', siteUrlOf(project, pkg)))).replace(/\/+$/, '');
		if (!/^https?:\/\/[^/]+/.test(site)) throw new InitError('The site URL must start with https://, e.g. https://example.com');
		const base = `/${(flags.base ?? (await ask.text('Where the CMS lives on the site', '/admin'))).replace(/^\/+|\/+$/g, '')}`;
		const content = (flags.content ?? (await ask.text('Content folder', existsSync(join(project, 'src/content')) ? 'src/content' : '.'))).replace(/\/+$/, '') || '.';
		const out = flags.out ?? outputOf(project, pkg);
		const host = flags.host ?? hostOf(project) ?? (await ask.text('Where the site is hosted (netlify, vercel, amplify, node)', 'netlify')).trim().toLowerCase();
		if (!HOSTS[host]) throw new InitError(`"${host}" is not a host Bark builds for: netlify, vercel, amplify or node.`);
		const root = resolve(project, content);
		if (!existsSync(root)) throw new InitError(`The content folder ${content} doesn't exist.`);

		// 1. bark.config.yml
		const configFile = join(root, 'bark.config.yml');
		if (existsSync(configFile)) {
			console.log(`\n✓ Kept ${relative(project, configFile)}`);
		} else {
			const { tsImport } = await import('tsx/esm/api');
			const { parseMarkdown } = await tsImport(fileURLToPath(new URL('../src/lib/server/cms/frontmatter.ts', import.meta.url)), import.meta.url);
			const starter = starterConfig(root, parseMarkdown);
			if (!starter.collections.length) {
				throw new InitError(
					`Found no content in ${content}: no folders of Markdown files, and no JSON or YAML in folders named content, data, i18n or locales.`
				);
			}
			const header = `# Bark CMS: what editors can change. Docs: https://github.com/barkhalla/bark-cms/blob/main/docs/configuration.md\n# Written by bark init from the files it found; rename labels and fields as you like.\n\n`;
			writeFileSync(configFile, header + starter.text);
			console.log(`\n✓ Wrote ${relative(project, configFile)}:`);
			for (const c of starter.collections) {
				console.log(`  ${c.label}: ${c.folder ? `${c.folder}/*.md` : c.files.map((p) => `${p.label} (${p.file})`).join(', ')}`);
			}
			if (starter.media) console.log(`  Media: ${starter.media}/`);
			if (starter.i18n) console.log(`  Languages: ${starter.i18n.locales.join(', ')} (${starter.i18n.default} is the one the others are translated from)`);
			if (starter.skipped.length) {
				console.log('  Left out (the files keep them):');
				for (const s of starter.skipped.slice(0, 8)) console.log(`    ${s}`);
				if (starter.skipped.length > 8) console.log(`    …and ${starter.skipped.length - 8} more`);
			}
		}

		// 2. package.json, with its own indentation
		const indent = readFileSync(pkgFile, 'utf8').match(/^[ \t]+(?=")/m)?.[0] ?? '  ';
		const { changes, notes } = addToPackage(pkg, { content, base, out, host });
		if (changes.length) {
			writeFileSync(pkgFile, `${JSON.stringify(pkg, null, indent)}\n`);
			console.log(`\n✓ package.json: ${changes.join('; ')}`);
		}
		if (notes.length) console.log(`${changes.length ? '' : '\n'}  package.json: ${notes.join('; ')}`);
		const ignore = join(project, '.gitignore');
		const folder = HOSTS[host].ignore;
		const ignored = new RegExp(`^/?${folder?.replace('.', '\\.')}/?$`, 'm');
		if (folder && (!existsSync(ignore) || !ignored.test(readFileSync(ignore, 'utf8')))) {
			writeFileSync(ignore, `${existsSync(ignore) ? readFileSync(ignore, 'utf8').replace(/\n?$/, '\n') : ''}${folder}\n`);
			console.log(`✓ .gitignore: added ${folder}`);
		}
		const pm = existsSync(join(project, 'pnpm-lock.yaml')) ? 'pnpm' : existsSync(join(project, 'yarn.lock')) ? 'yarn' : 'npm';
		if (host === 'amplify') {
			const yml = join(project, 'amplify.yml');
			if (!existsSync(yml)) {
				writeFileSync(yml, amplifyYml(pm));
				console.log('✓ Wrote amplify.yml: builds with your build script and publishes .amplify-hosting');
			} else if (!/baseDirectory:\s*\.amplify-hosting/.test(readFileSync(yml, 'utf8'))) {
				console.log('  amplify.yml: set artifacts → baseDirectory to .amplify-hosting, where Bark puts the site and the CMS');
			}
		}

		// 3. install
		if (!flags['no-install'] && (await ask.yesNo('\nInstall Bark now?'))) {
			const r = spawnSync(pm, ['install'], { cwd: project, stdio: 'inherit', shell: process.platform === 'win32' });
			if (r.status !== 0) console.log(`  ${pm} install failed; run it yourself later.`);
		}

		// 4. the GitHub App and the secrets
		const env = { GITHUB_REPO: repo, GITHUB_BRANCH: branch, ...(content === '.' ? {} : { GITHUB_CONTENT_DIR: content }) };
		const secret = new Set(['GITHUB_CLIENT_SECRET', 'SESSION_SECRET']);
		if (!flags['skip-github'] && (await ask.yesNo(`\nCreate the GitHub App for sign-in now? (opens GitHub in your browser)`))) {
			const app = await createGitHubApp({ repo, site, base, open: !flags['no-open'] });
			console.log(`✓ GitHub App created. Install it on ${repo}: ${app.install}`);
			env.GITHUB_CLIENT_ID = app.clientId;
			env.GITHUB_CLIENT_SECRET = app.clientSecret;
		}
		env.SESSION_SECRET = randomBytes(32).toString('base64');

		let set = false;
		if (host === 'netlify' && netlifyLinked(project) && (await ask.yesNo('\nSet these in your Netlify site now?'))) {
			set = Object.entries(env).every(([k, v]) => {
				const args = ['env:set', k, v, ...(secret.has(k) ? ['--secret'] : [])];
				return spawnSync('netlify', args, { cwd: project, stdio: 'ignore' }).status === 0;
			});
			console.log(set ? '✓ Set in Netlify (the two secrets marked secret).' : '  Netlify refused some; set them by hand:');
		}
		if (!set) {
			console.log(`\nAdd these in ${HOSTS[host].vars}.`);
			console.log('Mark the secrets as secret. They are shown only now and written nowhere:\n');
			for (const [k, v] of Object.entries(env)) console.log(`  ${k.padEnd(22)}${v}${secret.has(k) ? '   (secret)' : ''}`);
			if (!env.GITHUB_CLIENT_ID) console.log(`  ${'GITHUB_CLIENT_ID'.padEnd(22)}from your GitHub App\n  ${'GITHUB_CLIENT_SECRET'.padEnd(22)}from your GitHub App   (secret)`);
		}

		console.log(`
Next:
  npm run cms        edit the content on this computer, no sign-in
  commit and push    the next deploy has the CMS at ${site}${base}
  on GitHub          give editors Write access to ${repo}, admins Maintain`);
	} finally {
		ask.close();
	}
}
