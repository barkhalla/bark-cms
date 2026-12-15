import { WRITING_LANGS, RULE_IDS, type WritingLang } from '#lib/writing/rules.ts';
import { parsePhrases } from '#lib/writing/index.ts';
import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import type { Actions, PageServerLoad } from './$types';

// Feature 045: Settings → Writing patterns
export const load: PageServerLoad = async ({ url, locals }) => {
	const w = (await getStore(locals).config()).writing;
	return {
		version: await getSchemaEditor(locals).version(),
		check: w?.check ?? false,
		language: w?.language ?? null,
		off: w?.off ?? [],
		phrases: (w?.phrases ?? []).map((p) => (p.tip ? `${p.text}\n= ${p.tip}` : p.text)).join('\n'),
		saved: url.searchParams.get('saved')
	};
};

export const actions: Actions = {
	saveWriting: async ({ request, locals }) => {
		const { form, get, opts } = await readForm(request);
		const language = WRITING_LANGS.find((l) => l === get('language')) ?? null;
		const on = new Set(form.getAll('rule').map(String));
		const off = RULE_IDS.filter((r) => r !== 'own' && !on.has(r));
		const result = await getSchemaEditor(locals).setWriting(
			{
				check: form.has('check'),
				language: language as WritingLang | null,
				off,
				phrases: parsePhrases(get('phrases') ?? '')
			},
			opts
		);
		return finish(result, `${resolve('/settings/writing')}?saved=1`, 'saveWriting');
	}
};
