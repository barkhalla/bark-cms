import assert from 'node:assert/strict';
import { When, Then } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world.ts';

// Feature 034

When('they open the entry {string} from the list', async function (this: BarkWorld, title: string) {
	await this.page!.locator('ol.entries').getByRole('link', { name: title, exact: true }).click();
	await this.page!.waitForSelector('[data-editor]');
});

When('they go back to the list through {string} in the page bar', async function (this: BarkWorld, label: string) {
	await this.page!.locator('[data-editor]').getByRole('link', { name: label, exact: true }).click();
	await this.page!.waitForSelector('ol.entries');
});

When('they open {string} in the sidebar', async function (this: BarkWorld, label: string) {
	await this.page!.locator('nav').getByRole('link', { name: label, exact: true }).first().click();
	await this.page!.waitForSelector('ol.entries');
});

let scrolled = 0;

When('they scroll down to {string} and type {string} into it', async function (this: BarkWorld, label: string, text: string) {
	const field = this.page!.getByLabel(label, { exact: true });
	await field.scrollIntoViewIfNeeded();
	await field.fill(text);
	scrolled = await this.page!.evaluate(() => scrollY);
	assert.ok(scrolled > 100, `the page should have scrolled, it is at ${scrolled}`);
});

Then('the page is still scrolled down to {string}', async function (this: BarkWorld, label: string) {
	const now = await this.page!.evaluate(() => scrollY);
	assert.ok(Math.abs(now - scrolled) < 5, `scrolled to ${scrolled} before saving, ${now} after`);
	assert.ok(await this.page!.getByLabel(label, { exact: true }).isVisible());
});

Then('the file {string} has the line {string}', async function (this: BarkWorld, relative: string, line: string) {
	const has = () => (this.readText(relative) ?? '').split('\n').includes(line);
	for (let i = 0; i < 50 && !has(); i++) await new Promise((r) => setTimeout(r, 100));
	assert.ok(has(), this.readText(relative));
});
