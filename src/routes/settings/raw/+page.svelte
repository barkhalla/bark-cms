<script lang="ts">
	import { resolve } from '$app/paths';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const { t } = ui();
</script>

<p class="crumb"><a href={resolve('/settings')}>← {t('nav.settings')}</a></p>
<h1>{t('settings.raw')}</h1>
<p class="lead"><code>bark.config.yml</code> · {t('settings.summary.raw')}</p>

{#if form?.error}
	<p class="notice" role="alert">{form.error}</p>
{:else if data.saved}
	<p class="notice" role="status">{t('save.savedDot')}</p>
{/if}

<form method="POST">
	<input type="hidden" name="version" value={data.version} />
	<label for="text">{t('settings.raw.label')}</label>
	<textarea id="text" name="text" rows="28" spellcheck="false"
		>{form?.text ?? data.text}</textarea
	>
	<p class="muted hint">{t('settings.raw.hint')}</p>
	<button type="submit">{t('save.button.save')}</button>
</form>

<style>
	.crumb {
		margin: 0 0 0.5rem;
	}

	textarea {
		font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
		font-size: 0.8rem;
		line-height: 1.55;
		tab-size: 2;
	}

	.hint {
		font-style: italic;
	}
</style>
