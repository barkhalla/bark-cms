<script lang="ts">
	import { resolve } from '$app/paths';
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import CollectionMenu from '#lib/components/CollectionMenu.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Bark CMS</title>
</svelte:head>

<div class="shell">
	<header>
		<a class="brand" href={resolve('/')} aria-label="Bark CMS, all collections"><Logo /></a>
		<nav aria-label="Collections">
			<!-- Always the menu, however many collections (feature 006, FR-501 as amended) -->
			{#if data.collections.length > 0}
				<CollectionMenu collections={data.collections} />
			{/if}
		</nav>
		{#if data.media}
			<a
				class="settings"
				href={resolve('/media')}
				aria-current={page.url.pathname.startsWith(resolve('/media')) ? 'page' : undefined}>Media</a
			>
		{/if}
		{#if data.user?.role === 'admin'}
			<a
				class="settings"
				href={resolve('/settings')}
				aria-current={page.url.pathname.startsWith(resolve('/settings')) ? 'page' : undefined}>Settings</a
			>
		{/if}
		{#if data.user && !data.user.local}
			<form method="POST" action={resolve('/auth/signout')} class="who">
				<span class="muted">{data.user.name} · {data.user.role === 'admin' ? 'Admin' : 'Editor'}</span>
				<button type="submit" class="link">Sign out</button>
			</form>
		{/if}
	</header>

	<main>
		{#if data.configError && page.url.pathname !== resolve('/settings/raw')}
			<h1>Configuration problem</h1>
			<p class="notice" role="alert">{data.configError}</p>
			<p class="muted">
				Fix <code>bark.config.yml</code> in your editor, or <a href={resolve('/settings/raw')}>edit it here as text</a>.
			</p>
		{:else}
			{@render children()}
		{/if}
	</main>
</div>

<style>
	.shell {
		max-width: var(--measure);
		margin: 0 auto;
		padding: 2.5rem 1.5rem 6rem;
	}

	header {
		display: flex;
		align-items: baseline;
		gap: 2rem;
		flex-wrap: wrap;
		padding-bottom: 1rem;
		margin-bottom: 3.5rem;
		border-bottom: 1px solid var(--rule);
	}

	/* Phones (feature 013): logo with Media and Settings on top, the collection
	   menu across the next row, the signed-in line under it. */
	@media (max-width: 40rem) {
		header {
			display: grid;
			grid-template-columns: 1fr auto auto;
			align-items: center;
			gap: 1rem 1.25rem;
			margin-bottom: 2.5rem;
		}

		nav,
		.who {
			grid-column: 1 / -1;
		}

		nav {
			grid-row: 2;
		}

		.who {
			flex-wrap: wrap;
			gap: 0.25rem 0.75rem;
		}
	}

	.who {
		display: flex;
		gap: 0.75rem;
		align-items: baseline;
		font-size: 0.9rem;
	}

	.who .link {
		background: none;
		border: 0;
		padding: 0;
		color: var(--ink);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.brand {
		display: inline-flex;
		text-decoration: none;
	}

	nav {
		display: flex;
		gap: 1.5rem;
	}

	nav {
		flex: 1;
	}

	nav a,
	.settings {
		text-decoration: none;
		white-space: nowrap;
	}

	nav a:hover,
	nav a[aria-current='page'],
	.settings:hover,
	.settings[aria-current='page'] {
		text-decoration: underline;
	}
</style>
