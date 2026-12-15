import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { After, AfterAll, Before, setDefaultTimeout } from '@cucumber/cucumber';
import { chromium, type Browser } from 'playwright-core';
import { FAKE_GITHUB_PORT, type BarkWorld } from './world';
import { fakeGitHub } from './fake-github';

/**
 * Hooks for @ui scenarios. They start the production build (`node build`)
 * and open Chrome with JavaScript disabled to prove FR-012.
 *
 * - @ui            → local mode, content in a shared temp folder
 * - @ui @github    → GitHub mode against the fake GitHub, with sign-in
 * - @ui @demo      → GitHub mode with the demo on (feature 040), its content in DEMO_ROOT
 *
 * Uses your installed Chrome. Set CHROME_PATH to use another Chromium binary.
 */
const UI_ROOT = join(tmpdir(), 'bark-ui-content');
/** Feature 040: what `bark build` would put into the server for the demo */
const DEMO_ROOT = join(tmpdir(), 'bark-ui-demo-content');

function writeDemoContent() {
	rmSync(DEMO_ROOT, { recursive: true, force: true });
	mkdirSync(join(DEMO_ROOT, 'posts'), { recursive: true });
	writeFileSync(
		join(DEMO_ROOT, 'bark.config.yml'),
		[
			'site:',
			'  demo: true',
			'storage:',
			'  endpoint: https://example-account.r2.cloudflarestorage.com',
			'  bucket: songs',
			'  public_url: https://songs.example.com',
			'collections:',
			'  - name: posts',
			'    label: Posts',
			'    folder: posts',
			'    fields:',
			'      - { name: title, label: Title, type: string, required: true }',
			'      - { name: body, label: Body, type: markdown }',
			''
		].join('\n')
	);
	writeFileSync(join(DEMO_ROOT, 'posts', 'hello-hamburg.md'), '---\ntitle: Hello Hamburg\n---\nMoin.\n');
}

