import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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

Then('it prints {string}', function (this: BarkWorld, text: string) {
	assert.ok(this.cli?.output.includes(text), this.cli?.output);
});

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
