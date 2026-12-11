<script lang="ts">
	import { onMount } from 'svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { Active, CommandName, Editor } from '#lib/richtext/editor.ts';

	// Feature 031: a markdown field as formatted text. The text box stays in the
	// form: it is what gets saved, what shows without JavaScript, and "Markdown".

	interface Props {
		id: string;
		name: string;
		value: string;
		label: string;
		required?: boolean;
		invalid?: boolean;
		describedby?: string;
		plain?: boolean;
	}

	let { id, name, value, label, required = false, invalid = false, describedby, plain = false }: Props = $props();
	const { t } = ui();
	const MODE = 'bark:markdown-mode';

	let textarea: HTMLTextAreaElement;
	let host: HTMLDivElement;
	let toolbar = $state<HTMLDivElement>();
	let editor = $state<Editor | null>(null);
	let source = $state(false);
	let active = $state<Active>({ strong: false, em: false, link: false, heading: 0, quote: false, bullet: false, ordered: false });
	let linking = $state(false);
	let href = $state('');
	let top = $state(0);

	const rich = $derived(!!editor && !source);

	async function start() {
		const { createEditor } = await import('#lib/richtext/editor.ts');
		editor = createEditor(host, textarea.value, {
			label,
			onChange(markdown) {
				textarea.value = markdown;
				textarea.dispatchEvent(new Event('input', { bubbles: true })); // the save state hears it
			},
			onActive: (a) => (active = a)
		});
		host.addEventListener('bark-link', openLink);
	}

	onMount(() => {
		if (plain) return;
		source = localStorage.getItem(MODE) === 'source';
		start();
		// stay under the page's top bar, whatever its height
		const bar = document.querySelector<HTMLElement>('[data-bar]');
		const measure = () => (top = bar?.offsetHeight ?? 0);
		measure();
		const watch = bar ? new ResizeObserver(measure) : null;
		if (bar) watch!.observe(bar);
		return () => {
			watch?.disconnect();
			editor?.destroy();
		};
	});

	function run(command: CommandName, arg?: string) {
		editor?.run(command, arg);
	}

	function toggleSource() {
		source = !source;
		localStorage.setItem(MODE, source ? 'source' : 'rich');
		if (source) queueMicrotask(() => textarea.focus());
		else {
			editor?.setMarkdown(textarea.value);
			editor?.focus();
		}
	}

	function openLink() {
		linking = true;
		href = '';
		queueMicrotask(() => toolbar?.querySelector<HTMLInputElement>('input[type="url"]')?.focus());
	}

	function addLink(e: SubmitEvent) {
		e.preventDefault();
		if (href.trim()) run('link', href.trim());
		linking = false;
	}
</script>

