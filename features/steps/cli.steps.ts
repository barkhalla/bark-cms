import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { After, Given, Then, When } from '@cucumber/cucumber';
import { fakeGitHub } from '../support/fake-github';
import type { BarkWorld } from '../support/world';

const BARK = resolve('.'); // the Bark repository = the package under test
const BIN = join(BARK, 'bin', 'bark.mjs');

declare module '../support/world' {
	interface BarkWorld {
		project?: string;
		cli?: { status: number | null; output: string };
		devServer?: ChildProcess;
	}
}

Given(
	'a project with Bark installed and the example content in {string}',
	function (this: BarkWorld, dir: string) {
		this.project = mkdtempSync(join(tmpdir(), 'bark-project-'));
		// "npm install bark-cms", minus the download: link the package in.
		mkdirSync(join(this.project, 'node_modules'), { recursive: true });
		symlinkSync(BARK, join(this.project, 'node_modules', 'bark-cms'), 'dir');
		cpSync(join(BARK, 'site'), join(this.project, dir), { recursive: true });
	}
);

Given('a copy of the example site with its dependencies installed', function (this: BarkWorld) {
	this.project = mkdtempSync(join(tmpdir(), 'bark-example-'));
	cpSync(join(BARK, 'examples', 'site'), this.project, { recursive: true });
	mkdirSync(join(this.project, 'node_modules', '.bin'), { recursive: true });
	symlinkSync(BARK, join(this.project, 'node_modules', 'bark-cms'), 'dir');
	symlinkSync(join(BARK, 'node_modules', 'yaml'), join(this.project, 'node_modules', 'yaml'), 'dir');
	symlinkSync(BIN, join(this.project, 'node_modules', '.bin', 'bark'));
});

When(
	"the developer runs the example's {string} script",
	{ timeout: 180_000 },
	function (this: BarkWorld, script: string) {
		const result = spawnSync('npm', ['run', script, '--silent'], {
			cwd: this.project,
			encoding: 'utf8',
			env: { ...process.env, NODE_OPTIONS: '', NETLIFY: 'true', BARK_BASE_PATH: '/admin' }
		});
		this.cli = { status: result.status, output: result.stdout + result.stderr };
	}
);

Given('live reload is on in the project\'s content', function (this: BarkWorld) {
	const file = join(this.project!, 'src/content/bark.config.yml');
	writeFileSync(file, `site:\n  live_reload: true\n\n${readFileSync(file, 'utf8')}`);
});

When(
	'the developer runs {string} with DEPLOY_ID {string}',
	{ timeout: 180_000 },
	function (this: BarkWorld, command: string, id: string) {
		const result = spawnSync(process.execPath, [BIN, ...command.split(' ').slice(1)], {
			cwd: this.project,
			encoding: 'utf8',
			env: { ...process.env, NODE_OPTIONS: '', NETLIFY: '', DEPLOY_ID: id }
		});
		this.cli = { status: result.status, output: result.stdout + result.stderr };
	}
);

Then(
	/^the project file "([^"]+)" says live reload is (on|off)(?: with id "([^"]+)")?$/,
	function (this: BarkWorld, file: string, state: string, id?: string) {
		const version = JSON.parse(readFileSync(join(this.project!, file), 'utf8'));
		assert.equal(version.liveReload, state === 'on');
		assert.ok(typeof version.id === 'string' && version.id.length > 0, 'no deploy id');
		if (id) assert.equal(version.id, id);
	}
);

Given(
	/^the project file "([^"]+)" contains "(.*)"$/,
	function (this: BarkWorld, file: string, text: string) {
		write(this, file, text);
	}
);

Given('the project file {string} contains:', function (this: BarkWorld, file: string, text: string) {
	write(this, file, text + '\n');
});

Given(
	'the project file {string} contains malformed frontmatter',
	function (this: BarkWorld, file: string) {
		write(this, file, '---\ntitle: [unclosed\n---\nbody\n');
	}
);

When('the developer runs {string}', { timeout: 180_000 }, function (this: BarkWorld, command: string) {
	const args = command.split(' ').slice(1); // drop "bark"
	const result = spawnSync(process.execPath, [BIN, ...args], {
		cwd: this.project,
		encoding: 'utf8',
		env: { ...process.env, NODE_OPTIONS: '', NETLIFY: '' }
	});
	this.cli = { status: result.status, output: result.stdout + result.stderr };
});

When('the developer starts {string}', { timeout: 60_000 }, async function (this: BarkWorld, command: string) {
	const args = command.split(' ').slice(1);
	this.devServer = spawn(process.execPath, [BIN, ...args], {
		cwd: this.project,
		env: { ...process.env, NODE_OPTIONS: '' },
		stdio: 'ignore'
	});
});

