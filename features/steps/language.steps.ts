// Feature 029: Bark's interface language.
import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world.ts';
import { fakeGitHub } from '../support/fake-github.ts';

Given("the browser's language is {string}", async function (this: BarkWorld, header: string) {
	await this.page!.context().setExtraHTTPHeaders({ 'accept-language': header });
});

Then('the interface language is {string}', async function (this: BarkWorld, lang: string) {
	assert.equal(await this.page!.locator('html').getAttribute('lang'), lang);
	// the switch marks the language in use
	const pressed = this.page!.locator('[data-language-picker] button[aria-pressed="true"]').first();
	assert.equal(await pressed.getAttribute('value'), lang);
});

Then('the sidebar has the link {string}', async function (this: BarkWorld, name: string) {
	assert.ok(await this.page!.locator('[data-sidebar]').getByRole('link', { name, exact: true }).count(), `no "${name}" link`);
});

Then('they are still on {string}', async function (this: BarkWorld, path: string) {
	assert.equal(new URL(this.page!.url()).pathname, new URL(this.baseUrl + path).pathname);
});

Then('they are on the sign-in page in Spanish', async function (this: BarkWorld) {
	assert.ok(this.page!.url().startsWith(this.baseUrl + '/auth/signin'), this.page!.url());
	assert.ok(await this.page!.getByRole('link', { name: 'Iniciar sesión con GitHub' }).isVisible());
});

Then("the page doesn't name the repository", async function (this: BarkWorld) {
	const text = await this.page!.locator('body').innerText();
	assert.ok(!text.includes(fakeGitHub.repo), `the page names ${fakeGitHub.repo}`);
	assert.ok(!text.includes('This CMS edits'));
});
