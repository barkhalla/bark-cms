import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { BASE_PATH } from '../support/browser';
import type { BarkWorld } from '../support/world';

// Feature 030: the first page

const section = (w: BarkWorld, heading: string) =>
	w.page!.locator('main section').filter({ has: w.page!.getByRole('heading', { name: heading, exact: true }) });

Then('the heading says {string}', async function (this: BarkWorld, text: string) {
	assert.equal((await this.page!.locator('main h1').innerText()).trim(), text);
});

Then('the page has the link {string}', async function (this: BarkWorld, name: string) {
	// JavaScript fills in "Continue" from what this browser opened
	await this.page!.locator('main').getByRole('link', { name, exact: true }).waitFor({ state: 'visible', timeout: 5000 });
});

Then('{string} is under {string}', async function (this: BarkWorld, text: string, heading: string) {
	const body = await section(this, heading).innerText();
	assert.ok(body.includes(text), `"${text}" not under "${heading}":\n${body}`);
});

Then('there is no {string} section', async function (this: BarkWorld, heading: string) {
	assert.equal(await section(this, heading).count(), 0);
});

Then('the {string} link opens {string}', async function (this: BarkWorld, name: string, path: string) {
	const href = await this.page!.locator('main').getByRole('link', { name, exact: true }).getAttribute('href');
	assert.equal(href, `${BASE_PATH}${path}`);
});

Given('the editor has opened {string} in the browser', async function (this: BarkWorld, path: string) {
	await this.page!.goto(this.baseUrl + path);
	// remembered once the page's JavaScript runs
	await this.page!.waitForFunction((p) => (localStorage.getItem('bark:recent') ?? '').includes(p), path);
});
