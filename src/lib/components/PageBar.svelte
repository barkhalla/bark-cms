<script lang="ts">
	import type { Snippet } from 'svelte';

	// Feature 014: the editor's top bar. Where you are on the left, the status
	// and Save on the right. It stays put while the page scrolls (FR-1405).
	interface Props {
		where: Snippet;
		status?: Snippet;
		actions?: Snippet;
	}

	let { where, status, actions }: Props = $props();
</script>

<div class="bar" data-bar>
	<div class="where">{@render where()}</div>
	<!-- a fixed-width slot, so a changing message never moves the fields or the button -->
	<div class="status">{@render status?.()}</div>
	{#if actions}<div class="actions">{@render actions()}</div>{/if}
</div>

<style>
	.bar {
		position: sticky;
		top: 0;
		z-index: 10;
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		min-height: 4.25rem;
		margin: 0 calc(-1 * var(--gutter));
		padding: 0.6rem var(--gutter);
		background: var(--paper);
		border-bottom: 1px solid var(--rule);
	}

	.where {
		flex: 1 1 16rem;
		min-width: 0;
		font-size: 0.9rem;
		color: var(--muted);
	}

	.status {
		flex: 0 0 13rem;
		display: flex;
		justify-content: flex-end;
		font-size: 0.85rem;
		font-style: italic;
		color: var(--muted);
		white-space: nowrap;
	}

	.actions {
		display: flex;
		gap: 0.75rem;
	}

	/* Phones: where you are on its own line, then the status and Save */
	@media (max-width: 40rem) {
		.where {
			flex-basis: 100%;
		}

		.status {
			flex: 1 1 auto;
		}
	}

	/* Feature 017: the same while Panes leaves the editor too little room */
	@media (min-width: 64rem) and (max-width: 85rem) {
		:global([data-panes]) .where {
			flex-basis: 100%;
		}

		:global([data-panes]) .status {
			flex: 1 1 auto;
		}
	}
</style>
