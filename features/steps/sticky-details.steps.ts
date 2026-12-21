import { Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { Locator } from 'playwright';
import type { BarkWorld } from '../support/world.ts';

When('they scroll to the end of the page', async function (this: BarkWorld) {
	await this.page!.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	await this.page!.waitForTimeout(150);
});

/** whole, not under the top bar, and (feature 064) not scrolled out of the details column */
const inView = (target: Locator) =>
	target.evaluate((el) => {
		const r = el.getBoundingClientRect();
		const bar = document.querySelector('[data-bar]')?.getBoundingClientRect().bottom ?? 0;
		const box = el.closest('[data-side]')?.getBoundingClientRect();
		const top = Math.max(bar, box?.top ?? 0);
		const bottom = Math.min(window.innerHeight, box?.bottom ?? Infinity);
		return r.top >= top - 1 && r.bottom <= bottom + 1;
	});

When('they scroll the details column to its end', async function (this: BarkWorld) {
	await this.page!.locator('[data-side]').evaluate((el) => el.scrollTo(0, el.scrollHeight));
	await this.page!.waitForTimeout(150);
});

const field = (w: BarkWorld, label: string) => w.page!.getByLabel(label, { exact: true });
const button = (w: BarkWorld, name: string) => w.page!.getByRole('button', { name, exact: true });

Then(/^the "([^"]+)" field is (not )?in view$/, async function (this: BarkWorld, label: string, not?: string) {
	assert.equal(await inView(field(this, label)), !not, `"${label}" is ${not ? '' : 'not '}in view`);
});

Then(/^the "([^"]+)" button is (not )?in view$/, async function (this: BarkWorld, name: string, not?: string) {
	assert.equal(await inView(button(this, name)), !not, `"${name}" is ${not ? '' : 'not '}in view`);
});

Then(/^the details column (does not )?stays?$/, async function (this: BarkWorld, not?: string) {
	const side = this.page!.locator('[data-side]');
	await side.waitFor();
	await this.page!.waitForTimeout(100);
	const position = await side.evaluate((el) => getComputedStyle(el).position);
	assert.equal(position === 'sticky', !not, `the column's position is ${position}`);
});
