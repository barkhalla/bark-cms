import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import type { PageServerLoad } from './$types';

// Feature 020: collections moved to /settings/collections/…; old links still land
export const load: PageServerLoad = ({ params, url }) => {
	redirect(308, resolve('/settings/collections/[collection]', params) + url.search);
};
