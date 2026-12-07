import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { After, Given, Then, When } from '@cucumber/cucumber';
import type { HuginWorld } from '../support/world';

const HUGIN = resolve('.'); // the Hugin repository = the package under test
const BIN = join(HUGIN, 'bin', 'hugin.mjs');

declare module '../support/world' {
	interface HuginWorld {
		project?: string;
		cli?: { status: number | null; output: string };
		devServer?: ChildProcess;
	}
}

Given(
	'a project with Hugin installed and the example content in {string}',
	function (this: HuginWorld, dir: string) {
		this.project = mkdtempSync(join(tmpdir(), 'hugin-project-'));
		// "npm install hugin-cms", minus the download: link the package in.
		mkdirSync(join(this.project, 'node_modules'), { recursive: true });
		symlinkSync(HUGIN, join(this.project, 'node_modules', 'hugin-cms'), 'dir');
		cpSync(join(HUGIN, 'site'), join(this.project, dir), { recursive: true });
	}
);

Given('a copy of the example site with its dependencies installed', function (this: HuginWorld) {
	this.project = mkdtempSync(join(tmpdir(), 'hugin-example-'));
	cpSync(join(HUGIN, 'examples', 'site'), this.project, { recursive: true });
	mkdirSync(join(this.project, 'node_modules', '.bin'), { recursive: true });
	symlinkSync(HUGIN, join(this.project, 'node_modules', 'hugin-cms'), 'dir');
	symlinkSync(join(HUGIN, 'node_modules', 'yaml'), join(this.project, 'node_modules', 'yaml'), 'dir');
	symlinkSync(BIN, join(this.project, 'node_modules', '.bin', 'hugin'));
});

When(
	"the developer runs the example's {string} script",
	{ timeout: 180_000 },
	function (this: HuginWorld, script: string) {
		const result = spawnSync('npm', ['run', script, '--silent'], {
			cwd: this.project,
			encoding: 'utf8',
			env: { ...process.env, NODE_OPTIONS: '', NETLIFY: 'true', HUGIN_BASE_PATH: '/admin' }
		});
		this.cli = { status: result.status, output: result.stdout + result.stderr };
	}
);

Given(
	/^the project file "([^"]+)" contains "(.*)"$/,
	function (this: HuginWorld, file: string, text: string) {
		write(this, file, text);
	}
);

Given('the project file {string} contains:', function (this: HuginWorld, file: string, text: string) {
	write(this, file, text + '\n');
});

Given(
	'the project file {string} contains malformed frontmatter',
	function (this: HuginWorld, file: string) {
		write(this, file, '---\ntitle: [unclosed\n---\nbody\n');
	}
);

When('the developer runs {string}', { timeout: 180_000 }, function (this: HuginWorld, command: string) {
	const args = command.split(' ').slice(1); // drop "hugin"
	const result = spawnSync(process.execPath, [BIN, ...args], {
		cwd: this.project,
		encoding: 'utf8',
		env: { ...process.env, NODE_OPTIONS: '', NETLIFY: '' }
	});
	this.cli = { status: result.status, output: result.stdout + result.stderr };
});

When('the developer starts {string}', { timeout: 60_000 }, async function (this: HuginWorld, command: string) {
	const args = command.split(' ').slice(1);
	this.devServer = spawn(process.execPath, [BIN, ...args], {
		cwd: this.project,
		env: { ...process.env, NODE_OPTIONS: '' },
		stdio: 'ignore'
	});
});

After(function (this: HuginWorld) {
	this.devServer?.kill();
	if (this.project) rmSync(this.project, { recursive: true, force: true });
});

Then('the command succeeds', function (this: HuginWorld) {
	assert.equal(this.cli?.status, 0, this.cli?.output);
});

Then('the command fails with exit code {int}', function (this: HuginWorld, code: number) {
	assert.equal(this.cli?.status, code, this.cli?.output);
});

Then('it prints {string}', function (this: HuginWorld, text: string) {
	assert.ok(this.cli?.output.includes(text), this.cli?.output);
});

Then('the project has the folder/file {string}', function (this: HuginWorld, path: string) {
	assert.ok(existsSync(join(this.project!, path)), `${path} is missing`);
});

Then(
	/^the project file "([^"]+)" still contains "(.*)"$/,
	function (this: HuginWorld, file: string, text: string) {
		assert.ok(readFileSync(join(this.project!, file), 'utf8').includes(text));
	}
);

Then(
	"the project's Netlify function {string} only answers {string} and {string}",
	function (this: HuginWorld, name: string, a: string, b: string) {
		const fn = readFileSync(join(this.project!, '.netlify/v1/functions', name), 'utf8');
		assert.ok(fn.includes(`"path": ["${a}", "${b}"]`), fn.slice(0, 400));
		assert.ok(fn.includes('../hugin/'), 'function should import from .netlify/v1/hugin');
		assert.ok(existsSync(join(this.project!, '.netlify/v1/hugin/serverless.js')));
	}
);

Then(
	'{string} lists the collection {string}',
	{ timeout: 60_000 },
	async function (this: HuginWorld, url: string, label: string) {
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

When('the developer stops it', async function (this: HuginWorld) {
	this.devServer?.kill('SIGTERM');
	await new Promise((r) => this.devServer?.once('exit', r));
	this.devServer = undefined;
});

Then('nothing answers on {string}', async function (this: HuginWorld, url: string) {
	await new Promise((r) => setTimeout(r, 500));
	const alive = await fetch(url).then(() => true, () => false);
	assert.equal(alive, false, `${url} still answers: the Vite child was not stopped`);
});

function write(world: HuginWorld, file: string, text: string) {
	const path = join(world.project!, file);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, text);
}
