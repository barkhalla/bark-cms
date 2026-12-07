<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<p class="crumb"><a href={resolve('/settings')}>← Settings</a></p>
<h1>hugin.config.yml</h1>

{#if form?.error}
	<p class="notice" role="alert">{form.error}</p>
{:else if data.saved}
	<p class="notice" role="status">Saved.</p>
{/if}

<form method="POST">
	<input type="hidden" name="version" value={data.version} />
	<label for="text">Configuration</label>
	<textarea id="text" name="text" rows="28" spellcheck="false"
		>{form?.text ?? data.text}</textarea
	>
	<p class="muted hint">Checked before saving. Invalid configuration is never written.</p>
	<button type="submit">Save</button>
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
