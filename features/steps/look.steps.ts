import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Appearance, Theme } from '../../src/lib/server/cms/config';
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
