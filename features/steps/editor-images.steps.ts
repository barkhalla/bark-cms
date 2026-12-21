import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { sizedPng } from '../support/images';
import type { BarkWorld } from '../support/world';

// Feature 066: pictures in the text editor

Given('the media folder has a picture {string} {int} by {int} px', function (this: BarkWorld, name: string, w: number, h: number) {
	this.writeFile(`public/media/${name}`, sizedPng(w, h));
});

const picture = async (w: BarkWorld, alt: string) => {
	const img = w.page!.locator('.bark-prose img[src]').and(w.page!.getByAltText(alt));
	await img.waitFor();
	await w.page!.waitForFunction((a) => [...document.querySelectorAll<HTMLImageElement>('.bark-prose img')].some((i) => i.alt === a && i.complete && i.naturalWidth > 0), alt);
	return img;
};

Then('the picture {string} ends inside the text box', async function (this: BarkWorld, alt: string) {
	const img = await picture(this, alt);
	const [r, box] = await img.evaluate((el) => [el.getBoundingClientRect().right, el.closest('.bark-prose')!.getBoundingClientRect().right]);
	assert.ok(r <= box + 0.5, `the picture ends at ${Math.round(r)} px, the text box at ${Math.round(box)} px`);
});

Then('{string} starts under the picture {string}', async function (this: BarkWorld, caption: string, alt: string) {
	const img = await picture(this, alt);
	const bottom = await img.evaluate((el) => el.getBoundingClientRect().bottom);
	const top = await this.page!.locator('.bark-prose em', { hasText: caption }).evaluate((el) => el.getBoundingClientRect().top);
	assert.ok(top >= bottom - 1, `the caption starts at ${Math.round(top)} px, the picture ends at ${Math.round(bottom)} px`);
});

Then('{string} is smaller than the text around it', async function (this: BarkWorld, caption: string) {
	const [own, around] = await this.page!.locator('.bark-prose em', { hasText: caption }).evaluate((el) => [parseFloat(getComputedStyle(el).fontSize), parseFloat(getComputedStyle(el.parentElement!).fontSize)]);
	assert.ok(own < around, `the caption is ${own} px, the text ${around} px`);
});
