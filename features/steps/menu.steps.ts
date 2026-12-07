import assert from 'node:assert/strict';
import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import type { HuginWorld } from '../support/world';

Given('a configuration with the collections:', function (this: HuginWorld, table: DataTable) {
	const yaml = table
		.hashes()
		.map(
			({ name, label }) => `  - name: ${name}
    label: ${label}
    folder: ${name}
    fields:
      - { name: title, label: Title, type: string, required: true }`
		)
		.join('\n');
	this.writeFile('hugin.config.yml', `collections:\n${yaml}\n`);
});

const menu = (w: HuginWorld) => w.page!.locator('header [data-collection-menu]');

Then('the header shows the collection menu {string}', async function (this: HuginWorld, label: string) {
	assert.equal((await menu(this).locator('summary').innerText()).trim(), label);
});

Then('the header has no collection menu', async function (this: HuginWorld) {
	assert.equal(await menu(this).count(), 0);
});

Then('the header has no {string} link outside the menu', async function (this: HuginWorld, name: string) {
	// direct links in the nav = the "few collections" layout
	assert.equal(await this.page!.locator('header nav > a', { hasText: name }).count(), 0);
});

Then('there is a {string} link in the header', async function (this: HuginWorld, name: string) {
	assert.ok(await this.page!.locator('header').getByRole('link', { name, exact: true }).isVisible());
});

When('they open the collection menu', async function (this: HuginWorld) {
	await menu(this).locator('summary').click();
});

Then('the menu lists {string}', async function (this: HuginWorld, list: string) {
	// the collections only, not the "All collections" link at the end
	const items = await menu(this).locator('li:not(.all) a').allInnerTexts();
	assert.deepEqual(items.map((t) => t.trim()), list.split(', '));
});

Then('{string} is marked as the current collection', async function (this: HuginWorld, name: string) {
	const current = menu(this).locator('[aria-current="page"]');
	assert.equal((await current.innerText()).trim(), name);
});

When('they choose {string} in the menu', async function (this: HuginWorld, name: string) {
	await menu(this).getByRole('link', { name, exact: true }).click();
	await this.page!.waitForLoadState();
});

When('they press Escape', async function (this: HuginWorld) {
	await this.page!.keyboard.press('Escape');
});

When('they click outside the menu', async function (this: HuginWorld) {
	await this.page!.locator('main h1').click();
});

Then('the collection menu is closed', async function (this: HuginWorld) {
	assert.equal(await menu(this).evaluate((d) => (d as HTMLDetailsElement).open), false);
});
