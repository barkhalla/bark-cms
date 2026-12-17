<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { tick } from 'svelte';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import Logo from '#lib/components/Logo.svelte';
	import Version from '#lib/components/Version.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import { SETTINGS_MENU } from '#lib/settings-menu.ts';
	import { setUi } from '#lib/ui/context.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// Feature 029: the interface language, for every component below
	const { t } = setUi(() => data.lang);

	// Feature 014. Without JavaScript the sidebar is plain links (FR-1406). What
	// needs JavaScript (the filter, the folding menu) is hidden by CSS with
	// `@media (scripting: none)`, so nothing jumps while the page hydrates.
	let menuOpen = $state(false);
	let filter = $state('');

	const shown = $derived(
		filter.trim()
			? data.collections.filter((c) =>
					[c.label, ...(c.pages ?? []).map((p) => p.label)].some((l) => l.toLowerCase().includes(filter.trim().toLowerCase()))
				)
			: data.collections
	);
	const current = $derived(page.route.id?.startsWith('/[collection]') ? page.params.collection : undefined);
	// Feature 022: the single page that is open
	const currentPage = $derived(page.route.id === '/[collection]/[slug]' ? page.params.slug : undefined);
	const here = (path: string) => page.url.pathname.startsWith(path);
	// Feature 020: in Settings the sidebar is the settings menu
	const inSettings = $derived(page.route.id?.startsWith('/settings') ?? false);
	// Going into Settings the menu slides in from the right; back to content, from the left.
	// Only an entrance (no exit), so the two menus never stack; none for reduced motion.
	const slide = (node: Element, { from }: { from: number }) =>
		fly(node, {
			x: from,
			duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220,
			easing: cubicOut,
			opacity: 0
		});

	// Feature 016: while the next page loads, say so. Opening a collection gets
	// placeholder rows in the shape of entries; anything else just the line.
	const panes = $derived(data.look.layout === 'panes');
	// in Panes the list stays in its pane while the next page loads: only the line then
	// Feature 034: not when only the list's filter changes; its rows move instead
	const loadingList = $derived(
		!panes && navigating.to?.route.id === '/[collection]' && navigating.from?.params?.collection !== navigating.to?.params?.collection
	);
	const loadingLabel = $derived(
		loadingList ? (data.collections.find((c) => c.name === navigating.to?.params?.collection)?.label ?? '') : ''
	);

	afterNavigate(() => {
		menuOpen = false;
	});

	// Feature 058: the page's own title, most specific first; the route announcer reads it after each move
	const title = $derived.by(() => {
		const id = page.route.id ?? '';
		const d = page.data as { entry?: { title?: string }; collection?: { label?: string } };
		const label = (name?: string) => data.collections.find((c) => c.name === name)?.label;
		const parts: (string | undefined)[] = [];
		if (page.error) parts.push(page.error.message);
		else if (id === '/[collection]/[slug]') parts.push(d.entry?.title, d.collection?.label ?? label(page.params.collection));
		else if (id === '/[collection]/new') parts.push(t('list.new'), d.collection?.label ?? label(page.params.collection));
		else if (id === '/[collection]') parts.push(label(page.params.collection));
		else if (id === '/media') parts.push(t('nav.media'));
		else if (id === '/auth/signin') parts.push(t('signin.title'));
		else if (id.startsWith('/settings')) {
			const sub = id.split('/')[2];
			const item = SETTINGS_MENU.flatMap((g) => g.pages).find((p) => p.page === sub);
			if (id === '/settings/collections/[collection]') parts.push(d.collection?.label);
			if (item) parts.push(t(item.label));
			parts.push(t('nav.settings'));
		}
		return [...parts.filter(Boolean), 'Bark'].join(' – ');
	});

	// Feature 058: the phone menu takes the focus, the page behind is inert, and closing gives the focus back
	let closeButton: HTMLButtonElement | undefined = $state();
	async function openMenu() {
		menuOpen = true;
		await tick();
		closeButton?.focus();
	}
	async function closeMenu() {
		menuOpen = false;
		await tick(); // the top bar stops being inert first
		document.getElementById('bark-menu-button')?.focus();
	}

	// Feature 058: how many collections the filter shows, said politely
	const filterStatus = $derived(
		!filter.trim() ? '' : shown.length ? t('nav.collectionsShown', { n: shown.length }) : t('nav.noMatch', { filter: filter.trim() })
	);

	// Feature 015: the server wrote the look on <html>; keep it right after a save without reload
	$effect(() => {
		document.documentElement.dataset.theme = data.look.theme;
		document.documentElement.dataset.appearance = data.look.appearance;
	});

	function onKey(e: KeyboardEvent) {
		if (e.key === 'Escape' && menuOpen) closeMenu();
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{title}</title>
</svelte:head>

<svelte:window onkeydown={onKey} />

{#if !data.user && (page.route.id === '/auth/signin' || page.route.id === '/auth/setup')}
	<!-- Feature 021: the sign-in page draws its own full-screen layout; so does the first-run screen (054) -->
	{@render children()}
{:else if !data.user}
	<!-- Nothing to navigate to yet -->
	<div class="alone">
		<a class="skip" href="#main">{t('nav.skip')}</a>
		<a class="brand" href={resolve('/')} aria-label="Bark CMS"><Logo size={26} /></a>
		<main id="main" tabindex="-1">{@render children()}</main>
	</div>
{:else}
	<a class="skip" href="#main">{t('nav.skip')}</a>
	<div class="shell" class:open={menuOpen} class:panes>
		{#if panes}
			<!-- Feature 017: the rail, shown only where Panes applies (from 64rem); below it the sidebar has the same links -->
			<nav class="rail" data-rail aria-label="Bark">
				<a class="rail-brand" href={resolve('/')} aria-label={t('nav.home')}><Logo size={22} /></a>
				{#if data.media}
					<a href={resolve('/media')} aria-current={here(resolve('/media')) ? 'page' : undefined}>
						<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></svg>
						<span class="visually-hidden">{t('nav.media')}</span>
					</a>
				{/if}
				{#if data.user.role === 'admin'}
					<a href={resolve('/settings')} aria-current={here(resolve('/settings')) ? 'page' : undefined}>
						<!-- a gear: the sun it replaced read as "switch the theme" -->
						<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></svg>
						<span class="visually-hidden">{t('nav.settings')}</span>
					</a>
				{/if}
				{#if !data.user.local}
					<!-- The account menu: a native popover, so it opens without JavaScript too -->
					<button
						type="button"
						class="avatar rail-who"
						popovertarget="bark-account"
						aria-label={data.update ? t('account.labelUpdate', { name: data.user.name }) : t('account.label', { name: data.user.name })}
					>
						<Avatar name={data.user.name} avatar={data.user.avatar} size={38} />
						{#if data.update}<span class="update-dot" data-update-dot aria-hidden="true"></span>{/if}
					</button>
					<div id="bark-account" class="account" popover data-account-menu>
						<p class="account-name">{data.user.name}</p>
						<p class="muted">@{data.user.login}</p>
						<p class="account-role">
							{data.user.role === 'admin' ? t('role.admin') : t('role.editor')}{#if data.user.repo}<span class="muted">{' · '}{data.user.repo}</span>{/if}
						</p>
						<form method="POST" action={resolve('/auth/signout')}>
							<button type="submit" class="signout">{data.user.demo ? t('demo.leave') : t('account.signOut')}</button>
						</form>
						<div class="account-version"><Version update={data.update} inline /></div>
					</div>
				{/if}
			</nav>
		{/if}
		<header class="topbar" inert={menuOpen}>
				<button
					type="button"
					id="bark-menu-button"
					class="menu-button"
					aria-expanded={menuOpen}
					aria-controls="bark-sidebar"
					onclick={() => (menuOpen ? closeMenu() : openMenu())}
				>
					<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
					{t('nav.menu')}
				</button>
			<a class="brand" href={resolve('/')} aria-label={t('nav.home')}><Logo size={22} /></a>
		</header>

		{#if menuOpen}
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
			<div class="scrim" aria-hidden="true" onclick={closeMenu}></div>
		{/if}

		<aside id="bark-sidebar" class="sidebar" data-sidebar>
			<div class="sidebar-head">
				<a class="brand" href={resolve('/')} aria-label={t('nav.home')}><Logo size={26} /></a>
				<button bind:this={closeButton} type="button" class="close" aria-label={t('nav.closeMenu')} onclick={closeMenu}>
					<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
				</button>
			</div>

			{#if inSettings}
				<nav aria-label={t('nav.settings')} class="group grow settings-menu" data-settings-menu in:slide={{ from: 24 }}>
					<a class="back" href={resolve('/')}><span aria-hidden="true">←</span> {t('nav.backToContent')}</a>
					{#each SETTINGS_MENU as group (group.group)}
						<p class="caption">{t(group.group)}</p>
						<ul class="links">
							{#each group.pages as p (p.page)}
								{@const href = resolve(`/settings/${p.page}`)}
								<li><a {href} aria-current={here(href) ? 'page' : undefined}>{t(p.label)}</a></li>
							{/each}
						</ul>
					{/each}
				</nav>
			{:else if data.collections.length > 0}
				<nav aria-label={t('nav.collections')} class="group grow" in:slide={{ from: -24 }}>
					<p class="caption">{t('nav.content')}</p>
					<div class="filter needs-js">
						<label class="visually-hidden" for="bark-filter">{t('nav.find')}</label>
						<input id="bark-filter" type="search" placeholder={t('nav.find')} bind:value={filter} autocomplete="off" />
						<p class="visually-hidden" role="status">{filterStatus}</p>
					</div>
					<ul class="collections" data-collections>
						{#each shown as collection (collection.name)}
							{#if collection.pages}
								<!-- Feature 022: single pages, under their collection's name -->
								<li class="pages">
									<span class="pages-label">{collection.label}</span>
									<ul>
										{#each collection.pages as p (p.name)}
											<li>
												<a
													href={resolve('/[collection]/[slug]', { collection: collection.name, slug: p.name })}
													aria-current={collection.name === current && p.name === currentPage ? 'page' : undefined}
													>{p.label}{#each p.missing as m (m.code)}<span class="gaps" aria-hidden="true">{m.code} {m.n}</span
														><span class="visually-hidden">{t('nav.missingIn', { n: m.n, language: m.label })}</span>{/each}</a
												>
											</li>
										{/each}
									</ul>
								</li>
							{:else}
								<li>
									<a
										href={resolve('/[collection]', { collection: collection.name })}
										aria-current={collection.name === current ? 'page' : undefined}
										>{collection.label}{#each collection.missing ?? [] as m (m.code)}<span class="gaps" aria-hidden="true">{m.code} {m.n}</span
											><span class="visually-hidden">{t('nav.missingIn', { n: m.n, language: m.label })}</span>{/each}</a
									>
								</li>
							{/if}
						{:else}
							<li class="none">{t('nav.noMatch', { filter })}</li>
						{/each}
					</ul>
				</nav>
			{/if}

			{#if !inSettings && (data.media || data.user.role === 'admin')}
				<nav aria-label={t('nav.site')} class="group" in:slide={{ from: -24 }}>
					<p class="caption">{t('nav.site')}</p>
					<ul class="links">
						{#if data.media}
							<li><a href={resolve('/media')} aria-current={here(resolve('/media')) ? 'page' : undefined}>{t('nav.media')}</a></li>
						{/if}
						{#if data.user.role === 'admin'}
							<li>
								<a href={resolve('/settings')} aria-current={here(resolve('/settings')) ? 'page' : undefined}>{t('nav.settings')}</a>
							</li>
						{/if}
					</ul>
				</nav>
			{/if}

			<!-- With bark dev there is no account, and the version line sits here alone -->
			<div class="who" class:local={data.user.local}>
				{#if !data.user.local}
					<form method="POST" action={resolve('/auth/signout')}>
						<p>
							{data.user.name}
							<span class="muted">{data.user.role === 'admin' ? t('role.admin') : t('role.editor')}</span>
						</p>
						<button type="submit" class="link">{data.user.demo ? t('demo.leave') : t('account.signOut')}</button>
					</form>
				{/if}
				<Version update={data.update} />
			</div>
		</aside>

		<main id="main" tabindex="-1" inert={menuOpen}>
			{#if navigating.to}<div class="loading-line" data-loading-line aria-hidden="true"><span></span></div>{/if}
			{#if data.user.demo}
				<!-- Feature 040: a visitor tries everything; nothing reaches the site -->
				<p class="demo-band" data-demo-band>
					<strong>{t('demo.title')}</strong> {t('demo.band')}
					<a href={resolve('/auth/signin')} data-sveltekit-reload>{t('demo.signIn')}</a>
				</p>
			{/if}
			<div class="content">
				{#if data.configError && page.url.pathname !== resolve('/settings/raw')}
					<h1>{t('config.problem')}</h1>
					<p class="notice" role="alert">{data.configError}</p>
					<p class="muted">
						{t('config.fixBefore')}<code>bark.config.yml</code>{t('config.fixMiddle')}<a href={resolve('/settings/raw')}>{t('config.fixLink')}</a>{t('config.fixAfter')}
					</p>
				{:else if loadingList}
					<div class="placeholder" data-placeholder-rows>
						<p class="visually-hidden" role="status">{t('loading', { what: loadingLabel })}</p>
						<h1>{loadingLabel}</h1>
						<ul aria-hidden="true">
							{#each [62, 48, 70, 55] as width, i (i)}
								<li><span style:width="{width}%"></span><span style:width="20%"></span></li>
							{/each}
						</ul>
					</div>
				{:else}
					{@render children()}
				{/if}
			</div>
		</main>
	</div>
{/if}

<style>
	.demo-band {
		margin: 0;
		padding: 0.55rem var(--gutter);
		background: var(--ink);
		color: var(--paper);
		font-family: var(--font-ui);
		font-size: 0.85rem;
		line-height: 1.45;
	}
	.demo-band a {
		color: inherit;
		margin-left: 0.35rem;
	}

	.alone {
		max-width: var(--measure);
		margin: 0 auto;
		padding: 2.5rem 1.5rem 6rem;
	}

	.alone .brand {
		display: inline-flex;
		margin-bottom: 3rem;
		text-decoration: none;
	}

	/* --- The frame: sidebar on the left, the page on the right ------------- */

	.shell {
		display: grid;
		grid-template-columns: var(--sidebar) minmax(0, 1fr);
		min-height: 100vh;
	}

	.topbar {
		display: none;
	}

	/* Feature 058: Skip to content, seen when the keyboard reaches it */
	.skip {
		position: absolute;
		z-index: 60;
		top: 0.75rem;
		left: 0.75rem;
		padding: 0.55rem 1rem;
		background: var(--ink);
		color: var(--paper);
		border-radius: var(--radius);
		font-family: var(--font-ui);
		text-decoration: none;
		transform: translateY(-300%);
	}

	.skip:focus {
		transform: none;
	}

	main:focus {
		outline: none;
	}

	.sidebar {
		position: sticky;
		top: 0;
		height: 100vh;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 1.75rem;
		padding: 1.75rem 1.25rem 1.5rem;
		border-right: 1px solid var(--rule);
		background: var(--sidebar-bg);
		overflow: hidden;
	}

	.brand {
		display: inline-flex;
		text-decoration: none;
		color: var(--ink);
	}

	.group {
		display: flex;
		flex-direction: column;
		min-height: 0;
	}

	/* the collections take the room that is left, and scroll in it (FR-1402) */
	.grow {
		flex: 0 1 auto;
	}

	.caption {
		margin: 0 0 0.4rem;
		font-family: var(--font-ui);
		font-size: 0.7rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.filter {
		margin-bottom: 0.5rem;
		font-size: 0.85rem;
	}

	.sidebar-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: none;
	}

	.close {
		display: none;
	}

	.group:not(.grow) {
		flex: none;
	}

	.collections,
	.links {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.collections {
		min-height: 0;
		overflow-y: auto;
		margin: 0 -0.5rem;
		padding: 0 0.5rem;
		overscroll-behavior: contain;
	}

	.links {
		margin: 0 -0.5rem;
		padding: 0 0.5rem;
	}

	.collections a,
	.links a {
		font-family: var(--font-ui);
		font-size: var(--ui-size);
		display: flex;
		align-items: center;
		min-height: 2.25rem; /* 40 px (FR-1407) */
		padding: 0.2rem 0.5rem;
		margin: 1px -0.5rem; /* the highlight reaches past the text by the list's own padding, so it is never clipped */
		border-radius: var(--radius);
		text-decoration: none;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}

	/* Feature 024: "DE 1", one missing text in German */
	.gaps {
		margin-left: auto;
		padding-left: 0.75rem;
		font-family: ui-monospace, Menlo, monospace;
		font-size: 0.75rem;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.gaps ~ .gaps {
		padding-left: 0.4rem;
	}

	/* Feature 022: a collection of single pages is a small heading over its pages */
	.pages-label {
		display: block;
		font-family: var(--font-ui);
		font-size: 0.7rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
		padding: 0.9rem 0 0.25rem;
	}

	.pages ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.pages + li:not(.pages) {
		margin-top: 0.6rem;
	}

	.collections a:hover,
	.links a:hover {
		background: var(--hover);
	}

	.collections a[aria-current='page'],
	.links a[aria-current='page'] {
		background: var(--accent);
		color: var(--accent-ink);
		box-shadow: var(--accent-shadow);
	}

	/* Soft: the search field is a box, so the highlight is the same box: its
	   edges on the field's edges, the text where the field's text starts */
	:global(html[data-theme='soft']) :is(.collections, .links) a {
		margin: 2px 0;
		padding-inline: 0.75rem;
		border: 1px solid transparent;
	}

	:global(html[data-theme='soft']) :is(.collections, .links) a[aria-current='page'] {
		border-color: var(--rule);
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
	}

	/* Feature 020: the settings menu */
	.settings-menu {
		overflow-y: auto;
		margin: 0 -0.5rem;
		padding: 0 0.5rem;
	}

	.settings-menu .back {
		margin-bottom: 1.25rem;
		font-family: var(--font-ui);
		font-size: var(--ui-size);
	}

	.settings-menu .links + .caption {
		margin-top: 1.25rem;
	}

	.none {
		font-size: 0.85rem;
		font-style: italic;
		color: var(--muted);
	}

	.who {
		margin-top: auto;
		padding-top: 1rem;
		border-top: 1px solid var(--soft);
		font-size: 0.85rem;
	}

	.who p {
		margin: 0 0 0.35rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.5rem;
	}

	.who form {
		margin-bottom: 0.6rem;
	}

	.who .link {
		background: none;
		border: 0;
		padding: 0;
		color: var(--ink);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	main {
		position: relative;
		min-width: 0;
	}

	/* Feature 016 */
	.loading-line {
		position: fixed;
		z-index: 40;
		top: 0;
		left: var(--sidebar);
		right: 0;
		height: 2px;
		overflow: hidden;
	}

	.loading-line span {
		display: block;
		width: 30%;
		height: 100%;
		background: var(--ink);
		animation: bark-run 1.2s ease-in-out infinite;
	}

	.placeholder ul {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--soft);
	}

	.placeholder li {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 1rem 0;
		border-bottom: 1px solid var(--soft);
	}

	.placeholder li span {
		display: block;
		height: 0.8rem;
		border-radius: min(var(--radius), 4px);
		background: var(--hover);
		animation: bark-pulse 1.4s ease-in-out infinite;
	}

	.placeholder li span + span {
		height: 0.6rem;
	}

	/* Feature 058: no loops for reduced motion; the line stands still, the rows stay grey */
	@media (prefers-reduced-motion: reduce) {
		.loading-line span,
		.placeholder li span {
			animation: none;
		}

		.loading-line span {
			width: 100%;
			opacity: 0.5;
		}
	}

	.content {
		box-sizing: border-box;
		max-width: var(--page);
		padding: 2rem var(--gutter) 5rem;
	}

	/* the editor uses the whole width (FR-1404) */
	.content:has(:global([data-editor])) {
		max-width: none;
		padding-top: 0;
	}

	.content:has(:global([data-bar])) {
		padding-top: 0;
	}

	.scrim {
		display: none;
	}

	/* --- Feature 017: Panes, from 64rem up (FR-1703) ------------------------ */

	.rail {
		display: none;
	}

	@media (min-width: 64rem) {
		.shell.panes {
			grid-template-columns: 3.5rem 11rem minmax(0, 1fr);
		}

		.panes .rail {
			position: sticky;
			top: 0;
			height: 100vh;
			box-sizing: border-box;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 0.35rem;
			padding: 1.25rem 0;
			border-right: 1px solid var(--soft);
			background: var(--sidebar-bg);
		}

		.rail a,
		.rail .avatar {
			display: grid;
			place-items: center;
			width: 2.4rem;
			height: 2.4rem;
			border-radius: var(--radius);
			color: var(--ink);
			text-decoration: none;
		}

		.rail .rail-brand {
			margin-bottom: 0.9rem;
			overflow: hidden;
		}

		/* the mark only: the word does not fit the rail */
		.rail-brand :global(.word) {
			display: none;
		}

		.rail a:hover {
			background: var(--hover);
		}

		.rail a[aria-current='page'] {
			background: var(--accent);
			color: var(--accent-ink);
			box-shadow: var(--accent-shadow);
		}

		.rail svg {
			fill: none;
			stroke: currentColor;
			stroke-width: 1.8;
			stroke-linecap: round;
			stroke-linejoin: round;
		}

		/* Feature 028: a newer Bark is out (admins only) */
		.update-dot {
			position: absolute;
			top: 0;
			right: 0;
			width: 0.65rem;
			height: 0.65rem;
			border-radius: 50%;
			background: var(--ink);
			border: 2px solid var(--sidebar-bg, var(--paper));
		}

		.rail-who {
			position: relative;
			margin-top: auto;
			cursor: pointer;
		}

		.rail .avatar:hover,
		.rail .avatar:focus-visible {
			background: var(--soft);
		}

		/* opens to the right of the rail, its bottom in line with the avatar's */
		.account {
			inset: auto auto 1.25rem 4rem;
			width: 16rem;
			margin: 0;
			padding: 1rem;
			border: 1px solid var(--rule);
			border-radius: var(--radius);
			background: var(--paper);
			color: var(--ink);
			box-shadow: 0 8px 24px rgb(0 0 0 / 0.14);
		}

		.account p {
			margin: 0;
			overflow-wrap: anywhere;
		}

		.account-name {
			font-weight: 600;
		}

		.account-version {
			margin: 0.5rem -0.5rem -0.35rem;
			padding: 0.6rem 0.5rem 0;
			border-top: 1px solid var(--soft);
		}

		.account-role {
			margin-top: 0.5rem !important;
			font-family: var(--font-ui);
			font-size: var(--ui-size);
		}

		.account form {
			margin: 0.85rem -0.5rem -0.5rem;
			padding-top: 0.5rem;
			border-top: 1px solid var(--soft);
		}

		/* a menu row, not a call to action */
		.account .signout {
			display: block;
			width: 100%;
			min-height: 0;
			padding: 0.45rem 0.5rem;
			border: 0;
			border-radius: var(--radius);
			background: none;
			color: var(--ink);
			box-shadow: none;
			font-family: var(--font-ui);
			font-size: var(--ui-size);
			text-align: left;
			cursor: pointer;
		}

		.account .signout:hover,
		.account .signout:focus-visible {
			background: var(--hover);
		}

		.rail .avatar {
			min-height: 0;
			padding: 0;
			border: 0;
			border-radius: 50%;
			background: var(--hover);
			font-weight: 600;
		}

		/* the sidebar is now only the collections */
		.panes .sidebar {
			padding-top: 1.5rem;
			padding-inline: 0.75rem;
			border-right-color: var(--soft);
		}

		.panes .sidebar-head,
		.panes .sidebar .group:not(.grow),
		.panes .who:not(.local) {
			display: none;
		}

		.content:has(:global([data-panes])) {
			max-width: none;
			padding: 0;
		}
	}

	/* --- Tablets and phones (FR-1406) -------------------------------------- */

	@media (max-width: 56rem) {
		.shell {
			display: block;
		}

		.loading-line {
			left: 0;
		}

		.sidebar-head {
			display: none;
		}

		.topbar {
			display: flex;
			align-items: center;
			gap: 0.75rem;
			min-height: 3.75rem;
			padding: 0.6rem var(--gutter);
			border-bottom: 1px solid var(--rule);
		}

		.menu-button {
			display: inline-flex;
			align-items: center;
			gap: 0.4rem;
			min-height: 2.5rem;
			margin-left: -0.6rem; /* the icon's lines start on the page's left edge */
			padding: 0 0.6rem 0 0.35rem;
			background: none;
			color: var(--ink);
			border: 0;
			font-family: var(--font-ui);
		}

		.menu-button svg,
		.close svg {
			fill: none;
			stroke: currentColor;
			stroke-width: 1.8;
		}

		/* Without JavaScript: the sidebar is a block above the page */
		.sidebar {
			position: static;
			height: auto;
			border-right: 0;
			border-bottom: 1px solid var(--rule);
			padding: 1.25rem var(--gutter);
		}

		.collections {
			max-height: 16rem;
		}

		.who {
			margin-top: 0;
		}

		/* With JavaScript: folded behind the Menu button, a drawer when open */
		.sidebar {
			display: var(--folded, flex);
		}

		.open .sidebar {
			display: flex;
			position: fixed;
			z-index: 30;
			top: 0;
			bottom: 0;
			left: 0;
			width: min(20rem, 88vw);
			height: auto;
			border-right: 1px solid var(--rule);
			border-bottom: 0;
			background: var(--paper);
			overflow: hidden;
		}

		.open .collections {
			max-height: none;
		}

		.open .who {
			margin-top: auto;
		}

		.open .sidebar-head {
			display: flex;
		}

		.open .close {
			display: grid;
			place-items: center;
			width: 2.75rem;
			height: 2.75rem;
			margin-right: -0.75rem;
			padding: 0;
			background: none;
			color: var(--ink);
			border: 0;
		}

		.scrim {
			display: block;
			position: fixed;
			z-index: 20;
			inset: 0;
			padding: 0;
			border: 0;
			background: var(--scrim);
			cursor: default;
		}

	}

	@media (max-width: 56rem) and (scripting: enabled) {
		.shell {
			--folded: none;
		}
	}

	@media (scripting: none) {
		.menu-button,
		.needs-js {
			display: none;
		}
	}
</style>
