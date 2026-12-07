<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	interface Props {
		collections: { name: string; label: string }[];
	}

	let { collections }: Props = $props();
	let details: HTMLDetailsElement | undefined = $state();

	// Only inside a collection's own pages, not in Settings → /settings/[collection]
	const current = $derived(
		page.route.id?.startsWith('/[collection]')
			? collections.find((c) => c.name === page.params.collection)
			: undefined
	);

	// <details> opens and closes without JavaScript (FR-503). With JS we add
	// what people expect from a menu: Escape and a click outside close it.
	$effect(() => {
		const close = (focus = false) => {
			if (!details?.open) return;
			details.open = false;
			if (focus) details.querySelector('summary')?.focus();
		};
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(true);
		const onClick = (e: MouseEvent) => {
			if (details && !details.contains(e.target as Node)) close();
		};
		document.addEventListener('keydown', onKey);
		document.addEventListener('click', onClick);
		return () => {
			document.removeEventListener('keydown', onKey);
			document.removeEventListener('click', onClick);
		};
	});

	afterNavigate(() => {
		if (details) details.open = false;
	});
</script>

<details class="menu" data-collection-menu bind:this={details}>
	<summary>
		<span class="current">{current?.label ?? 'Collections'}</span>
		<span class="chevron" aria-hidden="true"></span>
	</summary>
	<ul>
		{#each collections as collection (collection.name)}
			<li>
				<a
					href={resolve('/[collection]', { collection: collection.name })}
					aria-current={collection.name === current?.name ? 'page' : undefined}
				>
					{collection.label}
				</a>
			</li>
		{/each}
		<li class="all">
			<a href={resolve('/')}>All collections</a>
		</li>
	</ul>
</details>

<style>
	.menu {
		position: relative;
	}

	/* The closed menu looks like a select: label + chevron in a thin frame */
	summary {
		display: inline-flex;
		align-items: center;
		justify-content: space-between;
		gap: 1.25rem;
		min-width: 11rem;
		max-width: 16rem;
		padding: 0.3rem 0.75rem;
		border: 1px solid var(--ink);
		cursor: pointer;
		list-style: none;
		user-select: none;
	}

	@media (max-width: 30rem) {
		summary {
			min-width: 0;
			max-width: 10rem;
			gap: 0.75rem;
		}
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:hover,
	.menu[open] summary {
		background: var(--ink);
		color: var(--paper);
	}

	.current {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.chevron {
		flex: none;
		width: 0.45rem;
		height: 0.45rem;
		border-right: 1.5px solid currentColor;
		border-bottom: 1.5px solid currentColor;
		transform: translateY(-0.15rem) rotate(45deg);
		transition: transform 0.15s ease;
	}

	.menu[open] .chevron {
		transform: translateY(0.1rem) rotate(225deg);
	}

	/* The open list: a white panel under the control */
	ul {
		position: absolute;
		z-index: 10;
		top: calc(100% + 0.35rem);
		left: 0;
		min-width: 100%;
		max-width: calc(100vw - 3rem);
		max-height: 60vh;
		overflow-y: auto;
		margin: 0;
		padding: 0.35rem 0;
		list-style: none;
		background: var(--paper);
		border: 1px solid var(--ink);
		box-shadow: 4px 4px 0 var(--ink);
	}

	li a {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.4rem 0.9rem;
		white-space: nowrap;
		text-decoration: none;
	}

	/* a small square marks the current collection */
	li a::before {
		content: '';
		flex: none;
		width: 0.4rem;
		height: 0.4rem;
	}

	li a[aria-current='page']::before {
		background: currentColor;
	}

	li a[aria-current='page'] {
		font-weight: 600;
	}

	li a:hover,
	li a:focus-visible {
		background: var(--ink);
		color: var(--paper);
		outline: none;
	}

	.all {
		margin-top: 0.35rem;
		padding-top: 0.35rem;
		border-top: 1px solid var(--ink);
	}

	.all a {
		font-style: italic;
	}
</style>
