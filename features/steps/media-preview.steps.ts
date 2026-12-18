import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 063: a preview for files in Media

const preview = (w: BarkWorld) => w.page!.locator('dialog.preview');

Then('the preview shows {string}', async function (this: BarkWorld, text: string) {
	// textContent: the labels are capitalised by CSS only
	const said = async () => ((await preview(this).textContent().catch(() => '')) ?? '').replace(/\s+/g, ' ');
	for (let i = 0; i < 20 && !(await said()).includes(text); i++) await this.page!.waitForTimeout(50);
	assert.ok((await said()).includes(text), await said());
});

Then('the preview shows the picture {string}', async function (this: BarkWorld, src: string) {
	const img = preview(this).locator('figure img');
	await img.waitFor();
	for (let i = 0; i < 20 && !(await img.getAttribute('src'))?.endsWith(src); i++) await this.page!.waitForTimeout(50);
	assert.ok((await img.getAttribute('src'))?.endsWith(src), String(await img.getAttribute('src')));
});

Then('the preview shows no picture', async function (this: BarkWorld) {
	assert.equal(await preview(this).locator('figure img').count(), 0);
});

Then('the preview links to {string}', async function (this: BarkWorld, name: string) {
	assert.ok(await preview(this).getByRole('link', { name }).first().isVisible(), `no link "${name}" in the preview`);
});

Then('there is no preview', async function (this: BarkWorld) {
	await this.page!.waitForFunction(() => !document.querySelector('dialog.preview'));
});

Then('the focus is on the link to {string}', async function (this: BarkWorld, end: string) {
	await this.page!.waitForFunction((e) => (document.activeElement as HTMLAnchorElement | null)?.href?.endsWith(e) ?? false, end);
});
