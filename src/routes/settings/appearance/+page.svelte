<script lang="ts">
	import { LANGS, LANG_NAMES } from '#lib/ui/index.ts';
	import { CONTENT_LANGS, dirOf, nativeName } from '#lib/direction.ts';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const { t } = ui();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
	// Feature 047: a code that isn't in the list shows as "Another language", typed out
	const listed = $derived((CONTENT_LANGS as readonly string[]).includes(data.contentLanguage));
	// the name in a first-strong isolate (U+2068 … U+2069), so an Arabic or Hebrew name doesn't swallow the code
	const optionLabel = (code: string) => `${String.fromCharCode(0x2068)}${nativeName(code)}${String.fromCharCode(0x2069)} · ${code}`;
</script>

<p class="crumb-line">{t('nav.settings')} / {t('settings.group.site')}</p>
<div class="head">
	<h1>{t('settings.appearance')}</h1>
</div>
<p class="lead">{t('settings.look.lead')}</p>

{#if data.saved && !form?.error}
	<p class="notice" role="status">{t('save.savedDot')}</p>
{/if}

<form method="POST" action="?/saveLook" class="panel look">
	{#if errorFor('saveLook')}<p class="notice" role="alert">{errorFor('saveLook')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<fieldset>
		<legend>{t('settings.look.layout')}</legend>
		<p class="muted small">{t('settings.look.layoutHint')}</p>
		<div class="choices">
			{#each [{ value: 'sidebar', label: t('settings.layout.sidebar'), hint: t('settings.look.sidebarHint') }, { value: 'panes', label: t('settings.layout.panes'), hint: t('settings.look.panesHint') }] as l (l.value)}
				<label class="choice-card">
					<span class="sample layout {l.value}" aria-hidden="true">
						<span class="col"></span>{#if l.value === 'panes'}<span class="col list"></span>{/if}<span class="page"></span>
					</span>
					<span class="choice-text">
						<input type="radio" name="layout" value={l.value} checked={data.look.layout === l.value} aria-describedby="layout-{l.value}-hint" />
						<span><strong>{l.label}</strong><span class="muted small" id="layout-{l.value}-hint" aria-hidden="true">{l.hint}</span></span>
					</span>
				</label>
			{/each}
		</div>
	</fieldset>
	<fieldset>
		<legend>{t('settings.look.theme')}</legend>
		<div class="choices">
			{#each [{ value: 'classic', label: t('settings.theme.classic'), hint: t('settings.look.classicHint') }, { value: 'soft', label: t('settings.theme.soft'), hint: t('settings.look.softHint') }] as th (th.value)}
				<label class="choice-card">
					<span class="sample {th.value}" aria-hidden="true"><span class="aa">Aa</span><span class="btn">{t('save.button.save')}</span><span class="field"></span></span>
					<span class="choice-text">
						<input type="radio" name="theme" value={th.value} checked={data.look.theme === th.value} aria-describedby="theme-{th.value}-hint" />
						<!-- the name is the label; the hint is its description -->
						<span><strong>{th.label}</strong><span class="muted small" id="theme-{th.value}-hint" aria-hidden="true">{th.hint}</span></span>
					</span>
				</label>
			{/each}
		</div>
	</fieldset>
	<fieldset>
		<legend>{t('settings.look.mode')}</legend>
		<p class="muted small">{t('settings.look.modeHint')}</p>
		<div class="pills">
			{#each [{ value: 'system', label: t('settings.look.system') }, { value: 'light', label: t('settings.look.light') }, { value: 'dark', label: t('settings.look.dark') }] as a (a.value)}
				<label class="pill">
					<input type="radio" name="appearance" value={a.value} checked={data.look.appearance === a.value} />
					{a.label}
				</label>
			{/each}
		</div>
	</fieldset>
	<button type="submit">{t('settings.look.save')}</button>
</form>

<!-- Feature 029: Bark's own language; the site's content is never translated -->
<form method="POST" action="?/saveLanguage" class="panel look" data-language-setting>
	{#if errorFor('saveLanguage')}<p class="notice" role="alert">{errorFor('saveLanguage')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<fieldset>
		<legend>{t('settings.lang.title')}</legend>
		<p class="muted small">{t('settings.lang.hint')}</p>
		<div class="pills">
			<label class="pill">
				<input type="radio" name="language" value="" checked={!data.language} />
				{t('settings.lang.browser')}
			</label>
			{#each LANGS as l (l)}
				<label class="pill" lang={l}>
					<input type="radio" name="language" value={l} checked={data.language === l} />
					{LANG_NAMES[l]}
				</label>
			{/each}
		</div>
		<p class="muted small">{t('settings.lang.fallback')}</p>
	</fieldset>
	<button type="submit">{t('settings.lang.save')}</button>
</form>

<!-- Feature 047: the language the content is written in; its direction goes to the fields -->
<form method="POST" action="?/saveContentLanguage" class="panel look" data-content-language-setting>
	{#if errorFor('saveContentLanguage')}<p class="notice" role="alert">{errorFor('saveContentLanguage')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<fieldset>
		<legend id="content-language-title">{t('settings.content.title')}</legend>
		<p class="muted small" id="content-language-hint">{t('settings.content.hint')}</p>
		<div class="content-pick">
			<select id="content-language" name="content_language" aria-labelledby="content-language-title" aria-describedby="content-language-hint">
				{#each CONTENT_LANGS as code (code)}
					<option value={code} selected={data.contentLanguage === code}>{optionLabel(code)}</option>
				{/each}
				<option value="other" selected={!listed}>{t('settings.content.other')}</option>
			</select>
			<div class="other">
				<label for="content-language-other">{t('settings.content.otherLabel')}</label>
				<input
					id="content-language-other"
					name="content_language_other"
					value={listed ? '' : data.contentLanguage}
					dir={listed ? undefined : dirOf(data.contentLanguage)}
					placeholder="pt-BR"
					autocomplete="off"
					spellcheck="false"
					aria-describedby="content-language-other-hint"
				/>
				<p class="muted small" id="content-language-other-hint">{t('settings.content.otherHint')}</p>
			</div>
		</div>
		{#if data.translated}<p class="muted small">{t('settings.content.translated')}</p>{/if}
	</fieldset>
	<button type="submit">{t('settings.content.save')}</button>
</form>

<style>
	/* Feature 047: the chevron keeps 16 px from the edge, and the text keeps clear of it */
	.content-pick select {
		width: 100%;
		max-width: 22rem;
		height: 2.75rem;
		margin-top: 0.5rem;
		padding: 0 2.75rem 0 0.75rem;
		font: inherit;
		color: inherit;
		background-color: var(--field-bg);
		background-position: right 1rem center;
		border: 1px solid var(--ink);
		border-radius: var(--radius);
	}

	.other {
		margin-top: 1rem;
		max-width: 22rem;
	}

	.other label {
		display: block;
		margin-bottom: 0.35rem;
	}

	.other input {
		width: 100%;
		height: 2.75rem;
		padding: 0 0.75rem;
		font: inherit;
		color: inherit;
		background-color: var(--field-bg);
		border: 1px solid var(--ink);
		border-radius: var(--radius);
	}

	/* the code box only with "Another language"; where :has() is missing it always shows */
	@supports selector(:has(*)) {
		.other {
			display: none;
		}

		.content-pick:has(option[value='other']:checked) .other {
			display: block;
		}
	}

	/* Feature 015: Look */
	.look fieldset {
		border: 0;
		margin: 0 0 1.75rem;
		padding: 0;
	}

	.look legend {
		padding: 0;
		margin-bottom: 0.25rem;
		font-weight: 600;
	}

	.choices {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: 1rem;
		margin-top: 0.5rem;
	}

	.choice-card {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 0.9rem;
		border: 1px solid var(--soft);
		border-radius: var(--radius);
		cursor: pointer;
	}

	.choice-card:has(input:checked) {
		border: 2px solid var(--ink);
		padding: calc(0.9rem - 1px);
	}

	.choice-text {
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
	}

	.choice-text strong,
	.choice-text .small {
		display: block;
	}

	/* the samples show each theme as it is, whatever theme Bark uses now */
	.sample {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		height: 4.5rem;
		padding: 0 1rem;
		border: 1px solid #000;
		background: #fff;
		color: #000;
	}

	.sample .aa {
		font-family: 'Lora', Georgia, serif;
		font-size: 1.4rem;
		font-weight: 600;
	}

	.sample .btn {
		padding: 0.25rem 0.7rem;
		background: #000;
		color: #fff;
		font-size: 0.75rem;
		font-weight: 600;
	}

	.sample .field {
		flex: 1;
		height: 1px;
		background: #000;
	}

	.sample.soft {
		border-color: #e2e0da;
		border-radius: 10px;
		background: #f3f2ef;
		color: #1a1a1a;
	}

	.sample.soft .btn {
		border-radius: 6px;
		background: #111;
		font-family: system-ui, sans-serif;
	}

	.sample.soft .field {
		height: 1.5rem;
		border: 1px solid #e2e0da;
		border-radius: 6px;
		background: #fff;
	}

	.sample.layout {
		gap: 0;
		align-items: stretch;
		padding: 0;
		overflow: hidden;
		border-color: var(--soft);
		background: var(--paper);
	}

	.sample.layout .col {
		flex: 0 0 22%;
		border-right: 1px solid var(--soft);
		background: var(--hover);
	}

	.sample.layout .col.list {
		flex-basis: 28%;
		background: transparent;
		background-image: repeating-linear-gradient(to bottom, transparent 0 0.7rem, var(--soft) 0.7rem calc(0.7rem + 1px));
	}

	.sample.layout .page {
		flex: 1;
		margin: 0.6rem;
		background-image: linear-gradient(var(--soft), var(--soft)), linear-gradient(var(--soft), var(--soft));
		background-size:
			60% 0.5rem,
			90% 1.6rem;
		background-position:
			0 0,
			0 1rem;
		background-repeat: no-repeat;
	}

	.pills {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin-top: 0.5rem;
	}

	.pill {
		display: inline-flex;
		align-items: center;
		min-height: 2.5rem;
		padding: 0 0.9rem;
		border: 1px solid var(--soft);
		border-radius: var(--radius);
		cursor: pointer;
	}

	.pill:has(input:checked) {
		border: 2px solid var(--ink);
		padding: 0 calc(0.9rem - 1px);
	}

	.look input[type='radio'] {
		accent-color: var(--ink);
		margin: 0 0.5rem 0 0;
	}
</style>
