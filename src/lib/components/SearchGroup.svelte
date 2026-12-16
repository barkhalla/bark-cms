<script lang="ts">
	import type { ContentLang } from '#lib/direction.ts';
	import { onMount } from 'svelte';
	import type { Field } from '#lib/server/cms/config.ts';
	import type { Values } from '#lib/structures.ts';
	import { ui } from '#lib/ui/context.ts';
	import Fields, { type FormContext } from './Fields.svelte';

	const { t } = ui();

	// Feature 035: a group shown as a search result, from its `title` and `description`
	interface Props {
		field: Field;
		name: string;
		values: Values;
		ctx: FormContext;
		content?: ContentLang;
		describedby: string | undefined;
	}

	let { field, name, values, ctx, describedby, content = { dir: 'auto' } }: Props = $props();

	const has = (key: string) => !!field.fields?.some((f) => f.name === key);
	/** what search engines show before cutting; feature 055: the field's own max_length when it has one */
	const limitOf = (key: string, fallback: number) => field.fields?.find((f) => f.name === key)?.maxLength ?? fallback;
	const MAX = $derived({ title: limitOf('title', 60), description: limitOf('description', 160) });
	const text = (v: unknown) => (v == null ? '' : String(v));

	let box: HTMLDetailsElement | undefined = $state();
	// svelte-ignore state_referenced_locally
	let title = $state(text(values.title));
	// svelte-ignore state_referenced_locally
	let description = $state(text(values.description));
	let entryTitle = $state('');

	const shownTitle = $derived(title.trim() || entryTitle.trim());
	const cut = (s: string, max: number) => {
		if (s.length <= max) return s;
		const part = s.slice(0, max + 1);
		const space = part.lastIndexOf(' ');
		return `${(space > max / 2 ? part.slice(0, space) : s.slice(0, max)).trimEnd()} …`;
	};
	const over = (s: string, max: number) => Math.max(0, s.length - max);

	function read() {
		const form = box?.closest('form');
		if (!form) return;
		const value = (key: string) => (form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${CSS.escape(key)}"]`)?.value ?? '');
		if (has('title')) title = value(`${name}.title`);
		if (has('description')) description = value(`${name}.description`);
		if (ctx.titleField) entryTitle = value(ctx.titleField);
	}

	onMount(() => {
		const form = box?.closest('form');
		read();
		form?.addEventListener('input', read);
		// Feature 035: where the details go under the text (an editor narrower than 48rem), it starts folded
		const editor = box?.closest('[data-editor]');
		if (box && editor && editor.clientWidth < 768) box.open = false;
		return () => form?.removeEventListener('input', read);
	});
</script>

<details class="group search" open bind:this={box} data-search-group aria-describedby={describedby}>
	<summary>
		<span class="legend">{field.label}</span>
		<span class="counts" data-search-counts>
			{#if has('title')}
				<span class:over={over(shownTitle, MAX.title) > 0}
					>{t('group.titleCount', { n: shownTitle.length, max: MAX.title })}{#if over(shownTitle, MAX.title)}{' · '}{t('group.over', { n: over(shownTitle, MAX.title) })}{/if}</span
				>
			{/if}
			{#if has('description')}
				<span class:over={over(description, MAX.description) > 0}
					>{t('group.descriptionCount', { n: description.length, max: MAX.description })}{#if over(description, MAX.description)}{' · '}{t('group.over', { n: over(description, MAX.description) })}{/if}</span
				>
			{/if}
		</span>
	</summary>
	{#if field.hint}<p class="muted hint">{field.hint}</p>{/if}
	<div class="result" data-search-preview>
		<p class="label">{t('group.search')}</p>
		<p class="address">{ctx.slug ? `… › ${ctx.slug}` : '…'}</p>
		<p class="title">{cut(shownTitle, MAX.title)}</p>
		{#if description.trim()}<p class="description">{cut(description.trim(), MAX.description)}</p>{/if}
	</div>
	<Fields fields={field.fields ?? []} {values} {ctx} prefix="{name}." {content} />
</details>

<style>
	.search {
		border: 1px solid var(--soft);
		border-radius: var(--radius);
		padding: 0 1rem;
	}

	.search[open] {
		padding-bottom: 1rem;
	}

	summary {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		padding: 0.8rem 0;
		cursor: pointer;
		list-style: none;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	.legend {
		display: flex;
		justify-content: space-between;
		font-weight: 600;
	}

	.legend::after {
		content: '▸';
		font-weight: 400;
		font-size: 0.8rem;
	}

	.search[open] .legend::after {
		content: '▾';
	}

	.counts {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		font-family: var(--font-mono, ui-monospace, Menlo, monospace);
		font-size: 0.72rem;
		color: var(--muted);
	}

	.counts .over {
		color: var(--ink);
		font-weight: 600;
	}

	.result {
		margin: 0 0 1.1rem;
		padding: 0.75rem;
		background: var(--hover);
		border-radius: var(--radius);
	}

	.result p {
		margin: 0;
		overflow-wrap: anywhere;
	}

	.label {
		margin-bottom: 0.5rem !important;
		font-family: var(--font-ui);
		font-size: 0.68rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.address {
		font-family: var(--font-mono, ui-monospace, Menlo, monospace);
		font-size: 0.7rem;
		color: var(--muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.title {
		margin-top: 0.2rem !important;
		font-size: 1.05rem;
		line-height: 1.3;
	}

	.description {
		margin-top: 0.3rem !important;
		font-size: 0.82rem;
		line-height: 1.45;
		color: var(--muted);
	}

	.hint {
		margin: 0 0 0.75rem;
		font-size: 0.8rem;
		font-style: italic;
	}
</style>
