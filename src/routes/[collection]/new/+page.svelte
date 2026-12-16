<script lang="ts">
	import { resolve } from '$app/paths';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import PageBar from '#lib/components/PageBar.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import { SaveState } from '#lib/save-state.svelte.ts';
	import { onMount } from 'svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const { t } = ui();

	// Feature 016
	const save = new SaveState();
	onMount(() => (save.ready = true));
</script>

<div data-editor>
	<PageBar>
		{#snippet where()}
			<a href={resolve('/[collection]', { collection: data.collection.name })}>{data.collection.label}</a>
			<span aria-hidden="true">/</span>
			<h1>{t('list.new')}</h1>
		{/snippet}
		{#snippet status()}
			{#if save.ready}
				{#if save.held && save.step !== 'saving'}
					<!-- Feature 055: which field holds the save, and a way to it -->
					<span data-save-status role="status"><a class="held" href="#{save.held.id}">{t(save.held.short ? 'limit.lengthen' : 'limit.shorten', { field: save.held.field })}</a></span>
				{:else}
					<span data-save-status role={save.step === 'failed' ? 'alert' : 'status'}>{save.step === 'clean' ? t('save.notYetShort') : t(save.status)}</span>
				{/if}
			{/if}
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


	.held {
		color: var(--error);
		font-style: normal;
	}
</style>
