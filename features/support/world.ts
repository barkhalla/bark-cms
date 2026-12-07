import { mkdirSync, mkdtempSync, readFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber';
import type { Page } from 'playwright-core';
import {
	ContentStore,
	parseMarkdown,
	serializeMarkdown,
	type EntrySummary,
	type SaveResult,
	type SchemaResult
} from '../../src/lib/server/cms/index';

/**
 * One World per scenario. Each scenario gets its own empty content root,
 * so scenarios never see each other's files.
 */
export class HuginWorld extends World {
	root: string;
	store: ContentStore;

	// Things a step remembers for the next step ("Then …")
	collections: string[] = [];
	entries: EntrySummary[] = [];
	lastSave?: SaveResult;
	lastFile?: string;
	configError?: string;
	notFound = false;
	schemaResult?: SchemaResult;
	settingsVersion?: string;

	page?: Page; // only set in @ui scenarios

	constructor(options: IWorldOptions) {
		super(options);
		this.root = mkdtempSync(join(tmpdir(), 'hugin-'));
		this.store = new ContentStore(this.root);
	}

	useRoot(root: string) {
		rmSync(root, { recursive: true, force: true });
		mkdirSync(root, { recursive: true });
		this.root = root;
		this.store = new ContentStore(root);
	}

	writeFile(relative: string, content: string) {
		const path = join(this.root, relative);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, content);
	}

	readEntryFile(relative: string) {
		return parseMarkdown(readFileSync(join(this.root, relative), 'utf8'));
	}

	fileExists(relative: string) {
		return existsSync(join(this.root, relative));
	}

	writeEntry(folder: string, slug: string, data: Record<string, unknown>, body = '') {
		this.writeFile(`${folder}/${slug}.md`, serializeMarkdown(data, body));
	}

	/**
	 * Build the FormData a browser would submit for this collection: every
	 * field present, pre-filled from the existing entry, then overridden.
	 */
	formFor(collectionName: string, overrides: Record<string, string>, slug?: string): FormData {
		const collection = this.store.collection(collectionName)!;
		const existing = slug ? this.store.get(collectionName, slug) : null;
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
			} else {
				form.set(field.name, value == null ? '' : String(value));
			}
		}
		return form;
	}
}

setWorldConstructor(HuginWorld);
