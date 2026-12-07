// See https://svelte.dev/docs/kit/types#app.d.ts
import type { User } from '#lib/server/auth.ts';

declare global {
	namespace App {
		interface Locals {
			/** Set by hooks.server.ts for every request that gets past sign-in. */
			user: User | null;
		}
	}
}

export {};
