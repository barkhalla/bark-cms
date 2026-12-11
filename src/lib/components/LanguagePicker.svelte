<script lang="ts">
	// Feature 029: "English · Deutsch · Español". A plain form, so it works without
	// JavaScript; the choice is kept in a cookie on this device and wins over the
	// browser's language and the site's default.
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { LANGS, LANG_NAMES } from '#lib/ui/index.ts';
	import { ui } from '#lib/ui/context.ts';

	const i = ui();
</script>

<form method="POST" action={resolve('/language')} class="languages" data-language-picker>
	<input type="hidden" name="next" value={page.url.pathname + page.url.search} />
	<span class="visually-hidden" id="bark-language-label">{i.t('language.label')}</span>
	<div role="group" aria-labelledby="bark-language-label">
		{#each LANGS as l, n (l)}
			{#if n > 0}<span aria-hidden="true" class="dot">·</span>{/if}
			<button type="submit" name="lang" value={l} lang={l} aria-pressed={l === i.lang}>{LANG_NAMES[l]}</button>
		{/each}
	</div>
</form>

<style>
	.languages {
		margin: 0;
		font-family: var(--font-ui);
		font-size: 0.75rem;
	}

	div {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 0.35rem;
	}

	button {
		min-height: 0;
		margin: 0;
		padding: 0.15rem 0;
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}

	button:hover {
		color: var(--ink);
	}

	button[aria-pressed='true'] {
		color: var(--ink);
		font-weight: 600;
		text-decoration: none;
		cursor: default;
	}

	.dot {
		color: var(--muted);
	}
</style>
