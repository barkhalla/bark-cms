// See https://svelte.dev/docs/kit/types#app.d.ts
import type { User } from '#lib/server/auth.ts';
import type { Look } from '#lib/server/cms/config.ts';
import type { Lang } from '#lib/ui/index.ts';
import type { SnapshotFiles } from '#lib/server/cms/demo.ts';

declare global {
	/** Feature 053: written by the build (vite.config.ts) */
	const __BARK_HOST__: import('#lib/host.ts').HostRepo | null;
	namespace App {
		interface Locals {
			/** Set by hooks.server.ts for every request that gets past sign-in. */
			user: User | null;
			/** Feature 015: set by the root layout, written onto <html> by hooks.server.ts */
			look?: Look;
			/** Feature 025: set by the root layout when a bucket is set up; hooks.server.ts lets the page reach it */
			/** publicUrl is "" for a private bucket (feature 038): nothing is shown from it */
			bucket?: { endpoint: string; publicUrl: string };
			/** Feature 029: the interface language: set by hooks.server.ts from the cookie or the browser, completed by the root layout */
			lang?: Lang | null;
			/** Feature 040: the site's content for a demo visitor, set by hooks.server.ts */
			demoBase?: SnapshotFiles;
		}
	}
}

export {};
