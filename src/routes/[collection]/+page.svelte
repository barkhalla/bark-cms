<script lang="ts">
	import { resolve } from '$app/paths';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { tick } from 'svelte';
	import { previewSrc } from '#lib/media.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	const { t } = ui();

	let { data }: PageProps = $props();

	const listHref = $derived(resolve('/[collection]', { collection: data.collection.name }));
	// Feature 034: "All" forgets the remembered filter
	const allHref = $derived(`${listHref}?show=all`);

	// Feature 034: changing the filter, the rows that stay slide to their new
	// place and the others fade, with the browser's view transitions.
	let list = $state<HTMLOListElement>();
	const name = (on: boolean) =>
		list?.querySelectorAll<HTMLElement>('li[data-slug]').forEach((li) => {
			li.style.viewTransitionName = on ? CSS.escape(`bark-row-${li.dataset.slug}`) : '';
		});
	onNavigate((nav) => {
		const same = nav.from?.route.id === '/[collection]' && nav.to?.route.id === '/[collection]' && nav.from.params?.collection === nav.to.params?.collection;
		if (!same || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		name(true);
		return new Promise<void>((ready) => {
			const move = document.startViewTransition(async () => {
				ready();
				await nav.complete;
				await tick();
				name(true);
			});
			move.finished.finally(() => name(false));
		});
	});
	// Feature 032: past three badges a row shows "+n"
	const SHOWN = 3;

	// Feature 065: a row's menu (a <details>); one open at a time, Escape or a click elsewhere closes it
	const entryHref = (slug: string) => resolve('/[collection]/[slug]', { collection: data.collection.name, slug });
	const closeMenus = (except?: Element | null) =>
		document.querySelectorAll<HTMLDetailsElement>('details.row-actions[open]').forEach((d) => d !== except && (d.open = false));
	function outside(event: MouseEvent) {
		closeMenus((event.target as Element).closest('details.row-actions'));
	}
	// a chosen action (Delete… opens a dialog) leaves no menu open behind it
	afterNavigate(() => closeMenus());
	function escape(event: KeyboardEvent) {
		const open = document.querySelector<HTMLDetailsElement>('details.row-actions[open]');
		if (event.key !== 'Escape' || !open) return;
		open.open = false;
		open.querySelector('summary')?.focus();
	}
</script>

<svelte:window onclick={outside} onkeydown={escape} />

<div class="head">
	<h1>{data.collection.label}</h1>
	<a class="button" href={resolve('/[collection]/new', { collection: data.collection.name })}>{t('list.new')}</a>
</div>

{#if data.deleted}
	<p class="notice" role="status">{t('list.deleted', { title: data.deleted })}</p>
{/if}

{#if data.filters.length}
	<!-- Feature 032: one link per badge value; the URL keeps the choice -->
	<nav class="filter" aria-label={t('list.filter')} data-filter>
		<a href={allHref} aria-current={data.show ? undefined : 'page'}>{t('list.all')} <span class="count">{data.total}</span></a>
		{#each data.filters as f (f.key)}
			<a href="{listHref}?show={encodeURIComponent(f.key)}" aria-current={data.show === f.key ? 'page' : undefined}>{f.text} <span class="count">{f.count}</span></a>
		{/each}
	</nav>
{/if}

{#if data.entries.length === 0 && data.show}
	<p class="empty">{t('list.noneShown')} <a href={allHref}>{t('list.showAll')}</a></p>
{:else if data.entries.length === 0}
	<p class="empty">
		{t('list.empty')} <a href={resolve('/[collection]/new', { collection: data.collection.name })}>{t('list.createFirst')}</a>
	</p>
{:else}
	<ol class="entries" bind:this={list}>
		{#each data.entries as entry (entry.slug)}
			<li class:marked={entry.badges} data-slug={entry.slug}>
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
						<!-- Feature 046: an Arabic or Hebrew title keeps its punctuation on its own side -->
						<span dir="auto">{entry.title}</span>
					</a>
					{#if entry.badges}{@render badges(entry.badges, !!src)}{/if}
					{#if data.editing[entry.slug]}{@render faces(data.editing[entry.slug])}{/if}
					{#if entry.date}<time class="muted" datetime={entry.date}>{entry.date.replace("T", " ").slice(0, 16)}</time>{/if}
					<details class="row-actions" ontoggle={(e) => (e.currentTarget as HTMLDetailsElement).open && closeMenus(e.currentTarget)}>
						<summary aria-label={t('list.actions', { title: entry.title })}><span aria-hidden="true">⋯</span></summary>
						<div class="menu">
							<a href="{resolve('/[collection]/new', { collection: data.collection.name })}?from={encodeURIComponent(entry.slug)}">{t('list.duplicateEntry')}</a>
							<a class="danger" href="{listHref}?delete={encodeURIComponent(entry.slug)}" data-sveltekit-reset="false">{t('list.deleteDots')}</a>
						</div>
					</details>
				{/if}
			</li>
		{/each}
	</ol>
{/if}

{#if data.deleting}
	{@const e = data.deleting}
	<ConfirmDialog title={t('list.deleteTitle', { title: e.title })} cancelHref={listHref}>
		<p>{t(data.localized ? 'list.deleteBodyAll' : 'list.deleteBody')}</p>
		<form method="POST" action="{entryHref(e.slug)}?/delete" class="actions">
			<input type="hidden" name="confirm" value="yes" />
			<a href={listHref} class="button quiet">{t('common.cancel')}</a>
			<button type="submit">{t('entry.delete')}</button>
		</form>
	</ConfirmDialog>
{/if}

{#snippet badges(list: { key: string; text: string }[], thumbed: boolean)}
	<span class="badges" class:thumbed data-badges>
		{#each list.slice(0, SHOWN) as b (b.key)}<span class="badge">{b.text}</span>{/each}
		{#if list.length > SHOWN}
			{@const rest = list.slice(SHOWN).map((b) => b.text).join(', ')}
			<span class="badge more" title={rest}>+{list.length - SHOWN}<span class="visually-hidden">: {rest}</span></span>
		{/if}
	</span>
{/snippet}

{#snippet faces(people: { login: string; name: string; avatar: string | null }[])}
	<!-- Feature 018: who is editing this entry right now -->
	<span class="editing" data-editing>
		{#each people as person (person.login)}<Avatar name={person.name} avatar={person.avatar} size={22} label={t('presence.isEditing', { name: person.name })} />{/each}
	</span>
{/snippet}

<style>
	/* Feature 034: only the rows move; the rest of the page changes at once */
	:global(::view-transition-old(root)),
	:global(::view-transition-new(root)) {
		animation: none;
	}

	/* in turn: the rows that leave fade, the others move, the new ones appear */
	:global(::view-transition-group(*)) {
		animation-delay: 90ms;
		animation-duration: 240ms;
		animation-timing-function: cubic-bezier(0.2, 0, 0, 1);
		animation-fill-mode: both;
	}

	:global(::view-transition-old(*):only-child) {
		animation-duration: 90ms;
	}

	:global(::view-transition-new(*):only-child) {
		animation-delay: 300ms;
		animation-duration: 160ms;
		animation-fill-mode: both;
	}

	/* Feature 065: a row's menu, at the end of the row */
	.row-actions {
		position: relative;
		flex: none;
		margin-left: 0.75rem;
	}

	.row-actions summary {
		list-style: none;
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border: 1px solid transparent;
		font-size: 1.3rem;
		line-height: 1;
		cursor: pointer;
	}

	.row-actions summary::-webkit-details-marker {
		display: none;
	}

	.row-actions summary:hover,
	.row-actions[open] summary {
		border-color: var(--ink);
	}

	.row-actions .menu {
		position: absolute;
		right: 0;
		top: calc(100% + 0.35rem);
		z-index: 5;
		display: flex;
		flex-direction: column;
		min-width: 11rem;
		padding: 0.35rem 0;
		background: var(--paper);
		border: 1px solid var(--ink);
		box-shadow: 4px 4px 0 var(--ink);
	}

	.row-actions .menu a {
		padding: 0.6rem 1rem;
		color: var(--ink);
		text-decoration: none;
		white-space: nowrap;
	}

	.row-actions .menu a:hover,
	.row-actions .menu a:focus-visible {
		background: var(--hover);
	}

	.row-actions .menu .danger {
		margin-top: 0.35rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--rule);
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.75rem;
		margin-top: 1.25rem;
	}

	/* a label that wraps on a phone keeps both buttons' text centred */
	.actions > * {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		text-align: center;
	}

	/* right before the date; the space goes between it and the title */
	.editing {
		display: inline-flex;
		flex: none;
		gap: 2px;
		margin-left: auto;
	}

	/* Feature 032: a column between the title and the date */
	.badges {
		display: flex;
		flex: none;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.35rem;
		max-width: 13rem;
		margin-left: auto;
	}

	.badges + .editing {
		margin-left: 0;
	}

	.filter {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin: 1.1rem 0 0.8rem;
	}

	.filter a {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 2.25rem;
		padding: 0 0.6rem;
		color: var(--ink);
		font-size: 0.8rem;
	}

	.filter a[aria-current='page'] {
		background: var(--ink);
		color: var(--paper);
		text-decoration: none;
	}

	/* outside the link's underline */
	.count {
		display: inline-block;
		opacity: 0.7;
		font-variant-numeric: tabular-nums;
	}

	:global([data-theme='soft']) .filter a {
		border-radius: 999px;
		text-decoration: none;
	}

	:global([data-theme='soft']) .filter a[aria-current='page'] {
		background: var(--soft);
		color: var(--ink);
		font-weight: 600;
	}

	/* phones: the badges, faces and date go under the title */
	@media (max-width: 40rem) {
		li.marked {
			flex-wrap: wrap;
			row-gap: 0.5rem;
		}

		li.marked .title {
			flex-basis: 100%;
		}

		li.marked .badges {
			justify-content: flex-start;
			max-width: none;
			margin-left: 0;
		}

		li.marked .badges.thumbed {
			margin-left: 3.6rem;
		}

		li.marked .editing {
			margin-left: auto;
		}

		li.marked time {
			margin-left: auto;
		}

		li.marked .editing + time {
			margin-left: 0;
		}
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
		min-width: 0;
	}

	.thumb {
		width: 2.75rem;
		height: 2.75rem;
		object-fit: cover;
		border: 1px solid var(--rule);
		background: var(--hover);
	}

	/* the date sits right before the menu, with or without badges or faces before it */
	time {
		margin-left: auto;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.badges + time,
	.editing + time {
		margin-left: 0;
	}

	.empty {
		font-style: italic;
	}
</style>
