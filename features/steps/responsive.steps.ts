import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 013: measured in the real browser, not guessed from the CSS.

Given('the browser is {int} px wide', async function (this: BarkWorld, width: number) {
	await this.page!.setViewportSize({ width, height: 900 });
});

Then("the page doesn't scroll sideways", async function (this: BarkWorld) {
	const extra = await this.page!.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
	assert.ok(extra <= 0, `the page is ${extra} px wider than the screen`);
});

/** Text elements (not inputs, not the collection menu button) cut off with an ellipsis */
async function cutTexts(w: BarkWorld, scope: string) {
	return w.page!.evaluate((scope) => {
		return [...document.querySelectorAll(`${scope} *`)]
			.filter((e) => e.children.length === 0 && (e.textContent ?? '').trim() !== '')
			.filter((e) => !e.closest('input, textarea, select, summary.menu-button, .menu'))
			.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow === 'ellipsis')
			.map((e) => (e.textContent ?? '').trim());
	}, scope);
}

Then('no text on the page is cut off', async function (this: BarkWorld) {
	const cut = await cutTexts(this, 'main');
	assert.deepEqual(cut, [], `cut off: ${cut.join(', ')}`);
});

Then(
	'the field {string} shows {string}, {string} and nothing cut off',
	async function (this: BarkWorld, label: string, key: string, type: string) {
		const row = this.page!.locator('summary.row', { hasText: label });
		const text = await row.innerText();
		assert.ok(text.includes(key) && text.includes(type), text);
		const box = await row.boundingBox();
		assert.ok(box && box.width <= 390, `row is ${box?.width} px wide`);
		assert.deepEqual(await cutTexts(this, 'details[data-field]'), []);
	}
);
