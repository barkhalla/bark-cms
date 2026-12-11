<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { recents, type Recent } from '#lib/recent.ts';
	import { ago } from '#lib/ui/ago.ts';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	// Feature 030: the first page is a welcome, what needs doing, and where you left off.
	// The collections stay at the bottom; the sidebar lists them too.

	const i = ui();
	const t = i.t;

	let { data }: PageProps = $props();

	const page = (collection: string, slug: string) => resolve('/[collection]/[slug]', { collection, slug });
	const names = (people: string[]) => new Intl.ListFormat(i.lang, { type: 'conjunction' }).format(people);

	// a first name in the hosted CMS; locally there is no one to name
	const hello = $derived(data.user && !data.user.local && data.user.name ? t('home.hello', { name: data.user.name.split(' ')[0] }) : t('home.welcome'));

	// Feature 024's gaps, from the sidebar's data, and feature 018's other editors
	const todo = $derived([
		...data.collections.flatMap((c) =>
			(c.pages ?? []).flatMap((p) =>
				p.missing.map((m) => ({
					key: `missing:${c.name}/${p.name}/${m.code}`,
					text: t('home.missing', { page: p.label, n: m.n, language: m.label }),
					href: `${page(c.name, p.name)}?lang=${m.code}&missing=1`,
					action: t('home.fill')
				}))
			)
		),
		...data.editing.map((e) => ({
			key: `editing:${e.collection}/${e.slug}`,
			text: t('home.editing', { names: names(e.names), page: e.label, n: e.names.length }),
			href: page(e.collection, e.slug),
			action: t('home.open')
		}))
	]);

	// Without JavaScript, or on a first visit: the first page of the first collection
	const start = $derived.by(() => {
		const first = data.overview[0];
		if (!first) return null;
		const p = first.pages?.[0];
		return p ? { href: page(first.name, p.name), label: p.label } : { href: resolve('/[collection]', { collection: first.name }), label: first.label };
	});

	let recent = $state<Recent[]>([]);
	onMount(() => (recent = recents().slice(0, 3)));
</script>

<header class="hello">
	<h1>{hello}</h1>
	{#if data.last}
		<p class="lead">{t('home.lastSaved', { name: data.last.name, ago: ago(data.last.date, i.lang) })}</p>
	{/if}
</header>

{#if todo.length}
	<section class="todo" aria-labelledby="todo">
		<h2 id="todo" class="caption">{t('home.todo')}</h2>
		<ul>
			{#each todo as item (item.key)}
				<li>
					<span>{item.text}</span>
					<a class="button quiet" href={item.href}>{item.action}</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if recent[0] || start || data.site}
	<div class="actions">
		{#if recent[0]}
			<a class="button" href={recent[0].href}>{t('home.continue', { page: recent[0].label })}</a>
		{:else if start}
			<a class="button" href={start.href}>{t('home.start', { page: start.label })}</a>
		{/if}
		{#if data.site}
			<a class="button quiet" href={data.site} target="_blank" rel="external noopener">{t('home.viewSite')} ↗<span class="visually-hidden"> ({t('home.newTab')})</span></a>
		{/if}
	</div>
{/if}

{#if recent.length}
	<section aria-labelledby="recent">
		<h2 id="recent" class="caption">{t('home.recent')}</h2>
		<ul class="list">
			{#each recent as r (r.href)}
				<li>
					<a href={r.href}>{r.label}</a>
					<span class="muted">{r.collection} · {ago(r.at, i.lang)}</span>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<section aria-labelledby="everything">
	<h2 id="everything" class="caption">{t('home.everything')}</h2>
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
</section>

<style>
	.hello h1 {
		margin-bottom: 0.4rem;
	}

	.lead {
		margin: 0;
		color: var(--muted);
		font-style: italic;
	}

	section {
		margin-top: 2.5rem;
	}

	h2.caption {
		margin: 0 0 0.6rem;
		font-size: 0.75rem;
		font-weight: normal;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.todo ul {
		list-style: none;
		padding: 0;
		margin: 0;
		border-top: 1px solid var(--ink);
		border-bottom: 1px solid var(--ink);
	}

	.todo li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1rem;
		padding: 0.75rem 0;
	}

	.todo li + li {
		border-top: 1px solid var(--rule);
	}

	.todo .button {
		padding: 0.3rem 1rem;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 2rem;
	}

	.actions .button {
		min-height: 2.5rem;
		display: inline-flex;
		align-items: center;
	}

	.list {
		list-style: none;
		padding: 0;
		margin: 0;
		border-top: 1px solid var(--rule);
	}

	.list li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.25rem 1rem;
		padding: 0.8rem 0;
		border-bottom: 1px solid var(--rule);
	}

	.list a {
		font-size: 1.15rem;
	}
</style>
