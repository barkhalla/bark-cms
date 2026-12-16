<script lang="ts">
	import type { SaveState } from '#lib/save-state.svelte.ts';
	import { ui } from '#lib/ui/context.ts';

	const { t } = ui();

	// Feature 016: Save in the top bar, for the form with the given id. The same
	// width in every state (FR-1601); without JavaScript a plain submit button.
	interface Props {
		state: SaveState;
		form: string;
	}

	let { state, form }: Props = $props();
	const off = $derived(state.ready && (!!state.held || ['clean', 'saving', 'saved'].includes(state.step)));
</script>

<button type="submit" {form} class="save" data-save-button disabled={off} aria-busy={state.step === 'saving'}>
	{#if state.ready && state.step === 'saving'}
		<svg class="spin" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9" /></svg>
		{t('save.button.saving')}
	{:else if state.ready && state.step === 'saved'}
		<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
		{t('save.button.saved')}
	{:else if state.ready && state.step === 'failed'}
		{t('save.button.retry')}
	{:else}
		{t('save.button.save')}
	{/if}
</button>

<style>
	.save {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.45rem;
		min-width: 8.5rem;
		white-space: nowrap;
	}

	.save:disabled {
		cursor: default;
		color: var(--muted);
		background: transparent;
		border-color: var(--soft);
	}

	/* saving and saved are answers, not a switched-off button */
	.save:disabled:has(svg) {
		color: var(--ink);
		border-color: var(--ink);
	}

	.save:disabled[aria-busy='true'] {
		color: var(--paper);
		background: var(--ink);
		border-color: var(--ink);
	}

	svg {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