After(function (this: BarkWorld) {
	this.devServer?.kill();
	if (this.project) rmSync(this.project, { recursive: true, force: true });
});

Then('the command succeeds', function (this: BarkWorld) {
	assert.equal(this.cli?.status, 0, this.cli?.output);
});

Then('the command fails with exit code {int}', function (this: BarkWorld, code: number) {
	assert.equal(this.cli?.status, code, this.cli?.output);
});

// "<version>" in a step is this Bark's version, so releases don't break the scenarios
const VERSION = JSON.parse(readFileSync(join(BARK, 'package.json'), 'utf8')).version as string;
const versioned = (text: string) => text.replaceAll('<version>', VERSION);

Then('it prints {string}', function (this: BarkWorld, text: string) {
	assert.ok(this.cli?.output.includes(versioned(text)), this.cli?.output);
});

Then("it doesn't print {string}", function (this: BarkWorld, text: string) {
	assert.ok(!this.cli?.output.includes(versioned(text)), this.cli?.output);
});

Then(
	/^the project's (dependencies|devDependencies) have "([^"]+)" at "([^"]+)"$/,
	function (this: BarkWorld, group: string, name: string, value: string) {
		const pkg = JSON.parse(readFileSync(join(this.project!, 'package.json'), 'utf8'));
		assert.equal(pkg[group]?.[name], versioned(value));
	}
);

Then(
	/^the project's (dependencies|devDependencies) have no "([^"]+)"$/,
	function (this: BarkWorld, group: string, name: string) {
		const pkg = JSON.parse(readFileSync(join(this.project!, 'package.json'), 'utf8'));
		assert.equal(pkg[group]?.[name], undefined);
	}
);

Then('the project has the folder/file {string}', function (this: BarkWorld, path: string) {
	assert.ok(existsSync(join(this.project!, path)), `${path} is missing`);
});

Then(
	/^the project file "([^"]+)" still contains "(.*)"$/,
	function (this: BarkWorld, file: string, text: string) {
		assert.ok(readFileSync(join(this.project!, file), 'utf8').includes(text));
	}
);

Then(
	"the project's Netlify function {string} only answers {string} and {string}",
	function (this: BarkWorld, name: string, a: string, b: string) {
		const fn = readFileSync(join(this.project!, '.netlify/v1/functions', name), 'utf8');
		assert.ok(fn.includes(`"path": ["${a}", "${b}"]`), fn.slice(0, 400));
		assert.ok(fn.includes('../bark/'), 'function should import from .netlify/v1/bark');
		assert.ok(existsSync(join(this.project!, '.netlify/v1/bark/serverless.js')));
	}
);

// On Netlify the function's imports resolve from the site's node_modules, which may
// hold another SvelteKit (a 2.x site crashed on "./env"). Copied alone into an empty
// folder, the function must still start: everything but Node's modules is built in.
Then(
	"the project's Netlify function {string} runs without any node_modules",
	{ timeout: 30_000 },
	async function (this: BarkWorld, name: string) {
		const alone = mkdtempSync(join(tmpdir(), 'bark-function-'));
		cpSync(join(this.project!, '.netlify/v1'), join(alone, '.netlify/v1'), { recursive: true });
		const run = spawnSync(
			process.execPath,
			[
				'--input-type=module',
				'-e',
				`const f = await import(${JSON.stringify(pathToFileURL(join(alone, '.netlify/v1/functions', name)).href)});
				const res = await f.default(new Request('https://site.example/admin/'), { ip: '127.0.0.1', geo: {}, waitUntil() {} });
				console.log('status', res.status);`
			],
			{ cwd: alone, encoding: 'utf8', env: { PATH: process.env.PATH ?? '' } }
		);
		rmSync(alone, { recursive: true, force: true });
		// No GITHUB_REPO: a running function answers "not set up yet"
		assert.match(run.stdout, /status 503/, run.stderr.slice(0, 600));
	}
);

Then(
	'{string} lists the collection {string}',
	{ timeout: 60_000 },
	async function (this: BarkWorld, url: string, label: string) {
		let html = '';
		for (let i = 0; i < 100 && !html.includes(label); i++) {
			try {
				html = await (await fetch(url)).text();
			} catch {
				await new Promise((r) => setTimeout(r, 300));
			}
		}
		assert.ok(html.includes(label), `"${label}" not found at ${url}`);
	}
);

When('the developer stops it', async function (this: BarkWorld) {
	this.devServer?.kill('SIGTERM');
	await new Promise((r) => this.devServer?.once('exit', r));
	this.devServer = undefined;
});

Then('nothing answers on {string}', async function (this: BarkWorld, url: string) {
	await new Promise((r) => setTimeout(r, 500));
	const alive = await fetch(url).then(() => true, () => false);
	assert.equal(alive, false, `${url} still answers: the Vite child was not stopped`);
});

