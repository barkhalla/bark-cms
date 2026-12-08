import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Appearance, Layout, Theme } from '../../src/lib/server/cms/config';
import type { BarkWorld } from '../support/world';

// Feature 015: the look (theme and appearance) in bark.config.yml and on the page.

async function setLook(w: BarkWorld, theme: string, appearance: string) {
	const result = await w
		.schema()
		.setLook({ theme: theme as Theme, appearance: appearance as Appearance }, { version: w.settingsVersion });
	assert.ok(result.ok, JSON.stringify(result));
}

When('the admin sets the look to {string} and {string}', async function (this: BarkWorld, t: string, a: string) {
	await setLook(this, t, a);
});

Given('the look is set to {string} and {string}', async function (this: BarkWorld, t: string, a: string) {
	await setLook(this, t, a);
});

Then('the look is {string} and {string}', async function (this: BarkWorld, theme: string, appearance: string) {
	let site = (await this.store.config()).site;
	for (let i = 0; i < 20 && (site.theme !== theme || site.appearance !== appearance); i++) {
		await new Promise((r) => setTimeout(r, 100)); // @ui: the server writes after a redirect
		site = (await this.store.config()).site;
	}
	assert.deepEqual({ theme: site.theme, appearance: site.appearance }, { theme, appearance });
});

When('they choose {string} and {string}', async function (this: BarkWorld, theme: string, appearance: string) {
	// by accessible name: the card's sample and hint are not part of it
	await this.page!.getByRole('radio', { name: theme, exact: true }).check();
	await this.page!.getByRole('radio', { name: appearance, exact: true }).check();
});

Then('the page is drawn in {string} and {string}', async function (this: BarkWorld, theme: string, appearance: string) {
	const html = this.page!.locator('html');
	assert.equal(await html.getAttribute('data-theme'), theme);
	assert.equal(await html.getAttribute('data-appearance'), appearance);
});

Given(/^the computer is set to (dark|light)$/, async function (this: BarkWorld, scheme: 'dark' | 'light') {
	await this.page!.emulateMedia({ colorScheme: scheme });
});

Then(/^the page background is (dark|light)$/, async function (this: BarkWorld, shade: string) {
	const rgb = await this.page!.evaluate(() => getComputedStyle(document.body).backgroundColor);
	const [r, g, b] = (rgb.match(/\d+/g) ?? []).map(Number);
	const lightness = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
	assert.equal(lightness < 0.5 ? 'dark' : 'light', shade, `body background is ${rgb}`);
});

// Feature 017: the layout, set on its own

When('the admin sets the layout to {string}', async function (this: BarkWorld, layout: string) {
	const result = await this.schema().setLook({ layout: layout as Layout }, { version: this.settingsVersion });
	assert.ok(result.ok, JSON.stringify(result));
});

Given('the layout is set to {string}', async function (this: BarkWorld, layout: string) {
	const result = await this.schema().setLook({ layout: layout as Layout }, { version: this.settingsVersion });
	assert.ok(result.ok, JSON.stringify(result));
});

Then('the layout is {string}', async function (this: BarkWorld, layout: string) {
	let site = (await this.store.config()).site;
	for (let i = 0; i < 20 && site.layout !== layout; i++) {
		await new Promise((r) => setTimeout(r, 100)); // @ui: the server writes after a redirect
		site = (await this.store.config()).site;
	}
	assert.equal(site.layout, layout);
});

When('they choose the layout {string}', async function (this: BarkWorld, name: string) {
	await this.page!.getByRole('radio', { name, exact: true }).check();
});

const pane = (w: BarkWorld) => w.page!.locator('[data-entries-pane]');

Then('the entries pane lists {string}', async function (this: BarkWorld, list: string) {
	await pane(this).waitFor({ state: 'visible', timeout: 3000 });
	const titles = await pane(this).locator('[data-pane-entries] a .title').allInnerTexts();
	assert.deepEqual(titles.map((t) => t.trim()), list.split(', '));
});

Then('{string} is marked in the entries pane', async function (this: BarkWorld, title: string) {
	const marked = pane(this).locator('[data-pane-entries] a[aria-current="page"]');
	for (let i = 0; i < 40 && (await marked.count()) === 0; i++) await new Promise((r) => setTimeout(r, 50));
	assert.equal((await marked.locator('.title').innerText()).trim(), title);
});

Then('there is a rail with {string}', async function (this: BarkWorld, name: string) {
	await this.page!.locator('[data-rail]').getByRole('link', { name }).waitFor({ state: 'visible', timeout: 3000 });
});

When('they choose {string} in the entries pane', async function (this: BarkWorld, title: string) {
	await pane(this).locator('[data-pane-entries] a').filter({ has: this.page!.getByText(title, { exact: true }) }).click();
	await this.page!.waitForLoadState();
});

Then('the {string} field says {string}', async function (this: BarkWorld, label: string, value: string) {
	assert.equal(await this.page!.getByLabel(label).first().inputValue(), value);
});

Then('there is an entries pane', async function (this: BarkWorld) {
	await pane(this).waitFor({ state: 'visible', timeout: 3000 });
});

Then('there is no entries pane', async function (this: BarkWorld) {
	assert.equal(await pane(this).isVisible(), false);
	assert.equal(await this.page!.locator('[data-rail]').isVisible(), false);
});
