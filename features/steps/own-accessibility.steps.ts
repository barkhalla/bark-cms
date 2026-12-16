import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Locator, Page } from 'playwright-core';
import type { BarkWorld } from '../support/world';

// Feature 058: Bark's own screens, accessible. Elements are found the way assistive technology finds them: by role and name.

async function until(check: () => Promise<boolean>, what: () => Promise<string>, ms = 5000) {
	const end = Date.now() + ms;
	while (Date.now() < end) {
		if (await check()) return;
		await new Promise((r) => setTimeout(r, 50));
	}
	assert.fail(await what());
}

const focused = (page: Page) =>
	page.evaluate(() => {
		const el = document.activeElement as HTMLElement | null;
		const where = ` (at ${location.pathname + location.search}, ${document.querySelectorAll('dialog[open]').length} dialog open)`;
		return (el ? `${el.tagName.toLowerCase()} "${el.getAttribute('aria-label') ?? el.textContent?.trim()}"` : 'nothing') + where;
	});

async function focusIs(page: Page, target: Locator) {
	await until(
		async () => (await target.count()) > 0 && (await target.first().evaluate((el) => el === document.activeElement)),
		async () => `the focus is on ${await focused(page)}`
	);
}

/** names from the accessibility tree, in order */
async function namesIn(scope: Locator, role: string) {
	const yaml = await scope.ariaSnapshot();
	return [...yaml.matchAll(new RegExp(`- ${role} "((?:[^"\\\\]|\\\\.)*)"`, 'g'))].map((m) => m[1].replace(/\\"/g, '"'));
}

// --- where am I -----------------------------------------------------------------------

Then('the page title is {string}', async function (this: BarkWorld, title: string) {
	await until(
		async () => (await this.page!.title()) === title,
		async () => `the title is "${await this.page!.title()}"`
	);
});

When('they follow the link {string}', async function (this: BarkWorld, name: string) {
	await this.page!.getByRole('link', { name, exact: true }).first().click();
	await this.page!.waitForLoadState();
});

Given('the page has finished loading', async function (this: BarkWorld) {
	await this.page!.waitForLoadState('networkidle');
});

Then('the first link on the page is {string}, to the main content', async function (this: BarkWorld, text: string) {
	const first = await this.page!.evaluate(() => {
		const a = document.querySelector<HTMLAnchorElement>('a[href]')!;
		const target = document.getElementById(a.getAttribute('href')!.slice(1));
		return { text: a.textContent!.trim(), main: !!target && (target.tagName === 'MAIN' || !!target.closest('main')) };
	});
	assert.deepEqual(first, { text, main: true });
});

Then('the headings are:', async function (this: BarkWorld, table) {
	const found = await this.page!.evaluate(() =>
		[...document.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6')].filter((h) => h.checkVisibility()).map((h) => ({ level: h.tagName.slice(1), text: h.textContent!.trim() }))
	);
	assert.deepEqual(found, table.hashes());
});

Then('the page has one level-{int} heading, {string}', async function (this: BarkWorld, level: number, text: string) {
	const found = await this.page!.evaluate(
		(l) => [...document.querySelectorAll<HTMLElement>(`h${l}`)].filter((h) => h.checkVisibility()).map((h) => h.textContent!.trim()),
		level
	);
	assert.deepEqual(found, [text]);
});

Then('the top bar is a header landmark', async function (this: BarkWorld) {
	const banner = this.page!.getByRole('banner');
	assert.equal(await banner.count(), 1);
	assert.equal(await banner.getByRole('link', { name: 'Bark CMS, all collections' }).count(), 1);
});

// --- the keyboard ---------------------------------------------------------------------

Then('the focus is on the button {string}', async function (this: BarkWorld, name: string) {
	await focusIs(this.page!, this.page!.getByRole('button', { name, exact: true }));
});

Then('the focus is on the link {string}', async function (this: BarkWorld, name: string) {
	await focusIs(this.page!, this.page!.getByRole('link', { name, exact: true }));
});

Then('the focus is on the menu item {string}', async function (this: BarkWorld, name: string) {
	await focusIs(this.page!, this.page!.getByRole('menuitem', { name, exact: true }));
});

Then('the focus is on the toolbar button {string}', async function (this: BarkWorld, name: string) {
	await focusIs(this.page!, this.page!.getByRole('toolbar').first().getByRole('button', { name, exact: true }));
});

const behind = (page: Page) =>
	page.evaluate(() => ({
		main: (document.querySelector('main') as HTMLElement).inert,
		top: (document.querySelector('header') as HTMLElement | null)?.inert ?? null
	}));

Then("the page behind the menu can't be reached", async function (this: BarkWorld) {
	assert.deepEqual(await behind(this.page!), { main: true, top: true });
});

Then('the page behind the menu can be reached', async function (this: BarkWorld) {
	assert.deepEqual(await behind(this.page!), { main: false, top: false });
});

Then('the focused element has a visible outline', async function (this: BarkWorld) {
	const outline = await this.page!.evaluate(() => {
		const s = getComputedStyle(document.activeElement!);
		return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
	});
	assert.ok(outline.style !== 'none' && outline.width >= 2, JSON.stringify(outline));
});

Then('the file menu is closed', async function (this: BarkWorld) {
	await until(
		async () => (await this.page!.getByRole('menu').count()) === 0,
		async () => 'the menu is still open'
	);
});

Then('a dialog is open', async function (this: BarkWorld) {
	await this.page!.locator('dialog:modal').waitFor();
});

When('they press the menu item {string}', async function (this: BarkWorld, name: string) {
	await this.page!.getByRole('menuitem', { name, exact: true }).click();
});

Then('the picker has no listbox', async function (this: BarkWorld) {
	const picker = this.page!.locator('[data-media-picker]');
	await picker.waitFor();
	assert.equal(await picker.getByRole('listbox').count(), 0);
	assert.equal(await picker.getByRole('option').count(), 0);
});

const pickerFile = (page: Page, name: string) =>
	page.locator('[data-media-picker]').getByRole('button', { name: new RegExp(`^${name.replace('.', '\\.')}`) });

When('they press the file {string}', async function (this: BarkWorld, name: string) {
	await pickerFile(this.page!, name).click();
});

Then('the file {string} is pressed', async function (this: BarkWorld, name: string) {
	assert.equal(await pickerFile(this.page!, name).getAttribute('aria-pressed'), 'true');
});

When("they type {string} in the picker's search", async function (this: BarkWorld, text: string) {
	await this.page!.locator('[data-media-picker] input[type="search"]').fill(text);
});

When('they type {string} in {string}', async function (this: BarkWorld, text: string, label: string) {
	await this.page!.getByLabel(label, { exact: true }).fill(text);
});

Then('the status says {string}', async function (this: BarkWorld, text: string) {
	const said = () =>
		this.page!.evaluate(() => [...document.querySelectorAll('[role="status"], [aria-live]')].map((el) => el.textContent!.trim()));
	await until(
		async () => (await said()).includes(text),
		async () => `the statuses say ${JSON.stringify(await said())}`
	);
});

Then('the toolbar has the buttons {string}', async function (this: BarkWorld, list: string) {
	assert.deepEqual(await namesIn(this.page!.getByRole('toolbar').first(), 'button'), list.split(', '));
});

Then('only {string} in the toolbar can be reached with Tab', async function (this: BarkWorld, name: string) {
	const reachable = await this.page!.getByRole('toolbar')
		.first()
		.evaluate((bar) => [...bar.querySelectorAll('button')].filter((b) => b.tabIndex >= 0).map((b) => b.getAttribute('aria-label') ?? b.textContent!.trim()));
	assert.deepEqual(reachable, [name]);
});

When('they focus {string} in the toolbar and press the key {string}', async function (this: BarkWorld, name: string, key: string) {
	await this.page!.getByRole('toolbar').first().getByRole('button', { name, exact: true }).focus();
	await this.page!.keyboard.press(key);
});

// --- names ----------------------------------------------------------------------------

Then('there is a button {string}', async function (this: BarkWorld, name: string) {
	await until(
		async () => (await this.page!.getByRole('button', { name, exact: true }).count()) > 0,
		async () => `no button "${name}"; the buttons are ${JSON.stringify(await namesIn(this.page!.locator('body'), 'button'))}`
	);
});

Then('there is a link {string}', async function (this: BarkWorld, name: string) {
	assert.ok((await this.page!.getByRole('link', { name, exact: true }).count()) > 0, `no link "${name}"`);
});

Then('the row of {string} reads {string}', async function (this: BarkWorld, key: string, text: string) {
	// what a screen reader reads: hidden column names in, aria-hidden and display: none out
	const summary = this.page!.locator('[data-field] summary').filter({ has: this.page!.locator(`[data-cell="key"]`, { hasText: new RegExp(`${key}$`) }) });
	const read = await summary.evaluate((s) => {
		const parts: string[] = [];
		const walker = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
		while (walker.nextNode()) {
			let shown = true;
			for (let el = walker.currentNode.parentElement; el && el !== s.parentElement; el = el.parentElement) {
				if (el.getAttribute('aria-hidden') === 'true' || getComputedStyle(el).display === 'none') shown = false;
			}
			if (shown) parts.push(walker.currentNode.textContent!);
		}
		return parts.join(' ').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim();
	});
	assert.equal(read, text);
});

// --- visible --------------------------------------------------------------------------

/** WCAG contrast of two computed colours, read in the page */
const CONTRAST = `
	const rgb = (c) => (c.match(/[\\d.]+/g) || []).map(Number);
	const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
	const ratio = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
	const bg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; const p = rgb(c); if (p.length === 3 || (p.length === 4 && p[3] > 0)) return c; } return 'rgb(255, 255, 255)'; };
`;

Then('the border of {string} has a contrast of at least {int} with the page', async function (this: BarkWorld, label: string, min: number) {
	const tag = this.page!.locator('label[for]').filter({ hasText: new RegExp(`^\\s*${label}(\\s|·|$)`) }).first();
	const field = this.page!.locator(`[id="${await tag.getAttribute('for')}"]`);
	const found = (await field.evaluate(
		new Function('el', `${CONTRAST} const s = getComputedStyle(el); const border = s.borderBottomColor; return { border, field: ratio(border, bg(el)), page: ratio(border, bg(el.parentElement)) };`) as (el: Element) => { field: number; page: number }
	)) as { field: number; page: number };
	assert.ok(Math.min(found.field, found.page) >= min, JSON.stringify(found));
});

Then('the placeholder of the sidebar filter has a contrast of at least {float} with its field', async function (this: BarkWorld, min: number) {
	const found = (await this.page!.locator('#bark-filter').evaluate(
		new Function('el', `${CONTRAST} const color = getComputedStyle(el, '::placeholder').color; return { color, ratio: ratio(color, bg(el)) };`) as (el: Element) => { ratio: number }
	)) as { ratio: number };
	assert.ok(found.ratio >= min, JSON.stringify(found));
});

Given('the computer asks for reduced motion', async function (this: BarkWorld) {
	await this.page!.emulateMedia({ reducedMotion: 'reduce' });
});

Then("a spinner doesn't move", async function (this: BarkWorld) {
	const name = await this.page!.evaluate(() => {
		const el = document.createElement('span');
		el.className = 'spin';
		document.body.append(el);
		return getComputedStyle(el).animationName;
	});
	assert.equal(name, 'none');
});

// --- said once ------------------------------------------------------------------------

When('they remember the save status', async function (this: BarkWorld) {
	await this.page!.evaluate(() => ((window as unknown as { barkStatus: Element | null }).barkStatus = document.querySelector('[data-save-status]')));
});

Then('the save status is still the same element, a polite status', async function (this: BarkWorld) {
	await new Promise((r) => setTimeout(r, 300));
	const found = await this.page!.evaluate(() => {
		const now = document.querySelector('[data-save-status]');
		return {
			same: now === (window as unknown as { barkStatus: Element | null }).barkStatus,
			role: now?.getAttribute('role'),
			live: now?.getAttribute('aria-live') ?? 'polite'
		};
	});
	assert.deepEqual(found, { same: true, role: 'status', live: 'polite' });
});
