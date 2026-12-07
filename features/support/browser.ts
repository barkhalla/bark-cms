import { spawn, type ChildProcess } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { After, AfterAll, Before, setDefaultTimeout } from '@cucumber/cucumber';
import { chromium, type Browser } from 'playwright-core';
import type { HuginWorld } from './world';

/**
 * Hooks for @ui scenarios only. They start the production build (`node build`)
 * once, pointed at a shared content root that is wiped before every scenario,
 * and open Chrome with JavaScript disabled to prove FR-012.
 *
 * Uses your installed Chrome. Set CHROME_PATH to use another Chromium binary.
 */
const PORT = 4319;
export const BASE_URL = `http://localhost:${PORT}`;
const UI_ROOT = join(tmpdir(), 'hugin-ui-content');

let server: ChildProcess | undefined;
let browser: Browser | undefined;

setDefaultTimeout(20_000);

// BeforeAll has no tag filter in Cucumber, so start lazily from the first @ui scenario.
async function startOnce() {
	if (browser) return;
	server = spawn('node', ['build'], {
		env: { ...process.env, PORT: String(PORT), ORIGIN: BASE_URL, HUGIN_ROOT: UI_ROOT },
		stdio: 'inherit'
	});
	await waitForServer();
	browser = await chromium.launch(
		process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
	);
}

Before({ tags: '@ui' }, async function (this: HuginWorld) {
	await startOnce();
	this.useRoot(UI_ROOT);
	const context = await browser!.newContext({ javaScriptEnabled: false });
	this.page = await context.newPage();
});

After({ tags: '@ui' }, async function (this: HuginWorld) {
	await this.page?.context().close();
});

AfterAll(async function () {
	await browser?.close();
	server?.kill();
});

async function waitForServer() {
	for (let i = 0; i < 50; i++) {
		try {
			await fetch(BASE_URL);
			return;
		} catch {
			await new Promise((r) => setTimeout(r, 200));
		}
	}
	throw new Error(`Server did not start on ${BASE_URL} — did you run "vite build"?`);
}
