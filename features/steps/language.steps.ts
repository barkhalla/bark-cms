// Feature 029: Bark's interface language.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Lang } from '../../src/lib/ui/index.ts';
import type { BarkWorld } from '../support/world.ts';
import { fakeGitHub } from '../support/fake-github.ts';

Given("the browser's language is {string}", async function (this: BarkWorld, header: string) {
	await this.page!.context().setExtraHTTPHeaders({ 'accept-language': header });
});

Then('the interface language is {string}', async function (this: BarkWorld, lang: string) {
	assert.equal(await this.page!.locator('html').getAttribute('lang'), lang);
});

Given("the site's language is {string}", async function (this: BarkWorld, lang: string) {
	const result = await this.schema().setLanguage(lang as Lang);
	assert.ok(result.ok, JSON.stringify(result));
});

When('they choose the language {string}', async function (this: BarkWorld, name: string) {
	await this.page!.locator('[data-language-setting]').getByRole('radio', { name, exact: true }).check();
});

async function siteLanguage(w: BarkWorld) {
	// @ui: the server writes after a redirect
	for (let i = 0; i < 20; i++) {
		const text = readFileSync(join(w.root, 'bark.config.yml'), 'utf8');
		const found = /^\s+language:\s*(\w+)/m.exec(text.split(/^site:/m)[1] ?? '')?.[1] ?? null;
		if (i === 19 || found) return found;
		await new Promise((r) => setTimeout(r, 100));
	}
	return null;
}

Then('bark.config.yml has the site language {string}', async function (this: BarkWorld, lang: string) {
	assert.equal(await siteLanguage(this), lang);
});

Then('bark.config.yml has no site language', async function (this: BarkWorld) {
	await new Promise((r) => setTimeout(r, 300));
	assert.equal(await siteLanguage(this), null);
});

Then('there is no language switch', async function (this: BarkWorld) {
	assert.equal(await this.page!.locator('[data-language-picker]').count(), 0);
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
