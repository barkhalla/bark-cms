import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import type { Page } from 'playwright-core';
import type { BarkWorld } from '../support/world';

// Feature 055: the count is found the way a screen reader finds it, through the field's aria-describedby

async function countOf(page: Page, label: string) {
	// The label whose text is the field's name (with or without "· required")
	const tag = page.locator('label[for]').filter({ hasText: new RegExp(`^\\s*${label}(\\s|·|$)`) }).first();
	const field = page.locator(`[id="${await tag.getAttribute('for')}"]`);
	const ids = ((await field.getAttribute('aria-describedby')) ?? '').split(' ').filter((id) => id.endsWith('-count'));
	assert.equal(ids.length, 1, `"${label}" has no count in its aria-describedby`);
	return page.locator(`[id="${ids[0]}"]`);
}

async function until(check: () => Promise<boolean>, what: () => Promise<string>, ms = 5000) {
	const end = Date.now() + ms;
	while (Date.now() < end) {
		if (await check()) return;
		await new Promise((r) => setTimeout(r, 50));
	}
	assert.fail(await what());
}

Then('the count of {string} says {string}', async function (this: BarkWorld, label: string, text: string) {
	const count = await countOf(this.page!, label);
	await until(
		async () => (await count.innerText()).trim() === text,
		async () => `the count of "${label}" says "${(await count.innerText()).trim()}"`
	);
});

Then(/^the count of "([^"]+)" is (a warning|a limit|plain)$/, async function (this: BarkWorld, label: string, kind: string) {
	const count = await countOf(this.page!, label);
	const want = { 'a warning': 'warn', 'a limit': 'limit', plain: 'ok' }[kind];
	await until(
		async () => (await count.getAttribute('data-state')) === want,
		async () => `the count of "${label}" is "${await count.getAttribute('data-state')}"`
	);
});

// Feature 055 (option D): Save stays on; pressing it with problems shows a box that links to each field

const box = (page: Page) => page.locator('[data-problems]');

Then('the problems box says {string}', async function (this: BarkWorld, text: string) {
	const heading = box(this.page!).locator('h2');
	await until(
		async () => (await heading.count()) > 0 && (await heading.innerText()).trim() === text,
		async () => `the problems box says "${(await heading.count()) ? (await heading.innerText()).trim() : '(no box)'}"`
	);
});

Then('the problems box lists {string}', async function (this: BarkWorld, text: string) {
	const link = box(this.page!).getByRole('link', { name: text, exact: true });
	await until(
		async () => (await link.count()) === 1,
		async () => `the problems box lists: ${JSON.stringify(await box(this.page!).locator('a').allInnerTexts())}`
	);
});

Then('there is no problems box', async function (this: BarkWorld) {
	await until(
		async () => (await box(this.page!).count()) === 0,
		async () => 'the problems box is still there'
	);
});

Then('the focus is on the problems box', async function (this: BarkWorld) {
	await until(
		async () => this.page!.evaluate(() => document.activeElement?.hasAttribute('data-problems') ?? false),
		async () => `the focus is on ${await this.page!.evaluate(() => document.activeElement?.outerHTML.slice(0, 80))}`
	);
});

When('they follow the problem {string}', async function (this: BarkWorld, text: string) {
	await box(this.page!).getByRole('link', { name: text, exact: true }).click();
});

Then('the focus is in {string}', async function (this: BarkWorld, label: string) {
	const tag = this.page!.locator('label[for]').filter({ hasText: new RegExp(`^\\s*${label}(\\s|·|$)`) }).first();
	const id = await tag.getAttribute('for');
	await until(
		async () => this.page!.evaluate((id) => document.activeElement?.id === id, id),
		async () => `the focus is on ${await this.page!.evaluate(() => document.activeElement?.id)}`
	);
});
