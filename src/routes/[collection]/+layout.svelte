<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Avatar from '#lib/components/Avatar.svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { LayoutProps } from './$types';

	const { t } = ui();

	// Feature 017: Panes. From 64rem up the entries stand in their own column;
	// below that this layout adds nothing and the pages look as in the Sidebar
	// layout (FR-1703). Only CSS decides, so it works without JavaScript.
	let { data, children }: LayoutProps = $props();

	let filter = $state('');
	const entries = $derived.by(() => {
		const all = data.pane?.entries ?? [];
		const q = filter.trim().toLowerCase();
		return q ? all.filter((e) => (e.title ?? e.slug).toLowerCase().includes(q)) : all;
	});
	const onList = $derived(page.route.id === '/[collection]');
</script>

{#if data.pane}
	{@const pane = data.pane}
	<div class="panes" data-panes>
		<section class="pane" data-entries-pane aria-labelledby="pane-title">
			<div class="pane-head">
				<!-- Feature 058: on the list the pane's title is the page's heading; beside an entry, the entry's is -->
				<svelte:element this={onList ? 'h1' : 'h2'} id="pane-title">{pane.label}</svelte:element>
				<a class="new" href={resolve('/[collection]/new', { collection: pane.name })} aria-label={t('list.newOf', { collection: pane.label })} title={t('list.new')}>
					<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
				</a>
			</div>
			<div class="pane-filter needs-js">
				<label class="visually-hidden" for="pane-filter">{t('list.search', { collection: pane.label })}</label>
				<input id="pane-filter" type="search" placeholder={t('list.search', { collection: pane.label })} bind:value={filter} autocomplete="off" />
			</div>
			<ul data-pane-entries>
				{#each entries as entry (entry.slug)}
					<li>
						{#if entry.error}
							<span class="unreadable">{entry.slug} <span class="muted">— {t('list.unreadable')}</span></span>
						{:else}
							<a
								href={resolve('/[collection]/[slug]', { collection: pane.name, slug: entry.slug })}
								aria-current={page.params.slug === entry.slug ? 'page' : undefined}
								class:busy={pane.editing[entry.slug]}
							>
								<span class="title">{entry.title}</span>
								{#if entry.badges}
									<!-- Feature 032: the badges and the date on one line, as on a phone -->
									<span class="tags">
										<span class="badges" data-badges>{#each entry.badges as b (b.key)}<span class="badge">{b.text}</span>{/each}</span>
										{#if entry.date}<time datetime={entry.date}>{entry.date.replace("T", " ").slice(0, 16)}</time>{/if}
									</span>
								{:else if entry.date}<time datetime={entry.date}>{entry.date.replace("T", " ").slice(0, 16)}</time>{/if}
								{#if pane.editing[entry.slug]}
									<span class="editing" data-editing>
										{#each pane.editing[entry.slug] as person (person.login)}<Avatar name={person.name} avatar={person.avatar} size={20} label={t('presence.isEditing', { name: person.name })} />{/each}
									</span>
								{/if}
							</a>
						{/if}
					</li>
				{:else}
					<li class="none">{filter ? t('list.noMatch', { filter }) : t('list.empty')}</li>
				{/each}
			</ul>
		</section>

		<div class="pane-main">
			{#if onList}
				<div class="choose">
					<p>{t('list.chooseBefore')}<a href={resolve('/[collection]/new', { collection: pane.name })}>{t('list.chooseLink')}</a>{t('list.chooseAfter')}</p>
				</div>
				<div class="list-narrow">{@render children()}</div>
			{:else}
				{@render children()}
			{/if}
		</div>
	</div>
{:else}
	{@render children()}
{/if}

<style>
	/* Feature 018: at the right of the entry, the title keeps clear of it */
	.editing {
		position: absolute;
		top: 50%;
		right: 0.5rem;
		display: inline-flex;
		gap: 2px;
		translate: 0 -50%;
	}

	li a.busy {
		position: relative;
		padding-right: 2.25rem;
	}

	/* below 64rem: as if this layout were not there */
	.panes,
	.pane-main {
		display: contents;
	}

	.pane,
	.choose {
		display: none;
	}

	@media (min-width: 64rem) {
		.panes {
			display: grid;
			grid-template-columns: 15rem minmax(0, 1fr);
			min-height: 100vh;
		}

		.pane {
			position: sticky;
			top: 0;
			height: 100vh;
			box-sizing: border-box;
			display: flex;
			flex-direction: column;
			border-right: 1px solid var(--soft);
		}

		.pane-main {
			display: block;
			min-width: 0;
			padding: 0 var(--gutter) 5rem;
		}

		.list-narrow {
			display: none;
		}

		.choose {
			display: grid;
			place-items: center;
			min-height: 60vh;
			color: var(--muted);
			text-align: center;
		}
	}

	.pane-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		min-height: 4.25rem;
		box-sizing: border-box;
		padding: 0.6rem 1rem;
		border-bottom: 1px solid var(--soft);
	}

	.pane-head :is(h1, h2) {
		margin: 0;
		font-size: 1.05rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.new {
		display: grid;
		place-items: center;
		flex: none;
		width: 2.2rem;
		height: 2.2rem;
		border-radius: var(--radius);
		background: var(--ink);
		color: var(--paper);
	}

	.new svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}

	.pane-filter {
		padding: 0.75rem 1rem 0.25rem;
		font-size: 0.85rem;
	}

	ul {
		flex: 1;
		overflow-y: auto;
		list-style: none;
		margin: 0;
		padding: 0.5rem 0.5rem 2rem;
	}

	li a,
	.unreadable,
	.none {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		padding: 0.55rem 0.5rem;
		border-radius: var(--radius);
		font-family: var(--font-ui);
		font-size: var(--ui-size);
		line-height: 1.35;
	}

	li a {
		color: var(--ink);
		text-decoration: none;
	}

	li a:hover {
		background: var(--hover);
	}

	li a[aria-current='page'] {
		background: var(--accent);
		color: var(--accent-ink);
		box-shadow: var(--accent-shadow);
	}

	/* Soft: the highlight is the search field's box (same edges, same text inset) */
	:global(html[data-theme='soft']) ul {
		padding-inline: 1rem;
	}

	:global(html[data-theme='soft']) li a {
		margin: 2px 0;
		padding-inline: 0.75rem;
		border: 1px solid transparent;
	}

	:global(html[data-theme='soft']) li a[aria-current='page'] {
		border-color: var(--rule);
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
	}

	time {
		font-size: 0.75rem;
		opacity: 0.7;
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.5rem;
		margin-top: 0.15rem;
	}

	.badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
	}

	.none,
	.unreadable {
		color: var(--muted);
	}

	@media (scripting: none) {
		.needs-js {
			display: none;
		}
	}
</style>
