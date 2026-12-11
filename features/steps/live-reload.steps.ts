import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { After, Given, Then, When } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 012. The script under test is Bark's real static/live-reload.js,
// served next to a version.json on a tiny static server, like a deployed site.

declare module '../support/world' {
	interface BarkWorld {
		siteDir?: string;
		siteServer?: Server;
		loads?: number;
	}
}

const SITE_PORT = 4393;
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

function deploy(w: BarkWorld, id: string, liveReload: boolean) {
	writeFileSync(join(w.siteDir!, 'admin', 'version.json'), JSON.stringify({ id, liveReload }));
}

// --- domain / settings --------------------------------------------------------------

When(/^the editor turns live reload (on|off)$/, async function (this: BarkWorld, state: string) {
	const result = await this.schema().setSite({ liveReload: state === 'on' }, { version: this.settingsVersion });
	assert.ok(result.ok, JSON.stringify(result));
});

Then(/^live reload is (on|off)$/, async function (this: BarkWorld, state: string) {
	for (let i = 0; i < 20; i++) {
		// @ui: the server writes after a redirect
		if ((await this.store.config()).site.liveReload === (state === 'on')) return;
		await new Promise((r) => setTimeout(r, 100));
	}
	assert.equal((await this.store.config()).site.liveReload, state === 'on');
});

Then('the page shows the script tag for {string}', async function (this: BarkWorld, file: string) {
	const text = await this.page!.locator('main').innerText();
	const src = new URL(this.baseUrl).pathname.replace(/\/$/, '') + file;
	assert.ok(text.includes(`<script src="${src}" defer></script>`), text);
});

// --- the script in a browser --------------------------------------------------------

Given(
	/^a site page that includes Bark's live reload script, with live reload (on|off)$/,
	async function (this: BarkWorld, state: string) {
		this.siteDir = mkdtempSync(join(tmpdir(), 'bark-site-'));
		mkdirSync(join(this.siteDir, 'admin'));
		cpSync(resolve('static/live-reload.js'), join(this.siteDir, 'admin', 'live-reload.js'));
		writeFileSync(
			join(this.siteDir, 'index.html'),
			'<!doctype html><title>Site</title><h1>Site</h1><script src="/admin/live-reload.js" defer></script>'
		);
		deploy(this, 'first', state === 'on');
		this.siteServer = createServer((req, res) => {
			const path = join(this.siteDir!, req.url === '/' ? 'index.html' : req.url!.split('?')[0]);
			try {
				const body = readFileSync(path);
				res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
			} catch {
				res.writeHead(404).end();
			}
		});
		await new Promise<void>((r) => this.siteServer!.listen(SITE_PORT, r));
		this.loads = 0;
		this.page!.on('load', () => this.loads!++);
		await this.page!.goto(`http://localhost:${SITE_PORT}/`);
		await this.page!.waitForTimeout(300); // the script reads the first id
	}
);

async function becomeVisible(w: BarkWorld) {
	await w.page!.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
	await w.page!.waitForTimeout(800);
}

When('the deploy stays the same and the tab becomes visible', async function (this: BarkWorld) {
	await becomeVisible(this);
});

When('a new deploy goes live and the tab becomes visible', async function (this: BarkWorld) {
	const on = JSON.parse(readFileSync(join(this.siteDir!, 'admin', 'version.json'), 'utf8')).liveReload;
	deploy(this, 'second', on);
	await becomeVisible(this);
});

When('a new deploy turns live reload on and the tab becomes visible', async function (this: BarkWorld) {
	deploy(this, 'second', true);
	await becomeVisible(this);
});

Then(/^the page has (not )?reloaded$/, function (this: BarkWorld, not?: string) {
	assert.equal(this.loads, not ? 1 : 2);
});

After(async function (this: BarkWorld) {
	if (this.siteServer) await new Promise((r) => this.siteServer!.close(r));
});

// The canvas "Bark — Publishing settings, three fixes", version A: the button
// used to sit on the checkbox's line when live reload was off.
Then('{string} is on its own line under {string}', async function (this: BarkWorld, button: string, label: string) {
	const field = await this.page!.getByLabel(label, { exact: true }).boundingBox();
	const save = await this.page!.getByRole('button', { name: button }).boundingBox();
	assert.ok(field && save, 'both should be on the page');
	assert.ok(save.y >= field.y + field.height, `the button (top ${save.y}) should be below the checkbox (bottom ${field.y + field.height})`);
});
