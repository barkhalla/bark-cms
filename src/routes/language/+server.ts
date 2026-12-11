// Feature 029: remember a person's interface language on this device, then go back.
import { redirect } from '@sveltejs/kit';
import { BASE, COOKIE_PATH } from '#lib/server/auth.ts';
import { isLang, LANG_COOKIE } from '#lib/ui/index.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, cookies, url }) => {
	const form = await request.formData();
	const lang = form.get('lang');
	if (isLang(lang)) {
		cookies.set(LANG_COOKIE, lang, { path: COOKIE_PATH, secure: url.protocol === 'https:', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax', httpOnly: true });
	}
	// back to where the person was, never off the CMS
	const next = String(form.get('next') ?? '');
	const safe = next.startsWith(`${BASE}/`) && !next.startsWith('//') && !next.includes('\\') ? next : `${BASE}/`;
	redirect(303, safe);
};