function write(world: BarkWorld, file: string, text: string) {
	const path = join(world.project!, file);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, text);
}

// --- Feature 023: bark init ---------------------------------------------------

Given('a site project with the package file:', function (this: BarkWorld, text: string) {
	this.project = mkdtempSync(join(tmpdir(), 'bark-init-'));
	write(this, 'package.json', text + '\n');
});

When(
	'the developer runs {string} and creates the GitHub App',
	{ timeout: 60_000 },
	async function (this: BarkWorld, command: string) {
		const child = spawn(process.execPath, [BIN, ...command.split(' ').slice(1), '--no-open'], {
			cwd: this.project,
			env: { ...process.env, NODE_OPTIONS: '', BARK_GITHUB_WEB: fakeGitHub.url, BARK_GITHUB_API: fakeGitHub.url }
		});
		let output = '';
		const exited = new Promise<number | null>((done) => child.on('exit', done));
		const local = await new Promise<string>((found, fail) => {
			const read = (chunk: Buffer) => {
				output += chunk;
				const m = output.match(/open (http:\/\/localhost:\d+\/)/);
				if (m) found(m[1]);
			};
			child.stdout.on('data', read);
			child.stderr.on('data', read);
			child.on('exit', () => fail(new Error(output)));
		});
		// what the browser does: the local page posts the manifest to GitHub, which sends it back
		const html = await (await fetch(local)).text();
		const action = html.match(/action="([^"]+)"/)![1].replaceAll('&amp;', '&');
		const manifest = html.match(/name="manifest" value="([^"]+)"/)![1].replace(/&#(\d+);/g, (_, c) => String.fromCharCode(Number(c)));
		await fetch(action, { method: 'POST', body: new URLSearchParams({ manifest }) });
		const status = await exited;
		this.cli = { status, output };
	}
);

Then(
	'GitHub was asked for an app with the callback {string} and {string} set to {string}',
	function (this: BarkWorld, callback: string, permission: string, level: string) {
		const m = fakeGitHub.lastManifest as { callback_urls: string[]; default_permissions: Record<string, string> };
		assert.deepEqual(m.callback_urls, [callback]);
		assert.equal(m.default_permissions[permission], level);
	}
);

Then('GitHub was asked for an app that other people can sign in with', function () {
	assert.equal((fakeGitHub.lastManifest as { public?: boolean }).public, true);
});

Then('no file in the project contains {string}', function (this: BarkWorld, text: string) {
	const found = spawnSync('grep', ['-rl', text, '.'], { cwd: this.project, encoding: 'utf8' }).stdout.trim();
	assert.equal(found, '', `found in ${found}`);
});

// --- Feature 039: Vercel and Amplify -------------------------------------------------

const HOST_VARS: Record<string, Record<string, string>> = { Vercel: { VERCEL: '1' }, Amplify: { AWS_APP_ID: 'd123' } };
// Feature 053: what Vercel tells the build about the repository
const fromRepo = new WeakMap<BarkWorld, Record<string, string>>();

Given('Vercel builds the project from the GitHub repository {string}', function (this: BarkWorld, repo: string) {
	const [owner, slug] = repo.split('/');
	fromRepo.set(this, { VERCEL_ENV: 'production', VERCEL_GIT_PROVIDER: 'github', VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: slug, VERCEL_GIT_COMMIT_REF: 'main' });
});

Then("Bark's Vercel function knows {string} and {string}", function (this: BarkWorld, repo: string, dir: string) {
	const fn = join(this.project!, '.vercel/output/functions/__bark.func');
	const code = readdirSync(fn, { recursive: true, encoding: 'utf8' })
		.filter((f) => f.endsWith('.js'))
		.map((f) => readFileSync(join(fn, f), 'utf8'))
		.join('\n');
	assert.ok(code.includes(`"${repo}"`), `${repo} is not in the function`);
	assert.ok(code.includes(`"${dir}"`), `${dir} is not in the function`);
});

When('the developer runs {string} on {word}', { timeout: 180_000 }, function (this: BarkWorld, command: string, host: string) {
	const result = spawnSync(process.execPath, [BIN, ...command.split(' ').slice(1)], {
		cwd: this.project,
		encoding: 'utf8',
		env: { ...process.env, NODE_OPTIONS: '', NETLIFY: '', VERCEL: '', AWS_APP_ID: '', BARK_CONTENT_DIR: '', ...HOST_VARS[host], ...fromRepo.get(this) }
	});
	this.cli = { status: result.status, output: result.stdout + result.stderr };
});

Then('the project has no file {string}', function (this: BarkWorld, path: string) {
	assert.ok(!existsSync(join(this.project!, path)), `${path} is there`);
});

const vercelRoutes = (w: BarkWorld) => JSON.parse(readFileSync(join(w.project!, '.vercel/output/config.json'), 'utf8')).routes as Record<string, unknown>[];

