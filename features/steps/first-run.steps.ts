import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { After, Given, Then, When } from '@cucumber/cucumber';
import type { Response } from 'playwright-core';
import { BASE_PATH } from '../support/browser';
import { fakeGitHub } from '../support/fake-github';
import { FAKE_GITHUB_PORT, type BarkWorld } from '../support/world';

// Feature 054: a built Bark with a repository and none of the app's values
const PORT = 4331;
const ORIGIN = `http://localhost:${PORT}`;
let server: ChildProcess | undefined;
const lastResponse = new WeakMap<BarkWorld, Response | null>();

Given('a Bark deployed for the fake repository without its GitHub App', async function (this: BarkWorld) {
	server = spawn('node', ['build'], {
		env: {
			PATH: process.env.PATH ?? '',
			PORT: String(PORT),
			ORIGIN,
			GITHUB_REPO: fakeGitHub.repo,
			GITHUB_API_URL: `http://localhost:${FAKE_GITHUB_PORT}`,
			GITHUB_WEB_URL: `http://localhost:${FAKE_GITHUB_PORT}`,
			BARK_RELEASES_URL: 'off'
		},
		stdio: ['ignore', 'ignore', 'inherit']
	});
	for (let i = 0; i < 50; i++) {
		try {
			await fetch(ORIGIN, { redirect: 'manual' });
			break;
		} catch {
			await new Promise((r) => setTimeout(r, 200));
		}
	}
	this.baseUrl = ORIGIN + BASE_PATH;
	this.origin = ORIGIN;
});

After({ tags: '@F054' }, async function () {
	if (!server) return;
	const stopped = new Promise((r) => server!.once('exit', r));
	server.kill();
	await stopped;
	server = undefined;
});

When('someone opens {string} on it', async function (this: BarkWorld, path: string) {
	lastResponse.set(this, await this.page!.goto(this.baseUrl + path));
});

Then('the page names the fake repository', async function (this: BarkWorld) {
	assert.ok((await this.page!.locator('main').innerText()).includes(fakeGitHub.repo));
});

Then('{word} says {string}', async function (this: BarkWorld, field: string, value: string) {
	assert.equal(await this.page!.getByLabel(field, { exact: true }).inputValue(), value);
});

Then(
	'GitHub was asked for a public app called {string} that signs in at {string}',
	function (this: BarkWorld, name: string, path: string) {
		const m = fakeGitHub.lastManifest as { name: string; public: boolean; callback_urls: string[]; redirect_url: string; default_permissions: Record<string, string> };
		assert.equal(m.name, name);
		assert.equal(m.public, true);
		assert.deepEqual(m.callback_urls, [this.baseUrl + path]);
		assert.equal(m.redirect_url, this.baseUrl + '/auth/setup');
		assert.deepEqual(m.default_permissions, { contents: 'write' });
	}
);

Then('the page shows a new SESSION_SECRET', async function (this: BarkWorld) {
	const value = await this.page!.getByLabel('SESSION_SECRET').inputValue();
	assert.ok(value.length >= 32, value);
});

Then('the page links to installing the app on the fake repository', async function (this: BarkWorld) {
	const href = await this.page!.getByRole('link', { name: /Install/ }).first().getAttribute('href');
	assert.equal(href, `http://localhost:${FAKE_GITHUB_PORT}/apps/bark-site/installations/new`);
});

// Feature 060
Then('{word} is marked {string}', async function (this: BarkWorld, field: string, mark: string) {
	const id = await this.page!.getByLabel(field, { exact: true }).getAttribute('aria-describedby');
	assert.equal((await this.page!.locator(`#${id}`).innerText()).trim(), mark);
});

Then('the values come before the link {string}, which opens in a new tab', async function (this: BarkWorld, name: string) {
	const link = this.page!.getByRole('link', { name });
	assert.equal(await link.getAttribute('target'), '_blank');
	const after = await link.evaluate((a) => !!(document.querySelector('#SESSION_SECRET')!.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING));
	assert.ok(after, 'the install link comes before the values');
});

Then('the last page was not to be cached', async function (this: BarkWorld) {
	const res = await this.page!.reload();
	assert.match(res?.headers()['cache-control'] ?? '', /no-store/);
});

When('GitHub answers with the code {string}', async function (this: BarkWorld, code: string) {
	const cookies = await this.page!.context().cookies();
	const state = cookies.find((c) => c.name === 'bark_setup')?.value ?? '';
	await this.page!.goto(`${this.baseUrl}/auth/setup?code=${code}&state=${state}`);
});

Then("the page's HTML has no {string}", async function (this: BarkWorld, text: string) {
	assert.ok(!(await this.page!.content()).includes(text));
});
