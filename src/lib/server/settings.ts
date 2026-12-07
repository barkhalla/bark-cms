import { fail, redirect } from '@sveltejs/kit';
import type { SchemaResult } from './cms/index.ts';

export { getSchemaEditor } from './store.ts';

/** Read the fields every settings form sends. */
export async function readForm(request: Request) {
	const form = await request.formData();
	const get = (key: string) => {
		const value = form.get(key);
		return typeof value === 'string' ? value : undefined;
	};
	return {
		form,
		get,
		opts: { version: get('version'), confirmed: get('confirm') === 'yes' }
	};
}

/** Success → redirect (post/redirect/get). Failure → 400 with the message for the page. */
/** `success` is an already resolved URL (see resolve() in the callers). */
export function finish(result: SchemaResult, success: string, action: string) {
	if (!result.ok) return fail(400, { error: result.error, action });
	redirect(303, success);
}
