import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 032

const list = (text: string) => (text ? text.split(', ') : []);

Then('the entry {string} shows the badges {string}', function (this: BarkWorld, slug: string, badges: string) {
	const entry = this.entries.find((e) => e.slug === slug);
	assert.ok(entry, `entry ${slug} should be listed`);
	assert.deepEqual((entry.badges ?? []).map((b) => b.text), list(badges));
});

Then('the entry {string} has no badge {string}', function (this: BarkWorld, slug: string, text: string) {
	const entry = this.entries.find((e) => e.slug === slug)!;
	assert.ok(!(entry.badges ?? []).some((b) => b.text === text));
});

const row = (w: BarkWorld, title: string) =>
	w.page!.locator('ol.entries > li').filter({ has: w.page!.locator('a.title > span', { hasText: new RegExp(`^${title}\\b`) }) });

const shown = async (w: BarkWorld, title: string) =>
	(await row(w, title).locator('[data-badges] .badge').evaluateAll((all) => all.map((b) => (b.firstChild?.textContent ?? '').trim())));

Then('the row {string} shows the badges {string}', async function (this: BarkWorld, title: string, badges: string) {
	assert.deepEqual(await shown(this, title), list(badges));
});

Then('the row {string} shows no badges', async function (this: BarkWorld, title: string) {
	assert.deepEqual(await shown(this, title), []);
});

Then('the filter offers {string}', async function (this: BarkWorld, links: string) {
	const texts = await this.page!.locator('[data-filter] a').allInnerTexts();
	assert.deepEqual(texts.map((t) => t.replace(/\s+/g, ' ').trim()), list(links));
});

When('they show {string}', async function (this: BarkWorld, name: string) {
	const link = this.page!.locator('[data-filter] a').filter({ hasText: new RegExp(`^${name}\\s+\\d+$`) });
	await link.click();
	await this.page!.waitForFunction((n) => document.querySelector('[data-filter] a[aria-current="page"]')?.textContent?.trim().startsWith(n), name);
});

Then('the list shows {string}', async function (this: BarkWorld, titles: string) {
	const texts = await this.page!.locator('ol.entries > li a.title').allInnerTexts();
	assert.deepEqual(texts.map((t) => t.split(',')[0].trim()), list(titles));
});

Then('the address ends with {string}', function (this: BarkWorld, end: string) {
	assert.ok(this.page!.url().endsWith(end), this.page!.url());
});

Then('the badges of {string} sit under its title', async function (this: BarkWorld, title: string) {
	const r = row(this, title);
	const t = (await r.locator('a.title').boundingBox())!;
	const b = (await r.locator('[data-badges]').boundingBox())!;
	assert.ok(b.y >= t.y + t.height - 1, `badges at ${b.y}, title ends at ${t.y + t.height}`);
});

Then('the dates of {string} end at the same place', async function (this: BarkWorld, titles: string) {
	const ends = await Promise.all(
		list(titles).map(async (t) => {
			const box = (await row(this, t).locator('time').boundingBox())!;
			return Math.round(box.x + box.width);
		})
	);
	assert.ok(ends.every((e) => Math.abs(e - ends[0]) <= 1), `dates end at ${ends.join(', ')}`);
});

When('they tick {string} in the {string} editor', async function (this: BarkWorld, box: string, label: string) {
	await this.page!
		.locator('details[data-field]')
		.filter({ has: this.page!.locator('summary [data-cell="label"]', { hasText: new RegExp(`^${label}$`) }) })
		.locator('[data-editor]')
		.getByLabel(box, { exact: true })
		.check();
});
