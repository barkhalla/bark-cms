<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<h1>Collections</h1>

<ul class="list">
	{#each data.overview as collection (collection.name)}
		<li>
			<a href={resolve('/[collection]', { collection: collection.name })}>{collection.label}</a>
			<span class="muted">
				{#if collection.pages !== null}
					{collection.count} {collection.count === 1 ? 'page' : 'pages'}
				{:else}
					{collection.count}
					{collection.count === 1 ? 'entry' : 'entries'} · /{collection.folder}
				{/if}
			</span>
		</li>
	{/each}
</ul>

<style>
	.list {
		list-style: none;
		padding: 0;
		margin: 0;
		border-top: 1px solid var(--rule);
	}

	li {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 1rem 0;
		border-bottom: 1px solid var(--rule);
	}

	a {
		font-size: 1.25rem;
	}
</style>
