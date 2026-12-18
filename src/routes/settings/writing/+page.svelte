<script lang="ts">
	import { ui } from '#lib/ui/context.ts';
	import { RULE_IDS, TEXTS, WRITING_LANGS, type WritingLang } from '#lib/writing/rules.ts';
	import type { PageProps } from './$types';

	// Feature 045: Settings → Writing patterns, saved under `writing:` in the configuration
	let { data, form }: PageProps = $props();
	const { t, lang } = ui();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
	const NAMES: Record<WritingLang, string> = { es: 'Español', en: 'English', de: 'Deutsch' };
	const MEASURED = ['same-length', 'nothing-concrete', 'ending-repeats', 'punchline', 'even-paragraphs'];
	// the patterns' names in Bark's own language
	const names = $derived(TEXTS[(WRITING_LANGS as readonly string[]).includes(lang) ? (lang as WritingLang) : 'en']);
</script>

<p class="crumb-line">{t('nav.settings')} / {t('settings.group.experimental')}</p>
<div class="head">
	<div class="title">
		<h1>{t('settings.writing')}</h1>
		<span class="badge">{t('wp.experimental')}</span>
	</div>
</div>
<p class="lead">{t('settings.wp.lead')}</p>
<p class="experimental">{t('wp.experimentalNote')}</p>

{#if data.saved && !form?.error}
	<p class="notice" role="status">{t('save.savedDot')}</p>
{/if}

<form method="POST" action="?/saveWriting" class="panel wp-form">
	{#if errorFor('saveWriting')}<p class="notice" role="alert">{errorFor('saveWriting')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />

	<div class="pair">
		<div>
			<label class="check-line">
				<input type="checkbox" name="check" checked={data.check} aria-describedby="wp-check-hint" />
				<span>{t('settings.wp.check')}</span>
			</label>
			<p class="muted small indent" id="wp-check-hint">{t('settings.wp.checkHint')}</p>
		</div>
		<div>
			<label class="caption" for="wp-language">{t('settings.wp.language')}</label>
			<select id="wp-language" name="language" aria-describedby="wp-language-hint">
				{#each WRITING_LANGS as l (l)}<option value={l} lang={l} selected={data.language === l}>{NAMES[l]}</option>{/each}
				<option value="" selected={!data.language}>{t('settings.wp.languageNone')}</option>
			</select>
			<p class="muted small" id="wp-language-hint">{t('settings.wp.languageHint')}</p>
		</div>
	</div>

	<div class="pair">
		<fieldset>
			<legend class="caption">{t('settings.wp.rules')}</legend>
			{#each RULE_IDS.filter((r) => r !== 'own') as rule (rule)}
				<label class="check-line rule">
					<input type="checkbox" name="rule" value={rule} checked={!data.off.includes(rule)} />
					<span
						>{names[rule].name}{#if MEASURED.includes(rule)}<span class="muted">&nbsp;· {t('settings.wp.measured')}</span>{/if}
						<!-- Feature 062: why one sentence shows nothing -->
						{#if names[rule].when}<span class="when muted small">{names[rule].when}</span>{/if}</span
					>
				</label>
			{/each}
		</fieldset>
		<div>
			<label class="caption" for="wp-phrases">{t('settings.wp.phrases')}</label>
			<textarea id="wp-phrases" name="phrases" rows="7" aria-describedby="wp-phrases-hint">{data.phrases}</textarea>
			<p class="muted small" id="wp-phrases-hint">{t('settings.wp.phrasesHint')}</p>
		</div>
	</div>

	<button type="submit" class="save">{t('settings.wp.save')}</button>
</form>

<style>
	.when {
		display: block;
	}

	.title {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.title .badge {
		color: var(--muted);
	}

	.experimental {
		margin: -0.75rem 0 1.5rem;
		font-size: 0.85rem;
		color: var(--muted);
	}

	.pair {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.5rem;
	}

	.pair + .pair {
		margin-top: 1.5rem;
	}

	@media (max-width: 48rem) {
		.pair {
			grid-template-columns: 1fr;
		}
	}

	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}

	.caption {
		display: block;
		margin-bottom: 0.4rem;
	}

	.check-line {
		display: flex;
		align-items: flex-start;
		gap: 0.6rem;
		width: fit-content;
	}

	.check-line input {
		flex: none;
		width: 1.1rem;
		height: 1.1rem;
		margin: 0.25rem 0 0;
	}

	.rule {
		padding: 0.3rem 0;
	}

	.indent {
		margin: 0.25rem 0 0 1.7rem;
	}

	/* the chevron keeps 16 px from the edge, and the text keeps clear of it */
	select {
		width: 100%;
		height: 2.75rem;
		padding: 0 2.75rem 0 0.75rem;
		font: inherit;
		color: inherit;
		background-color: var(--field-bg);
		background-position: right 1rem center;
		border: 1px solid var(--ink);
		border-radius: var(--radius);
	}

	legend {
		padding: 0;
	}

	textarea {
		width: 100%;
		box-sizing: border-box;
		resize: vertical;
	}

	.small {
		margin: 0.4rem 0 0;
	}

	.save {
		display: block;
		margin-top: 1.5rem;
	}
</style>
