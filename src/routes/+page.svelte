<script lang="ts">
	import { resolve } from '$app/paths';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	const { t } = ui();

	let { data }: PageProps = $props();
</script>

<h1>{t('nav.collections')}</h1>

<ul class="list">
	{#each data.overview as collection (collection.name)}
		<li>
			<a href={resolve('/[collection]', { collection: collection.name })}>{collection.label}</a>
			<span class="muted">
				{#if collection.pages !== null}
					{t('home.pages', { n: collection.count })}
				{:else}
					{t('home.entries', { n: collection.count })} · /{collection.folder}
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
