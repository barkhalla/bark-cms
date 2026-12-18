import assert from 'node:assert/strict';
import { Then, When, type DataTable } from '@cucumber/cucumber';
import type { Page } from 'playwright-core';
import type { BarkWorld } from '../support/world';

// Feature 061 in the browser: a rules list is found by its legend, its rows by their number.

const list = (page: Page, label: string) => page.getByRole('group', { name: new RegExp(`^${label}`) }).first();
const rows = (page: Page, label: string) => list(page, label).locator(':scope > ol > li[data-rule]');
const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

async function until(check: () => Promise<boolean>, what: () => Promise<string>, ms = 5000) {
	const end = Date.now() + ms;
	while (Date.now() < end) {
		if (await check()) return;
		await new Promise((r) => setTimeout(r, 50));
	}
	assert.fail(await what());
}

/** number, conditions, arrow and summary, without the warning */
async function shown(page: Page, label: string) {
	return rows(page, label).evaluateAll((items) =>
		items.map((li) =>
			[...li.querySelectorAll(':scope > details > summary .summary-text > :not([data-never])')]
				.map((e) => (e as HTMLElement).innerText)
				.join(' ')
				.replace(/\s+/g, ' ')
				.trim()
		)
	);
}

Then('the rules of {string} read:', async function (this: BarkWorld, label: string, table: DataTable) {
	const want = table.raw().map(([row]) => clean(row));
	await until(
		async () => JSON.stringify(await shown(this.page!, label)) === JSON.stringify(want),
		async () => `the rules read ${JSON.stringify(await shown(this.page!, label))}`
	);
});

Then('the rules of {string} start with:', async function (this: BarkWorld, label: string, table: DataTable) {
	const want = table.raw().map(([row]) => clean(row));
	await until(
		async () => JSON.stringify((await shown(this.page!, label)).slice(0, want.length)) === JSON.stringify(want),
		async () => `the rules read ${JSON.stringify(await shown(this.page!, label))}`
	);
});

Then('rule {int} of {string} says {string}', async function (this: BarkWorld, n: number, label: string, text: string) {
	assert.equal(clean(await rows(this.page!, label).nth(n - 1).locator('[data-never]').innerText()), text);
});

Then('no rule of {string} has a warning', async function (this: BarkWorld, label: string) {
	assert.equal(await list(this.page!, label).locator('[data-never]').count(), 0);
});

async function tableOf(page: Page, caption: string) {
	// The table is named by its caption, as a screen reader finds it
	const table = page.getByRole('table', { name: new RegExp(`^${caption}`) });
	return table.evaluate((el) =>
		[...el.querySelectorAll('tr')].map((tr) =>
			[...tr.children].map((cell) => {
				if (cell.tagName === 'TH' || cell.classList.contains('corner')) return (cell.textContent ?? '').trim().toLowerCase();
				const rules = (cell as HTMLElement).dataset.rules ?? '';
				return rules ? rules.split(' ').join(' → ') : '—';
			})
		)
	);
}

Then('the table {string} reads:', async function (this: BarkWorld, caption: string, table: DataTable) {
	const want = table.raw();
	await until(
		async () => JSON.stringify(await tableOf(this.page!, caption)) === JSON.stringify(want),
		async () => `the table reads ${JSON.stringify(await tableOf(this.page!, caption))}`
	);
});

When('they move rule {int} of {string} up {int} times', async function (this: BarkWorld, n: number, label: string, times: number) {
	for (let i = 0; i < times; i++) {
		await rows(this.page!, label).nth(n - 1 - i).locator('button[value^="up|"]').click();
		await this.page!.waitForLoadState();
	}
});

When('they tick {string} in rule {int} of {string}', async function (this: BarkWorld, option: string, n: number, label: string) {
	const row = rows(this.page!, label).nth(n - 1);
	await row.locator(':scope > details > summary .line').click();
	await row.getByLabel(option, { exact: true }).check();
});

When('they point at rule {int} of {string}', async function (this: BarkWorld, n: number, label: string) {
	await rows(this.page!, label).nth(n - 1).locator(':scope > details > summary').hover();
});

Then('{int} cells of {string} are marked', async function (this: BarkWorld, count: number, caption: string) {
	const marked = this.page!.getByRole('table', { name: new RegExp(`^${caption}`) }).locator('td.hot');
	await until(
		async () => (await marked.count()) === count,
		async () => `${await marked.count()} cells are marked`
	);
});
