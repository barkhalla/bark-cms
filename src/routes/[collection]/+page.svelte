<script lang="ts">
	import { resolve } from '$app/paths';
	import { previewSrc } from '#lib/media.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	const { t } = ui();

	let { data }: PageProps = $props();
</script>

<div class="head">
	<h1>{data.collection.label}</h1>
	<a class="button" href={resolve('/[collection]/new', { collection: data.collection.name })}>{t('list.new')}</a>
</div>

{#if data.deleted}
	<p class="notice" role="status">{t('list.deleted', { title: data.deleted })}</p>
{/if}

{#if data.entries.length === 0}
	<p class="empty">
		{t('list.empty')} <a href={resolve('/[collection]/new', { collection: data.collection.name })}>{t('list.createFirst')}</a>
	</p>
{:else}
	<ol class="entries">
		{#each data.entries as entry (entry.slug)}
			<li>
				{#if entry.error}
					<span>
						{entry.slug}
						<span class="error">— {t('list.unreadable')}: {entry.error}</span>
					</span>
				{:else}
					{@const src = entry.thumbnail && data.mediaUrl !== null ? previewSrc(entry.thumbnail, { url: data.mediaUrl }) : null}
					<a class="title" href={resolve('/[collection]/[slug]', { collection: data.collection.name, slug: entry.slug })}>
						<!-- Feature 009: the miniature belongs to the link; the title already names it -->
						{#if src}<img class="thumb" {src} alt="" loading="lazy" />{/if}
						<span>{entry.title}</span>
					</a>
					{#if data.editing[entry.slug]}{@render faces(data.editing[entry.slug])}{/if}
					{#if entry.date}<time class="muted" datetime={entry.date}>{entry.date}</time>{/if}
				{/if}
			</li>
		{/each}
	</ol>
{/if}

{#snippet faces(people: { login: string; name: string; avatar: string | null }[])}
	<!-- Feature 018: who is editing this entry right now -->
	<span class="editing" data-editing>
		{#each people as person (person.login)}<Avatar name={person.name} avatar={person.avatar} size={22} label={t('presence.isEditing', { name: person.name })} />{/each}
	</span>
{/snippet}

<style>
	/* right before the date; the space goes between it and the title */
	.editing {
		display: inline-flex;
		flex: none;
		gap: 2px;
		margin-left: auto;
	}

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
		align-items: center;
		gap: 1rem;
		padding: 0.85rem 0;
		border-bottom: 1px solid var(--rule);
	}

	.title {
		display: inline-flex;
		align-items: center;
		gap: 0.85rem;
	}

	.thumb {
		width: 2.75rem;
		height: 2.75rem;
		object-fit: cover;
		border: 1px solid var(--rule);
		background: var(--hover);
	}

	time {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.empty {
		font-style: italic;
	}
</style>
