import assert from 'node:assert/strict';
import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 014: the sidebar (it replaced feature 006's header menu).

const collectionYaml = (name: string, label: string) => `  - name: ${name}
    label: ${label}
    folder: ${name}
    fields:
      - { name: title, label: Title, type: string, required: true }`;

Given('a configuration with the collections:', function (this: BarkWorld, table: DataTable) {
	const yaml = table
		.hashes()
		.map(({ name, label }) => collectionYaml(name, label))
		.join('\n');
	this.writeFile('bark.config.yml', `collections:\n${yaml}\n`);
});

Given('a configuration with {int} collections', function (this: BarkWorld, count: number) {
	const yaml = Array.from({ length: count }, (_, i) => collectionYaml(`c${i + 1}`, `Collection ${i + 1}`)).join('\n');
	this.writeFile('bark.config.yml', `collections:\n${yaml}\n`);
});

Given('an entry with a date, a choice and a yes\\/no', function (this: BarkWorld) {
	this.writeFile(
		'bark.config.yml',
		`collections:
  - name: news
    label: News
    folder: news
    fields:
      - { name: title, label: Title, type: string, required: true }
      - { name: date, label: Date, type: date }
      - { name: game, label: Game, type: select, options: [Dimenshaper, Hexactly] }
      - { name: draft, label: Draft, type: boolean }
      - { name: body, label: Body, type: markdown }
`
	);
	this.writeEntry('news', 'moin', { title: 'Moin', date: '2026-11-01', game: 'Hexactly', draft: false }, 'Hello.\n');
});

Given('the browser is {int} by {int} px', async function (this: BarkWorld, width: number, height: number) {
	await this.page!.setViewportSize({ width, height });
});

const sidebar = (w: BarkWorld) => w.page!.locator('[data-sidebar]');
const collectionLinks = (w: BarkWorld) => sidebar(w).locator('[data-collections] a');

Then('the sidebar lists {string}', async function (this: BarkWorld, list: string) {
	const names = [];
	for (const link of await collectionLinks(this).all()) {
		if (await link.isVisible()) names.push((await link.innerText()).trim());
	}
	assert.deepEqual(names, list.split(', '));
});

Then('{string} is marked as the current collection', async function (this: BarkWorld, name: string) {
	const current = sidebar(this).locator('[data-collections] [aria-current="page"]');
	assert.equal((await current.innerText()).trim(), name);
});

When('they choose {string} in the sidebar', async function (this: BarkWorld, name: string) {
	await sidebar(this).getByRole('link', { name, exact: true }).click();
	await this.page!.waitForLoadState();
});

Then('the sidebar has a {string} link', async function (this: BarkWorld, name: string) {
	assert.ok(await sidebar(this).getByRole('link', { name, exact: true }).isVisible());
});

Then('there is no collection menu', async function (this: BarkWorld) {
	assert.equal(await this.page!.locator('[data-collection-menu]').count(), 0);
});

Then('the collection list scrolls inside the sidebar', async function (this: BarkWorld) {
	const list = sidebar(this).locator('[data-collections]');
	const { scroll, client } = await list.evaluate((e) => ({ scroll: e.scrollHeight, client: e.clientHeight }));
	assert.ok(scroll > client, `list is ${client} px tall and holds ${scroll} px: it doesn't scroll`);
	const pageTall = await this.page!.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
	assert.ok(pageTall <= 0, `the page is ${pageTall} px taller than the screen`);
});

Then('the {string} link is on screen', async function (this: BarkWorld, name: string) {
	const box = await sidebar(this).getByRole('link', { name, exact: true }).boundingBox();
	const view = this.page!.viewportSize()!;
	assert.ok(box && box.y >= 0 && box.y + box.height <= view.height, `"${name}" is at ${box?.y}`);
});

When('they type {string} into {string}', async function (this: BarkWorld, text: string, label: string) {
	await this.page!.getByLabel(label).fill(text);
});

Then('the {string} field is not shown', async function (this: BarkWorld, label: string) {
	assert.equal(await this.page!.getByLabel(label).isVisible(), false);
});

async function boxOf(w: BarkWorld, label: string) {
	const box = await w.page!.getByLabel(label).first().boundingBox();
	assert.ok(box, `no visible field "${label}"`);
	return box;
}

Then(
	'{string}, {string} and {string} are to the right of {string} and {string}',
	async function (this: BarkWorld, a: string, b: string, c: string, left1: string, left2: string) {
		const lefts = [await boxOf(this, left1), await boxOf(this, left2)];
		const rightEdge = Math.max(...lefts.map((box) => box.x + box.width));
		for (const label of [a, b, c]) {
			const box = await boxOf(this, label);
			assert.ok(box.x >= rightEdge, `"${label}" starts at ${box.x}, the main column ends at ${rightEdge}`);
		}
	}
);

Then('{string} is below {string}', async function (this: BarkWorld, below: string, above: string) {
	const a = await boxOf(this, above);
	const b = await boxOf(this, below);
	assert.ok(b.y >= a.y + a.height, `"${below}" at ${b.y} is not under "${above}" (ends at ${a.y + a.height})`);
});

const details = (w: BarkWorld) => w.page!.locator('[data-details]');

Then('the details column shows {string}', async function (this: BarkWorld, text: string) {
	assert.ok((await details(this).innerText()).includes(text));
});

Then('the details column has the {string} button', async function (this: BarkWorld, name: string) {
	assert.ok(await details(this).getByRole('button', { name, exact: true }).isVisible());
});

Then('the sidebar is hidden', async function (this: BarkWorld) {
	await sidebar(this).locator('[data-collections]').waitFor({ state: 'hidden', timeout: 3000 });
});

When('they press Escape', async function (this: BarkWorld) {
	await this.page!.keyboard.press('Escape');
});