<div class="md" class:rich data-markdown-field>
	{#if editor}
		<div class="toolbar" role="toolbar" aria-label={t('md.toolbar')} bind:this={toolbar} style:top="{top}px">
			{#if !source}
				<button type="button" class="tool" aria-pressed={active.strong} aria-label={t('md.bold')} title={t('md.bold') + ' (⌘B)'} onclick={() => run('strong')}><b>B</b></button>
				<button type="button" class="tool" aria-pressed={active.em} aria-label={t('md.italic')} title={t('md.italic') + ' (⌘I)'} onclick={() => run('em')}><i>I</i></button>
				<button type="button" class="tool" aria-pressed={active.link} title={t('md.link') + ' (⌘K)'} onclick={() => (active.link ? run('unlink') : openLink())}
					>{active.link ? t('md.unlink') : t('md.link')}</button
				>
				<span class="sep" aria-hidden="true"></span>
				<button type="button" class="tool" aria-pressed={active.heading === 2} onclick={() => run(active.heading === 2 ? 'paragraph' : 'heading', '2')}>{t('md.heading')}</button>
				<button type="button" class="tool" aria-pressed={active.heading === 3} onclick={() => run(active.heading === 3 ? 'paragraph' : 'heading', '3')}>{t('md.subheading')}</button>
				<button type="button" class="tool" aria-pressed={active.quote} onclick={() => run('quote')}>{t('md.quote')}</button>
				<button type="button" class="tool" aria-pressed={active.bullet} onclick={() => run('bullet')}>• {t('md.list')}</button>
				<button type="button" class="tool" aria-pressed={active.ordered} onclick={() => run('ordered')}>1. {t('md.list')}</button>
				<button type="button" class="tool" title={t('md.footnoteHint')} onclick={() => run('footnote')}>{t('md.footnote')}</button>
			{/if}
			<span class="grow"></span>
			<button type="button" class="tool mode" aria-pressed={source} onclick={toggleSource}>{source ? t('md.formatted') : 'Markdown'}</button>
		</div>
		{#if linking && !source}
			<form class="link" onsubmit={addLink}>
				<label for="{id}-href">{t('md.linkAddress')}</label>
				<input id="{id}-href" type="url" placeholder="https://" bind:value={href} onkeydown={(e) => e.key === 'Escape' && (linking = false)} />
				<button type="submit">{t('md.addLink')}</button>
				<button type="button" class="quiet" onclick={() => (linking = false)}>{t('md.cancel')}</button>
			</form>
		{/if}
	{/if}
	<div class="prose-host" bind:this={host} hidden={!rich}></div>
	<textarea {id} {name} rows="14" required={required && !rich} aria-invalid={invalid} aria-describedby={describedby} hidden={rich} bind:this={textarea} {value}></textarea>
</div>

<style>
	.md.rich {
		border: 1px solid var(--ink);
		border-radius: var(--radius);
	}

	:global(html[data-theme='soft']) .md.rich {
		border-color: var(--rule);
		border-radius: calc(var(--radius) + 2px);
		background: var(--field-bg);
	}

	:global(html[data-theme='soft']) .md.rich .toolbar {
		border-bottom-color: var(--rule);
		border-radius: calc(var(--radius) + 2px) calc(var(--radius) + 2px) 0 0;
	}

	.toolbar {
		position: sticky;
		z-index: 5;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.15rem;
		padding: 0.25rem;
		background: var(--paper);
		border-bottom: 1px solid var(--ink);
	}

	.md:not(.rich) .toolbar {
		position: static;
		border: 0;
		padding: 0 0 0.4rem;
	}

	.tool {
		min-height: 2.5rem;
		min-width: 2.5rem;
		padding: 0 0.6rem;
		font-size: 0.85rem;
		color: var(--ink);
		background: transparent;
		border: 1px solid transparent;
	}

	.tool:hover {
		color: var(--ink);
		background: var(--soft);
	}

	.tool[aria-pressed='true'] {
		color: var(--paper);
		background: var(--ink);
	}

	.mode {
		border-color: var(--rule);
	}

	.sep {
		width: 1px;
		height: 1.5rem;
		margin: 0 0.3rem;
		background: var(--rule);
	}

	.grow {
		flex: 1;
	}

	/* Phones: one row that scrolls sideways, so the text stays in view */
	@media (max-width: 40rem) {
		.toolbar {
			flex-wrap: nowrap;
			overflow-x: auto;
			scrollbar-width: none;
			padding-right: 0;
		}

		.tool {
			flex: none;
		}

		.sep {
			flex: none;
		}

		.mode {
			position: sticky;
			right: 0;
			background: var(--paper);
			border-width: 0 0 0 1px;
			box-shadow: -0.75rem 0 0.75rem var(--paper);
		}
	}

	.link {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		padding: 0.6rem 0.75rem;
		border-bottom: 1px solid var(--rule);
	}

	.link input {
		flex: 1 1 14rem;
		min-width: 0;
	}

	.prose-host :global(.bark-prose) {
		min-height: 12rem;
		padding: 1rem 1.25rem 1.5rem;
		font-size: 1.05rem;
		line-height: 1.65;
		outline: none;
		white-space: pre-wrap;
		overflow-wrap: break-word;
	}

	.prose-host :global(.bark-prose:focus-visible) {
		box-shadow: inset 0 0 0 2px var(--ink);
	}

	.prose-host :global(.bark-prose > * + *),
	.prose-host :global(.bark-prose blockquote > * + *) {
		margin-top: 0.85em;
	}

	.prose-host :global(.bark-prose p),
	.prose-host :global(.bark-prose h1),
	.prose-host :global(.bark-prose h2),
	.prose-host :global(.bark-prose h3),
	.prose-host :global(.bark-prose h4),
	.prose-host :global(.bark-prose ul),
	.prose-host :global(.bark-prose ol),
	.prose-host :global(.bark-prose blockquote) {
		margin-bottom: 0;
	}

	.prose-host :global(.bark-prose h2) {
		font-size: 1.45rem;
		line-height: 1.3;
	}

	.prose-host :global(.bark-prose h3) {
		font-size: 1.2rem;
	}

	.prose-host :global(.bark-prose blockquote) {
		margin-left: 0;
		margin-right: 0;
		padding: 0.75rem 1rem;
		background: var(--soft);
	}

	.prose-host :global(.bark-prose ul),
	.prose-host :global(.bark-prose ol) {
		padding-left: 1.4rem;
	}

	.prose-host :global(.bark-footnote) {
		display: inline-block;
		margin-left: 0.1em;
		padding: 0.05em 0.35em;
		font-family: var(--font-ui);
		font-size: 0.7em;
		font-weight: 600;
		line-height: 1.2;
		vertical-align: 0.55em;
		border: 1px solid currentColor;
		border-radius: 3px;
	}

	.prose-host :global(.bark-tk) {
		background: #fde2a6;
		color: #1a1a1a;
		border-radius: 2px;
	}

	.prose-host :global(pre.bark-raw) {
		margin: 0;
		padding: 0.6rem 0.75rem;
		font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 0.85rem;
		white-space: pre-wrap;
		background: var(--soft);
		border: 1px dashed var(--rule);
	}

	.prose-host :global(.ProseMirror-selectednode) {
		outline: 2px solid var(--ink);
	}
</style>
