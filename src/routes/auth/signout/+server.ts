import { redirect } from '@sveltejs/kit';
import { clearSession } from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';
import { resolve } from '$app/paths';

export const POST: RequestHandler = ({ cookies }) => {
	clearSession(cookies);
	redirect(303, resolve('/auth/signin?signedout=1'));
};
