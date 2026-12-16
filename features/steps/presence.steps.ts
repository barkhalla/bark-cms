import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { openAs } from '../support/browser';
import type { BarkWorld } from '../support/world';
import { shownName } from '../support/world';

// Feature 018: a second person, in a second browser (JavaScript off).

async function other(w: BarkWorld, login: string) {
	return w.others[login] ?? (await openAs(w, login));
}

async function visit(w: BarkWorld, login: string, path: string) {
	const page = await other(w, login);
	await page.goto(w.baseUrl + path);
	await page.waitForLoadState();
	return page;
}

Given('{string} is editing {string}', async function (this: BarkWorld, login: string, path: string) {
	const page = await visit(this, login, path);
	assert.ok(await page.getByRole('button', { name: 'Save', exact: true }).first().isVisible(), `${login} can't edit ${path}`);
});

When('{string} opens {string}', async function (this: BarkWorld, login: string, path: string) {
	await visit(this, login, path);
});

When('{string} opens {string} again', async function (this: BarkWorld, login: string, path: string) {
	await visit(this, login, path);
});

Given(
	'{string} saves {string} with the title {string}',
	async function (this: BarkWorld, login: string, path: string, title: string) {
		const page = await visit(this, login, `${path}?edit=1`);
		await page.getByLabel('Title').first().fill(title);
		await page.getByRole('button', { name: 'Save', exact: true }).first().click();
		await page.waitForLoadState();
		assert.ok(page.url().includes('saved=1'), `${login}'s save didn't go through: ${page.url()}`);
	}
);

Then('the {string} field is read-only', async function (this: BarkWorld, label: string) {
	assert.ok(await this.page!.getByLabel(label).first().isDisabled(), `${label} can be changed`);
});

Then('the {string} field can be changed', async function (this: BarkWorld, label: string) {
	assert.ok(await this.page!.getByLabel(label).first().isEnabled(), `${label} is read-only`);
});

Then('there is no {string} button', async function (this: BarkWorld, name: string) {
	assert.equal(await this.page!.getByRole('button', { name: shownName(name) }).count(), 0);
});

Then('{string} is marked {string}', async function (this: BarkWorld, title: string, label: string) {
	const row = this.page!.locator('main li').filter({ hasText: title });
	await row.getByRole('img', { name: label }).first().waitFor({ state: 'visible', timeout: 3000 });
});

Then('{string} sees nobody editing {string}', async function (this: BarkWorld, login: string, title: string) {
	const row = this.others[login].locator('main li').filter({ hasText: title });
	assert.equal(await row.locator('[data-editing]').count(), 0, `someone is shown editing ${title}`);
});

Then('{string} can edit the entry', async function (this: BarkWorld, login: string) {
	const page = this.others[login];
	assert.ok(await page.getByLabel('Title').first().isEnabled(), `${login} got the entry read-only`);
	assert.equal(await page.locator('[data-presence]').count(), 0, `${login} is told someone is editing`);
});

Then('the page links to {string} in a new tab', async function (this: BarkWorld, name: string) {
	const link = this.page!.locator('main').getByRole('link', { name, exact: true });
	assert.equal(await link.getAttribute('target'), '_blank');
});
