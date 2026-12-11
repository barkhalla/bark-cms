// Feature 029: the interface language for components. The root layout sets it once;
// every component reads it with `ui()`. `t` reads the language on each call, so text
// follows a change of language without remounting.
import { getContext, setContext } from 'svelte';
import { translate, type Key, type Lang, type Params } from './index.ts';

const KEY = Symbol('bark-ui');

export interface Ui {
	readonly lang: Lang;
	t: (key: Key, params?: Params) => string;
}

export function setUi(lang: () => Lang): Ui {
	const ui: Ui = {
		get lang() {
			return lang();
		},
		t: (key, params) => translate(lang(), key, params)
	};
	return setContext(KEY, ui);
}

/** In a component: `const { t } = ui();` then `{t('save')}`. English outside a Bark page (tests of a lone component). */
export function ui(): Ui {
	return getContext<Ui>(KEY) ?? { lang: 'en', t: (key, params) => translate('en', key, params) };
}
