<script lang="ts">
	import { LANGS, LANG_NAMES } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
</script>

<p class="crumb-line">Settings / Site</p>
<div class="head">
	<h1>Appearance</h1>
</div>
<p class="lead">How Bark looks for everyone who edits this site.</p>

{#if data.saved && !form?.error}
	<p class="notice" role="status">Saved.</p>
{/if}

<form method="POST" action="?/saveLook" class="panel look">
	{#if errorFor('saveLook')}<p class="notice" role="alert">{errorFor('saveLook')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<fieldset>
		<legend>Layout</legend>
		<p class="muted small">How the screen is arranged on wide screens. Tablets and phones always use the sidebar.</p>
		<div class="choices">
			{#each [{ value: 'sidebar', label: 'Sidebar', hint: 'Collections on the left; a collection opens as a list.' }, { value: 'panes', label: 'Panes', hint: 'Collections, entries and the editor side by side.' }] as l (l.value)}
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
		<legend>Theme</legend>
		<div class="choices">
			{#each [{ value: 'classic', label: 'Classic', hint: 'Black on white, sharp lines, Lora throughout.' }, { value: 'soft', label: 'Soft', hint: 'Warm greys, rounded fields, a sans-serif for controls.' }] as t (t.value)}
				<label class="choice-card">
					<span class="sample {t.value}" aria-hidden="true"><span class="aa">Aa</span><span class="btn">Save</span><span class="field"></span></span>
					<span class="choice-text">
						<input type="radio" name="theme" value={t.value} checked={data.look.theme === t.value} aria-describedby="theme-{t.value}-hint" />
						<!-- the name is the label; the hint is its description -->
						<span><strong>{t.label}</strong><span class="muted small" id="theme-{t.value}-hint" aria-hidden="true">{t.hint}</span></span>
					</span>
				</label>
			{/each}
		</div>
	</fieldset>
	<fieldset>
		<legend>Light or dark</legend>
		<p class="muted small">Light or dark. Each theme has both.</p>
		<div class="pills">
			{#each [{ value: 'system', label: 'Match the computer' }, { value: 'light', label: 'Always light' }, { value: 'dark', label: 'Always dark' }] as a (a.value)}
				<label class="pill">
					<input type="radio" name="appearance" value={a.value} checked={data.look.appearance === a.value} />
					{a.label}
				</label>
			{/each}
		</div>
	</fieldset>
	<button type="submit">Save appearance</button>
</form>

<!-- Feature 029: Bark's own language; the site's content is never translated -->
<form method="POST" action="?/saveLanguage" class="panel look" data-language-setting>
	{#if errorFor('saveLanguage')}<p class="notice" role="alert">{errorFor('saveLanguage')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<fieldset>
		<legend>Bark's language</legend>
		<p class="muted small">
			The language of Bark's menus, buttons and messages, for everyone who edits this site. The site's content
			is not translated. Settings stays in English.
		</p>
		<div class="pills">
			<label class="pill">
				<input type="radio" name="language" value="" checked={!data.language} />
				Each person's browser
			</label>
			{#each LANGS as l (l)}
				<label class="pill" lang={l}>
					<input type="radio" name="language" value={l} checked={data.language === l} />
					{LANG_NAMES[l]}
				</label>
			{/each}
		</div>
		<p class="muted small">With "Each person's browser", a browser in another language gets English.</p>
	</fieldset>
	<button type="submit">Save language</button>
</form>

<style>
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
