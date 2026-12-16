import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { After, AfterAll, Before, BeforeAll, setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber';
import type { Page } from 'playwright-core';
import {
	ContentStore,
	GitHubFiles,
	LocalFiles,
	parseMarkdown,
	SchemaEditor,
	serializeMarkdown,
	type EntrySummary,
	type Files,
	type GitHubRepo,
	type MediaFile,
	type SaveResult,
	type SchemaResult
} from '../../src/lib/server/cms/index';
import type { Lang } from '../../src/lib/ui/index.ts';
import { fakeGitHub } from './fake-github';
import { FAKE_S3_KEY, fakeS3 } from './fake-s3';

export const FAKE_GITHUB_PORT = 4400;

export type Backend = 'local' | 'github';

/**
 * One World per scenario. The backend decides where content lives:
 * - local:  a fresh temp folder (features 001/002)
 * - github: the fake GitHub repo, accessed with a signed-in user's token
 * Steps only use the helpers below, so the same scenarios run on both.
 */
export class BarkWorld extends World<{ backend?: Backend }> {
	root: string;
	/** GitHub user whose token the domain steps use. */
	actor = 'manuel';

	// Things a step remembers for the next step ("Then …")
	collections: string[] = [];
	entries: EntrySummary[] = [];
	lastSave?: SaveResult;
	lastFile?: string;
	configError?: string;
	notFound = false;
	schemaResult?: SchemaResult;
	settingsVersion?: string;
	loadedSha: Record<string, string> = {};
	checkErrors?: string[];
	mediaList?: MediaFile[];
	mediaResult?: { ok: true } | { ok: false; error: string };

	page?: Page; // only set in @ui scenarios
	js = false;
	/** Feature 018: other people, each in their own browser, by login */
	others: Record<string, Page> = {};
	/** origin + CMS base path */
	baseUrl = '';
	origin = '';
	lastStatus?: number;
	lastBody?: string;

	constructor(options: IWorldOptions) {
		super(options);
		this.root = mkdtempSync(join(tmpdir(), 'bark-'));
	}

	/** Set by @ui hooks; otherwise the profile's worldParameters decide. */
	backendOverride?: Backend;

	get backend(): Backend {
		return this.backendOverride ?? this.parameters.backend ?? 'local';
	}

	get githubRepo(): GitHubRepo {
		return { repo: fakeGitHub.repo, branch: fakeGitHub.branch, dir: '', api: fakeGitHub.url };
	}

	/** Storage as the current actor sees it. */
	files(): Files {
		return this.backend === 'github'
			? new GitHubFiles(this.githubRepo, fakeGitHub.tokenOf(this.actor))
			: new LocalFiles(this.root);
	}

	/** Feature 051: the editor's browser language, as hooks.server.ts reads it */
	lang: Lang | null = null;

	/** A fresh store per call, like one per request in the app. */
	get store(): ContentStore {
		return new ContentStore(this.files(), this.lang);
	}

	schema(): SchemaEditor {
		return new SchemaEditor(this.files());
	}

	useRoot(root: string) {
		rmSync(root, { recursive: true, force: true });
		mkdirSync(root, { recursive: true });
		this.root = root;
	}

	// --- raw file access for Given/Then (bypasses Bark) -------------------------

	writeFile(relative: string, content: string | Buffer) {
		if (this.backend === 'github') return fakeGitHub.setFile(relative, content);
		const path = join(this.root, relative);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, content);
	}

	readBytes(relative: string): Buffer | undefined {
		if (this.backend === 'github') return fakeGitHub.files().get(relative);
		const path = join(this.root, relative);
		return existsSync(path) ? readFileSync(path) : undefined;
	}

	readText(relative: string): string | undefined {
		return this.readBytes(relative)?.toString('utf8');
	}

	fileExists(relative: string) {
		return this.readText(relative) !== undefined;
	}

	listDir(dir: string): string[] {
		if (this.backend === 'github') {
			return [...fakeGitHub.files().keys()].filter((p) => p.startsWith(`${dir}/`));
		}
		const path = join(this.root, dir);
		return existsSync(path) ? readdirSync(path) : [];
	}

	readEntryFile(relative: string) {
		const text = this.readText(relative);
		if (text === undefined) throw new Error(`${relative} does not exist`);
		return parseMarkdown(text);
	}

	writeEntry(folder: string, slug: string, data: Record<string, unknown>, body = '') {
		this.writeFile(`${folder}/${slug}.md`, serializeMarkdown(data, body));
	}

	/**
	 * Build the FormData a browser would submit for this collection: every
	 * field present, pre-filled from the existing entry, then overridden.
	 */
	async formFor(collectionName: string, overrides: Record<string, string>, slug?: string) {
		const store = this.store;
		const collection = (await store.collection(collectionName))!;
		const existing = slug ? await store.get(collectionName, slug) : null;
		const form = new FormData();
		for (const field of collection.fields) {
			const value =
				field.name in overrides
					? overrides[field.name]
					: field.type === 'markdown'
						? (existing?.body ?? '')
						: existing?.data[field.name];
			if (field.type === 'boolean') {
				if (value === true || value === 'true' || value === 'on') form.set(field.name, 'on');
			} else if ((field.type === 'select' || field.type === 'reference') && field.multiple) {
				// One form entry per ticked checkbox; "a, b" in a table means two
				const list = Array.isArray(value) ? value : String(value ?? '').split(',');
				for (const v of list.map((v) => String(v).trim()).filter(Boolean)) form.append(field.name, v);
			} else if (field.type === 'image' && value && typeof value === 'object') {
				// Feature 057: a picture stored with its text, as the field's inputs send it
				const { src, alt } = value as { src?: string; alt?: string };
				form.set(field.name, src ?? '');
				if (typeof alt === 'string' && alt) form.set(`${field.name}__alt`, alt);
				if (alt === '') form.set(`${field.name}__decorative`, 'on');
			} else {
				form.set(field.name, value == null ? '' : String(value));
			}
		}
		// Inputs that aren't fields of their own, like "cover__alt"
		const names = new Set(collection.fields.map((f) => f.name));
		for (const [key, value] of Object.entries(overrides)) if (!names.has(key)) form.set(key, value);
		return form;
	}
}

setWorldConstructor(BarkWorld);

// The fake GitHub runs for the whole test run (cheap; @ui servers need a fixed port).
BeforeAll(async function () {
	await fakeGitHub.start(FAKE_GITHUB_PORT);
	await fakeS3.start();
	// Feature 025: the store in the tests reads the bucket keys from here
	process.env.S3_ACCESS_KEY_ID = FAKE_S3_KEY;
	process.env.S3_SECRET_ACCESS_KEY = 'test-secret-key';
});

AfterAll(async function () {
	await fakeGitHub.stop();
	await fakeS3.stop();
});

Before(function (this: BarkWorld) {
	fakeGitHub.reset();
	fakeS3.reset();
	fakeGitHub.addUser({ login: 'manuel', name: 'Manuel', role: 'admin' });
});

After(function (this: BarkWorld) {
	if (this.backend === 'local' && this.root.includes('bark-') && !this.root.endsWith('ui-content')) {
		rmSync(this.root, { recursive: true, force: true });
	}
});

/** Feature 058: a button's name is what it shows, sometimes followed by its field: "+ Add song (Songs)" */
export const shownName = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( \\(.*\\))?$`);
