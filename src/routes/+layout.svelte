<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Hugin</title>
</svelte:head>

<div class="shell">
	<header>
		<a class="brand" href="/">Hugin</a>
		<nav aria-label="Collections">
			{#each data.collections as collection (collection.name)}
				<a
					href="/{collection.name}"
					aria-current={page.params.collection === collection.name ? 'page' : undefined}
				>
					{collection.label}
				</a>
			{/each}
		</nav>
		<a class="settings" href="/settings" aria-current={page.url.pathname.startsWith('/settings') ? 'page' : undefined}>Settings</a>
	</header>

	<main>
		{#if data.configError && page.url.pathname !== '/settings/raw'}
			<h1>Configuration problem</h1>
			<p class="notice" role="alert">{data.configError}</p>
			<p class="muted">
				Fix <code>hugin.config.yml</code> in your editor, or <a href="/settings/raw">edit it here as text</a>.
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

	.brand {
		font-weight: 600;
		font-style: italic;
		font-size: 1.25rem;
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
	}

	nav a:hover,
	nav a[aria-current='page'],
	.settings:hover,
	.settings[aria-current='page'] {
		text-decoration: underline;
	}
</style>
