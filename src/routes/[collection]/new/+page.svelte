<script lang="ts">
	import { resolve } from '$app/paths';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import PageBar from '#lib/components/PageBar.svelte';
	import LimitStatus from '#lib/components/LimitStatus.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import { SaveState } from '#lib/save-state.svelte.ts';
	import { onMount } from 'svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const { t } = ui();

	// Feature 016
	const save = new SaveState();
	onMount(() => {
		save.ready = true;
		// Feature 067: a copy isn't saved yet, so Save is on before anything is typed
		if (data.copy && !form) save.changed();
	});
</script>

<div data-editor>
	<PageBar>
		{#snippet where()}
			<a href={resolve('/[collection]', { collection: data.collection.name })}>{data.collection.label}</a>
			<span aria-hidden="true">/</span>
			<h1>{t('list.new')}</h1>
		{/snippet}
		{#snippet status()}
			<!-- Feature 058: one live region that stays; only its text changes -->
			<span data-save-status role="status" aria-live={save.step === 'failed' ? 'assertive' : undefined}>
				{#if save.ready}
					{#if save.problems.length && save.step !== 'saving'}<LimitStatus {save} />{:else}{save.step === 'clean' ? t('save.notYetShort') : t(save.status)}{/if}
				{/if}
			</span>
		{/snippet}
		{#snippet actions()}
			<SaveButton state={save} form="entry-form" />
		{/snippet}
	</PageBar>

	<div class="editor-grid">
		<EntryForm
			fields={data.collection.fields}
			values={form?.values ?? data.values}
			errors={form?.errors}
			open={form && 'open' in form ? form.open : undefined}
			media={data.media}
			{save}
			writing={data.writing}
			content={data.content}
		/>
	</div>
</div>

<style>
	h1 {
		display: inline;
		margin: 0;
		font-size: inherit;
		font-weight: 400;
		letter-spacing: 0;
		color: var(--ink);
	}


</style>
