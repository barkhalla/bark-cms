<script lang="ts">
	import { goTo } from '#lib/limits.ts';
	import { ui } from '#lib/ui/context.ts';

	const { t } = ui();

	// Feature 055 (option D): what keeps the entry from being saved, each a link
	// to its field. Above the form after Save, with the focus on it, so a screen
	// reader reads it at once. The server answers with the same box.
	interface Props {
		items: { id: string; text: string }[];
		box?: HTMLElement;
	}

	let { items, box = $bindable() }: Props = $props();
</script>

<section class="problems" data-problems tabindex="-1" aria-labelledby="problems-title" bind:this={box}>
	<h2 id="problems-title">{t('problems.title', { n: items.length })}</h2>
	<p>{t('problems.lead')}</p>
	<ul>
		{#each items as item (item.id)}
			<li><a href="#{item.id}" onclick={(e) => goTo(e, item.id)}>{item.text}</a></li>
		{/each}
	</ul>
</section>

<style>
	.problems {
		margin: 0 0 2rem;
		padding: 1rem 1.25rem 1.1rem;
		border: 2px solid var(--error);
		border-radius: var(--radius);
		background: var(--paper);
	}

	.problems:focus {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
	}

	h2 {
		margin: 0 0 0.35rem;
		font-size: 1.1rem;
		font-weight: 600;
	}

	p {
		margin: 0 0 0.6rem;
		color: var(--muted);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 0.35rem;
	}

	a {
		color: var(--error);
	}
</style>
