import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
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