/** Same normalisation as vite.config.ts: "admin", "/admin/" → "/admin"; unset → "". */
export const BASE_PATH = (process.env.BARK_BASE_PATH ?? '').replace(/^\/*|\/*$/g, '').replace(/^(.+)$/, '/$1');

const SERVERS = {
	// adapter-node refuses bodies over 512K by default; uploads (feature 009) need 4 MB + fields
	local: {
		port: 4319,
		// Feature 025: the fake bucket's keys
		env: {
			BARK_ROOT: UI_ROOT,
			BARK_LOCAL: '1',
			BODY_SIZE_LIMIT: '5M',
			S3_ACCESS_KEY_ID: 'test-access-key',
			S3_SECRET_ACCESS_KEY: 'test-secret-key',
			// Feature 028: ask the fake GitHub for Bark's latest release, never the real one, and don't cache it
			BARK_RELEASES_URL: `http://localhost:${FAKE_GITHUB_PORT}/repos/barkhalla/bark-cms/releases/latest`,
			BARK_TEST_HOOKS: '1'
		}
	},
	github: {
		port: 4320,
		env: {
			GITHUB_REPO: fakeGitHub.repo,
			GITHUB_API_URL: `http://localhost:${FAKE_GITHUB_PORT}`,
			GITHUB_WEB_URL: `http://localhost:${FAKE_GITHUB_PORT}`,
			GITHUB_CLIENT_ID: 'test-client',
			GITHUB_CLIENT_SECRET: 'test-secret',
			SESSION_SECRET: 'test-session-secret-that-is-long-enough',
			BODY_SIZE_LIMIT: '5M',
			// Feature 018: lets each scenario start with nobody editing
			BARK_TEST_HOOKS: '1',
			BARK_RELEASES_URL: `http://localhost:${FAKE_GITHUB_PORT}/repos/barkhalla/bark-cms/releases/latest`
		}
	},
	// Feature 040: GitHub mode with the demo on. The bucket keys are set, so only
	// the demo's own guard keeps a visitor from the bucket.
	demo: {
		port: 4322,
		env: {
			GITHUB_REPO: fakeGitHub.repo,
			GITHUB_API_URL: `http://localhost:${FAKE_GITHUB_PORT}`,
			GITHUB_WEB_URL: `http://localhost:${FAKE_GITHUB_PORT}`,
			GITHUB_CLIENT_ID: 'test-client',
			GITHUB_CLIENT_SECRET: 'test-secret',
			SESSION_SECRET: 'test-session-secret-that-is-long-enough',
			BODY_SIZE_LIMIT: '5M',
			BARK_DEMO_CONTENT: DEMO_ROOT,
			S3_ACCESS_KEY_ID: 'test-access-key',
			S3_SECRET_ACCESS_KEY: 'test-secret-key',
			BARK_RELEASES_URL: `http://localhost:${FAKE_GITHUB_PORT}/repos/barkhalla/bark-cms/releases/latest`
		}
	}
} as const;

type Kind = keyof typeof SERVERS;
const servers = new Map<Kind, ChildProcess>();
let browser: Browser | undefined;

setDefaultTimeout(20_000);

export function originOf(kind: Kind) {
	return `http://localhost:${SERVERS[kind].port}`;
}

/** Where the CMS lives: origin + base path (feature 004). */
export function baseUrl(kind: Kind) {
	return originOf(kind) + BASE_PATH;
}

// BeforeAll has no tag filter in Cucumber, so start lazily from the first @ui scenario.
async function start(kind: Kind) {
	if (!servers.has(kind)) {
		const { port, env } = SERVERS[kind];
		if (kind === 'demo') writeDemoContent();
		const server = spawn('node', ['build'], {
			env: { ...process.env, ...env, PORT: String(port), ORIGIN: originOf(kind) },
			stdio: ['ignore', 'ignore', 'inherit']
		});
		servers.set(kind, server);
		await waitFor(originOf(kind));
	}
	browser ??= await chromium.launch(
		process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
	);
}

Before({ tags: '@ui' }, async function (this: BarkWorld, { pickle }) {
	const tags = pickle.tags.map((t) => t.name);
	const kind: Kind = tags.includes('@demo') ? 'demo' : tags.includes('@github') ? 'github' : 'local';
	this.backendOverride = kind === 'local' ? 'local' : 'github';
	this.baseUrl = baseUrl(kind);
	this.origin = originOf(kind);
	await start(kind);
	if (kind === 'local') this.useRoot(UI_ROOT);
	// FR-012: JavaScript off by default; @js scenarios check the enhanced app too.
	const js = pickle.tags.some((t) => t.name === '@js');
	this.js = js;
	const context = await browser!.newContext({ javaScriptEnabled: js });
	this.page = await context.newPage();
});

After({ tags: '@ui' }, async function (this: BarkWorld) {
	await this.page?.context().close();
	for (const other of Object.values(this.others)) await other.context().close();
	this.others = {};
	// Feature 018: the server keeps who is editing in memory, across scenarios
	if (this.backendOverride === 'github') await fetch(this.baseUrl + '/__test/reset', { method: 'POST', headers: { origin: this.origin } }).catch(() => {});
});

/** Feature 018: another person in their own browser, signed in as `login`. */
/** Feature 040: a new visitor, in their own browser. */
export async function newVisitor(js = false) {
	const context = await browser!.newContext({ javaScriptEnabled: js });
	return context.newPage();
}

export async function openAs(world: BarkWorld, login: string, js = false) {
	const context = await browser!.newContext({ javaScriptEnabled: js });
	const page = await context.newPage();
	fakeGitHub.browserUser = login;
	await page.goto(world.baseUrl + '/');
	await page.getByRole('link', { name: 'Sign in with GitHub' }).click();
	await page.waitForLoadState();
	world.others[login] = page;
	return page;
}

AfterAll(async function () {
	await browser?.close();
	for (const server of servers.values()) server.kill();
});

async function waitFor(url: string) {
	for (let i = 0; i < 50; i++) {
		try {
			await fetch(url, { redirect: 'manual' });
			return;
		} catch {
			await new Promise((r) => setTimeout(r, 200));
		}
	}
	throw new Error(`Server did not start on ${url} — did you run "vite build"?`);
}
