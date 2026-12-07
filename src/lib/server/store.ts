import { resolve } from 'node:path';
import { HUGIN_ROOT } from '$app/env/private';
import { ContentStore } from './cms';

/** The store for the configured content root. Config is re-read per request, so edits to it apply immediately. */
export function getStore(): ContentStore {
	return new ContentStore(resolve(HUGIN_ROOT));
}
