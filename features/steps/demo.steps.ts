import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { newVisitor } from '../support/browser';
import { fakeGitHub } from '../support/fake-github';
import { DemoFiles, DemoLimitError, loadConfig, MemoryDrafts, SnapshotFiles, type Drafts } from '../../src/lib/server/cms/index.ts';
import { ConflictError } from '../../src/lib/server/cms/files.ts';
import type { BarkWorld } from '../support/world';

// --- feature 040 in the browser -----------------------------------------------------

let headBefore = '';

When('a visitor tries the demo', async function (this: BarkWorld) {
	headBefore = fakeGitHub.latest().sha;
	await this.page!.goto(this.baseUrl + '/auth/signin');
	await this.page!.getByRole('link', { name: 'Try the demo' }).click();
	await this.page!.waitForLoadState();
});

Then('the demo band says {string}', async function (this: BarkWorld, text: string) {
	assert.ok((await this.page!.locator('[data-demo-band]').innerText()).includes(text));
});

Then('nothing was committed to the repository', function () {
	assert.equal(fakeGitHub.latest().sha, headBefore);
});

Then('another visitor sees {string} on {string}', async function (this: BarkWorld, text: string, path: string) {
	const page = await newVisitor();
	await page.goto(this.baseUrl + '/auth/demo');
	await page.goto(this.baseUrl + path);
	const body = await page.locator('main').innerText();
	await page.context().close();
	assert.ok(body.includes(text), body);
});

When('the visitor asks for a link to upload {string} to the bucket', async function (this: BarkWorld, name: string) {
	const res = await this.page!.request.post(this.baseUrl + '/media/upload-url', {
		data: { name, type: 'audio/mpeg', size: 1000 },
		headers: { origin: this.origin }
	});
	this.lastStatus = res.status();
	this.lastBody = await res.text();
});

// --- feature 040, the storage ---------------------------------------------------------

/** Gherkin keeps \\n as two characters */
const lines = (s: string) => s.replace(/\\n/g, '\n');

let snapshot: SnapshotFiles;
let drafts: MemoryDrafts;
let demo: DemoFiles;
let failure: Error | undefined;

Given('the demo starts from:', function (table: { raw(): string[][] }) {
	snapshot = new SnapshotFiles({ files: table.raw().map(([path, text]) => ({ path, text: lines(text) })) });
	drafts = new MemoryDrafts();
	demo = new DemoFiles(snapshot, drafts);
	failure = undefined;
});

When('the visitor saves {string} as {string}', async function (path: string, text: string) {
	const current = await demo.read(path);
	await demo.commit([{ path, text: lines(text) }], 'save', { [path]: current?.sha ?? null });
});

When('the visitor deletes {string}', async function (path: string) {
	await demo.commit([{ path, delete: true }], 'delete');
});

When('the visitor saves {string} from a version that is no longer there', async function (path: string) {
	try {
		await demo.commit([{ path, text: 'late' }], 'save', { [path]: 'f'.repeat(40) });
	} catch (e) {
		failure = e as Error;
	}
});

When('the visitor uploads a picture of {int} MB', async function (mb: number) {
	try {
		await demo.commit([{ path: 'media/big.png', bytes: new Uint8Array(mb * 1024 * 1024) }], 'upload');
	} catch (e) {
		failure = e as Error;
	}
});

Then('the visitor reads {string} as {string}', async function (path: string, text: string) {
	assert.equal((await demo.read(path))?.text, lines(text));
});

Then('the visitor no longer finds {string}', async function (path: string) {
	assert.equal(await demo.read(path), null);
	const dir = path.split('/').slice(0, -1).join('/');
	assert.ok(!(await demo.list(dir)).some((f) => f.path === path));
});

Then('a new visitor reads {string} as {string}', async function (path: string, text: string) {
	assert.equal((await new DemoFiles(snapshot, new MemoryDrafts()).read(path))?.text, lines(text));
});

Then('the save is stopped as a conflict', function () {
	assert.ok(failure instanceof ConflictError, String(failure));
});

Then('the demo says it keeps up to {int} MB', function (mb: number) {
	assert.ok(failure instanceof DemoLimitError, String(failure));
	assert.ok(failure.message.includes(`${mb} MB`), failure.message);
});

Then('the visitor\'s changes are only in their drafts', async function () {
	const kept: Drafts = await drafts.load();
	assert.ok(Object.keys(kept).length > 0);
	assert.equal(await snapshot.read('posts/new.md'), null);
});

Then('the demo configuration says the demo is {word}', async function (state: string) {
	assert.equal((await loadConfig(demo)).site.demo, state === 'on');
});

// --- feature 040, the setting -------------------------------------------------------

When(/^the editor turns the demo (on|off)$/, async function (this: BarkWorld, state: string) {
	const live = (await this.store.config()).site.liveReload;
	const result = await this.schema().setSite({ liveReload: live, demo: state === 'on' }, { version: this.settingsVersion });
	assert.ok(result.ok, JSON.stringify(result));
});

Then(/^the demo is (on|off)$/, async function (this: BarkWorld, state: string) {
	for (let i = 0; i < 20; i++) {
		// @ui: the server writes after a redirect
		if ((await this.store.config()).site.demo === (state === 'on')) return;
		await new Promise((r) => setTimeout(r, 100));
	}
	assert.equal((await this.store.config()).site.demo, state === 'on');
});

When('they ask for {string} without the UI', async function (this: BarkWorld, path: string) {
	const response = await this.page!.request.get(this.baseUrl + path, { maxRedirects: 0 });
	this.lastStatus = response.status();
	this.lastBody = await response.text();
});
