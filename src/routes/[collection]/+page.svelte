<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<div class="head">
	<h1>{data.collection.label}</h1>
	<a class="button" href="/{data.collection.name}/new">New entry</a>
</div>

{#if data.deleted}
	<p class="notice" role="status">Deleted “{data.deleted}”.</p>
{/if}

{#if data.entries.length === 0}
	<p class="empty">
		No entries yet. <a href="/{data.collection.name}/new">Create the first one.</a>
	</p>
{:else}
	<ol class="entries">
		{#each data.entries as entry (entry.slug)}
			<li>
				{#if entry.error}
					<span>
						{entry.slug}
						<span class="error">— unreadable: {entry.error}</span>
					</span>
				{:else}
					<a href="/{data.collection.name}/{entry.slug}">{entry.title}</a>
					{#if entry.date}<time class="muted" datetime={entry.date}>{entry.date}</time>{/if}
				{/if}
			</li>
		{/each}
	</ol>
{/if}

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 1rem;
	}

	.entries {
		list-style: none;
		padding: 0;
		margin: 0;
		border-top: 1px solid var(--rule);
	}

	li {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.85rem 0;
		border-bottom: 1px solid var(--rule);
	}

	time {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.empty {
		font-style: italic;
	}
</style>
