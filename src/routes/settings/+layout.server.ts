import { error } from '@sveltejs/kit';
import { can } from '#lib/server/auth.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => {
	if (!locals.user || !can(locals.user.role, 'settings')) {
		error(403, "You don't have permission to change the configuration");
	}
};