Then("Vercel routes {string} and {string} to Bark's function after its files", function (this: BarkWorld, a: string, b: string) {
	const routes = vercelRoutes(this);
	const fs = routes.findIndex((r) => r.handle === 'filesystem');
	const ours = routes.findIndex((r) => r.dest === '/__bark');
	assert.ok(fs >= 0 && ours === fs + 1, JSON.stringify(routes));
	const re = new RegExp(String(routes[ours].src));
	assert.ok(re.test(a) && re.test(b.replace('…', 'posts/hello')) && !re.test('/administrator'), String(routes[ours].src));
	const fn = join(this.project!, '.vercel/output/functions/__bark.func/.vc-config.json');
	assert.equal(JSON.parse(readFileSync(fn, 'utf8')).handler, 'index.js');
});

Then("Vercel serves the site's {string} for missing pages", function (this: BarkWorld, page: string) {
	const routes = vercelRoutes(this);
	assert.ok(routes.some((r) => r.handle === 'error'));
	assert.ok(routes.some((r) => r.status === 404 && r.dest === page), JSON.stringify(routes));
});

Then('the Vercel routes are, in order: {}', function (this: BarkWorld, list: string) {
	const want = [...list.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
	const got = vercelRoutes(this).filter((r) => !r.continue).map((r) => String(r.handle ?? r.src));
	assert.deepEqual(got, want);
});

Then("the project's Vercel function runs without any node_modules", { timeout: 30_000 }, function (this: BarkWorld) {
	const alone = mkdtempSync(join(tmpdir(), 'bark-vercel-'));
	cpSync(join(this.project!, '.vercel/output/functions/__bark.func'), alone, { recursive: true });
	const run = spawnSync(
		process.execPath,
		[
			'--input-type=module',
			'-e',
			`const f = (await import(${JSON.stringify(pathToFileURL(join(alone, 'index.js')).href)})).default;
			const res = await f.fetch(new Request('https://site.example/admin/'));
			console.log('status', res.status);`
		],
		{ cwd: alone, encoding: 'utf8', env: { PATH: process.env.PATH ?? '' } }
	);
	rmSync(alone, { recursive: true, force: true });
	assert.match(run.stdout, /status 503/, run.stderr.slice(0, 600));
});

Then('the Amplify routes are, in order: {}', function (this: BarkWorld, list: string) {
	const want = [...list.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
	const manifest = JSON.parse(readFileSync(join(this.project!, '.amplify-hosting/deploy-manifest.json'), 'utf8'));
	assert.deepEqual(manifest.routes.map((r: { path: string }) => r.path), want);
	assert.deepEqual(manifest.computeResources, [{ name: 'default', runtime: 'nodejs22.x', entrypoint: 'index.js' }]);
});

Then('the Amplify server runs without any node_modules and answers {string}', { timeout: 30_000 }, async function (this: BarkWorld, path: string) {
	const alone = mkdtempSync(join(tmpdir(), 'bark-amplify-'));
	cpSync(join(this.project!, '.amplify-hosting/compute/default'), alone, { recursive: true });
	const port = 5300 + Math.floor(Math.random() * 400);
	const server = spawn(process.execPath, ['index.js'], { cwd: alone, env: { PATH: process.env.PATH ?? '', PORT: String(port) }, stdio: 'ignore' });
	try {
		let status = 0;
		for (let i = 0; i < 50 && !status; i++) {
			status = await fetch(`http://localhost:${port}${path}`).then((r) => r.status, () => 0);
			if (!status) await new Promise((r) => setTimeout(r, 200));
		}
		assert.equal(status, 503); // no GITHUB_REPO: "not set up yet"
	} finally {
		server.kill();
		rmSync(alone, { recursive: true, force: true });
	}
});

// --- feature 040 --------------------------------------------------------------------

Given('the demo is on in the project\'s content', function (this: BarkWorld) {
	const file = join(this.project!, 'src/content/bark.config.yml');
	writeFileSync(file, `site:\n  demo: true\n\n${readFileSync(file, 'utf8')}`);
});

Then('the built server carries the demo content', function (this: BarkWorld) {
	const chunks = readdirSync(join(this.project!, 'cms-server/server/chunks'), { recursive: true }) as string[];
	const found = chunks.some((f) => f.endsWith('.js') && readFileSync(join(this.project!, 'cms-server/server/chunks', f), 'utf8').includes('bark.config.yml'));
	assert.ok(found, 'no chunk with the snapshot');
});

// The snapshot sits in Bark's own folder; the next build of the app (the UI tests) must not carry it.
After({ tags: '@F040 and @cli' }, function () {
	rmSync(join(BARK, 'bark-demo'), { recursive: true, force: true });
});
