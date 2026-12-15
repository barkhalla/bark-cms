import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 045, in the browser
const tip = (w: BarkWorld) => w.page!.getByRole('dialog', { name: 'Writing tip' });
const box = (w: BarkWorld) => w.page!.locator('[data-writing-box]');
const mark = (w: BarkWorld, text: string) => w.page!.locator('.bark-pattern', { hasText: text }).first();
let saved = '';

Then('the text has {int} marks', async function (this: BarkWorld, n: number) {
	if (this.js) await this.page!.locator('.bark-prose').waitFor();
	await assert.doesNotReject(async () => {
		for (let i = 0; i < 20 && (await this.page!.locator('.bark-pattern').count()) !== n; i++) await this.page!.waitForTimeout(50);
	});
	assert.equal(await this.page!.locator('.bark-pattern').count(), n);
});

When('they click the mark {string}', async function (this: BarkWorld, text: string) {
	saved = this.readText('posts/hello.md');
	await mark(this, text).click();
});

When('they put the cursor in the mark {string} and press {string}', async function (this: BarkWorld, text: string, key: string) {
	await mark(this, text).click();
	await this.page!.keyboard.press('Escape');
	await this.page!.keyboard.press(key);
});

Then('the tip shows {string}, {string} and {string}', async function (this: BarkWorld, name: string, text: string, count: string) {
	const t = tip(this);
	await t.waitFor();
	assert.equal((await t.locator('.tip-name').innerText()).toLowerCase(), name.toLowerCase());
	assert.equal(await t.locator('.tip-text').innerText(), text);
	assert.equal(await t.locator('.tip-count').innerText(), count);
});

When('they press {string} in the tip', async function (this: BarkWorld, name: string) {
	await tip(this).getByRole('button', { name, exact: false }).click();
});

When('they press the key {string}', async function (this: BarkWorld, key: string) {
	await this.page!.keyboard.press(key);
});

When('they type {string}', async function (this: BarkWorld, text: string) {
	await this.page!.keyboard.type(text);
});

When('they type {string} and take it back', async function (this: BarkWorld, text: string) {
	await this.page!.keyboard.type(text);
	for (const _ of text) await this.page!.keyboard.press('Backspace');
});

Then('no tip is open', async function (this: BarkWorld) {
	await tip(this).waitFor({ state: 'detached' });
});

Then('the Writing patterns box says {string}', async function (this: BarkWorld, text: string) {
	const found = await box(this)
		.getByText(text)
		.first()
		.waitFor({ timeout: 3000 })
		.then(
			() => true,
			() => false
		);
	assert.ok(found, `box: ${await box(this).innerText()}`);
});

When('they open {string} in the Writing patterns box and press {string}', async function (this: BarkWorld, rule: string, place: string) {
	await box(this).getByRole('button', { name: rule }).click();
	await box(this).getByText(place).click();
});

When('they switch the marks off in the Writing patterns box', async function (this: BarkWorld) {
	await box(this).getByRole('checkbox', { name: 'Marks' }).uncheck();
});

Then('the tip sits at the bottom of the screen, full width', async function (this: BarkWorld) {
	const t = tip(this);
	await t.waitFor();
	const r = (await t.boundingBox())!;
	const view = this.page!.viewportSize()!;
	assert.equal(Math.round(r.x), 0);
	assert.equal(Math.round(r.width), view.width);
	assert.equal(Math.round(r.y + r.height), view.height);
	const next = (await t.getByRole('button', { name: /Next/ }).boundingBox())!;
	assert.ok(next.height >= 48, `Next is ${next.height} px tall`);
});

Then('the file {string} is unchanged', function (this: BarkWorld, relative: string) {
	assert.equal(this.readText(relative), saved);
});

Given('writing patterns are on in {string}', function (this: BarkWorld, lang: string) {
	this.writeFile('bark.config.yml', `${this.readText('bark.config.yml')}\nwriting:\n  check: true\n  language: ${lang}\n`);
});
