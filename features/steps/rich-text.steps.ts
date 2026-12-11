import assert from 'node:assert/strict';
import { cpSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { Given, Then, When } from '@cucumber/cucumber';
import { checkContent } from '../../src/lib/server/cms/index';
import { parseMarkdown } from '../../src/lib/server/cms/frontmatter';
import { meaning, rewriteAll, roundTrip } from '../../src/lib/richtext/markdown';
import type { BarkWorld } from '../support/world';

// Feature 031. BARK_ROUNDTRIP=/path/to/a/site runs the same checks on a real site's content.
const SAMPLES = process.env.BARK_ROUNDTRIP ?? join(import.meta.dirname, '../fixtures/roundtrip');
const SKIP = new Set(['node_modules', '.git', 'build', '.svelte-kit', '.netlify', 'vendor']);

function markdownFiles(dir: string, root = dir): string[] {
	return readdirSync(dir).flatMap((name) => {
		if (SKIP.has(name)) return [];
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return markdownFiles(path, root);
		return name.endsWith('.md') ? [relative(root, path)] : [];
	});
}

let before = new Map<string, string>();

Given('the site is a copy of the round-trip samples', function (this: BarkWorld) {
	cpSync(SAMPLES, this.root, { recursive: true, filter: (src) => !SKIP.has(src.split('/').pop()!) });
	before = new Map(markdownFiles(this.root).map((f) => [f, readFileSync(join(this.root, f), 'utf8')]));
});

Then('every sample text reads back byte for byte', function () {
	const changed = markdownFiles(SAMPLES).filter((f) => {
		const { body } = parseMarkdown(readFileSync(join(SAMPLES, f), 'utf8'));
		return roundTrip(body) !== body;
	});
	assert.deepEqual(changed, []);
});

Then('every sample text means the same with each block written afresh', function () {
	const changed = markdownFiles(SAMPLES).filter((f) => {
		const { body } = parseMarkdown(readFileSync(join(SAMPLES, f), 'utf8'));
		return meaning(rewriteAll(body)) !== meaning(body);
	});
	assert.deepEqual(changed, []);
});

async function entryPaths(world: BarkWorld) {
	const config = await world.store.config();
	const paths: string[] = [];
	for (const c of config.collections) {
		for (const f of before.keys()) {
			if (f.startsWith(`${c.folder}/`) && !f.slice(c.folder.length + 1).includes('/')) paths.push(`/${c.name}/${f.slice(c.folder.length + 1, -3)}`);
		}
	}
	return paths;
}

When('the editor saves every entry without changing it', async function (this: BarkWorld) {
	const page = this.page!;
	const paths = await entryPaths(this);
	assert.ok(paths.length > 0, 'no entries to save');
	for (const path of paths) {
		await page.goto(this.baseUrl + path);
		const editors = page.locator('.bark-prose');
		if (await page.locator('[data-markdown-field]').count()) {
			// with JavaScript: type a letter and take it back, so the form is "changed"
			if (this.js) await editors.first().waitFor();
			for (let i = 0; i < (await editors.count()); i++) {
				await editors.nth(i).click({ position: { x: 30, y: 20 } });
				await page.keyboard.type('X');
				await page.keyboard.press('Backspace');
			}
		}
		const [res] = await Promise.all([
			page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('?/save')),
			page.locator('button[form="entry-form"]').click()
		]);
		assert.ok(res.status() < 400, `${path}: ${res.status()}`);
		await page.waitForLoadState();
	}
});

Then('no file has changed', function (this: BarkWorld) {
	const changed = [...before].filter(([f, text]) => readFileSync(join(this.root, f), 'utf8') !== text).map(([f]) => f);
	assert.deepEqual(changed, []);
});

Then('only {string} changed in {string}, to {string}', function (this: BarkWorld, was: string, file: string, now: string) {
	const old = before.get(file)!;
	assert.ok(old.includes(was), `${file} has no "${was}"`);
	assert.equal(readFileSync(join(this.root, file), 'utf8'), old.replace(was, now));
});

When('they select {string} in the text and press {string}', async function (this: BarkWorld, words: string, button: string) {
	const page = this.page!;
	await page.locator('.bark-prose').first().waitFor();
	await page.evaluate((words) => {
		const prose = document.querySelector('.bark-prose')!;
		const walker = document.createTreeWalker(prose, NodeFilter.SHOW_TEXT);
		for (let n = walker.nextNode(); n; n = walker.nextNode()) {
			const at = n.textContent!.indexOf(words);
			if (at < 0) continue;
			const range = document.createRange();
			range.setStart(n, at);
			range.setEnd(n, at + words.length);
			getSelection()!.removeAllRanges();
			getSelection()!.addRange(range);
			return;
		}
		throw new Error(`"${words}" is not in the text`);
	}, words);
	await page.getByRole('toolbar').getByRole('button', { name: button, exact: true }).click();
});

When('they save', async function (this: BarkWorld) {
	const page = this.page!;
	await Promise.all([
		page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('?/save')),
		page.locator('button[form="entry-form"]').click()
	]);
});

Then('the text has a formatting toolbar', async function (this: BarkWorld) {
	await this.page!.getByRole('toolbar').waitFor();
});

Then('the text is a plain text box', async function (this: BarkWorld) {
	const page = this.page!;
	await page.waitForLoadState('networkidle');
	assert.equal(await page.getByRole('toolbar').count(), 0);
	assert.ok(await page.locator('textarea[name="body"]').isVisible());
});

When('they switch the text to {string}', async function (this: BarkWorld, mode: string) {
	await this.page!.getByRole('toolbar').getByRole('button', { name: mode, exact: true }).click();
});

Then('the text box shows {string}', async function (this: BarkWorld, text: string) {
	const box = this.page!.locator('textarea[name="body"]');
	assert.ok(await box.isVisible());
	assert.ok((await box.inputValue()).includes(text));
});

Then('the check notes {string}', async function (this: BarkWorld, note: string) {
	const result = await checkContent(this.files());
	assert.deepEqual(result.errors, []);
	assert.deepEqual(result.notes, [note]);
});

// Feature 033
Then('the toolbar offers {string}', async function (this: BarkWorld, list: string) {
	const toolbar = this.page!.getByRole('toolbar');
	await toolbar.waitFor();
	const names = await toolbar.getByRole('button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')));
	assert.deepEqual(names, list.split(', '));
});

When('they press Enter at the end of the text and type {string}', async function (this: BarkWorld, text: string) {
	const prose = this.page!.locator('.bark-prose').first();
	await prose.click();
	await this.page!.keyboard.press('End');
	await this.page!.keyboard.press('Enter');
	await this.page!.keyboard.type(text);
});

Then('the JSON file {string} has {string} set to {string}', function (this: BarkWorld, file: string, key: string, value: string) {
	assert.equal(JSON.parse(this.readText(file)!)[key], value);
});

When('they paste {string} at the end of the text', async function (this: BarkWorld, html: string) {
	const prose = this.page!.locator('.bark-prose').first();
	await prose.click();
	await this.page!.keyboard.press('End');
	await prose.evaluate((el, html) => {
		const data = new DataTransfer();
		data.setData('text/html', html);
		el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
	}, html);
});
