<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';

	/**
	 * A confirmation dialog whose open state lives in the URL (feature 007).
	 * Without JavaScript the server renders it open over a backdrop; with
	 * JavaScript it becomes a real modal (focus trapped, Escape closes).
	 */
	interface Props {
		title: string;
		/** Where Cancel and Escape go: the same page without the ?remove= parameter */
		cancelHref: string;
		children: Snippet;
		/** Feature 063: a wide dialog (a preview), with controls beside the title */
		wide?: boolean;
		kind?: string;
		beside?: Snippet;
	}

	let { title, cancelHref, children, wide = false, kind = '', beside }: Props = $props();
	let dialog: HTMLDialogElement | undefined = $state();

	onMount(() => {
		// Re-open as a modal so the rest of the page is inert while it's open
		dialog?.close();
		dialog?.showModal();
	});

	// Feature 058: cancelling returns the focus to the link that opened the dialog (its href is this URL)
	let leaving = false;
	async function cancel(event?: Event) {
		event?.preventDefault();
		if (leaving) return;
		leaving = true;
		const opener = location.href;
		await goto(cancelHref, { replace: true, reset: false });
		// Feature 063: the link the keyboard reaches, when a hidden twin (a thumbnail) points there too
		const links = [...document.querySelectorAll('a')].filter((a) => a.href === opener);
		(links.find((a) => a.tabIndex >= 0) ?? links[0])?.focus();
	}

	// The Cancel link inside goes the same way
	function clicked(event: MouseEvent) {
		const a = (event.target as Element).closest('a');
		if (a && a.href === new URL(cancelHref, location.href).href) void cancel(event);
	}
</script>

<div class="backdrop" aria-hidden="true"></div>
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<!-- Chrome may close the dialog on Escape without a cancel event: a close goes the same way
     (the close from re-opening it as a modal on mount finds it open again, and is ignored) -->
<dialog
	bind:this={dialog}
	open
	class={[kind, { wide }]}
	aria-labelledby="confirm-title"
	oncancel={cancel}
	onclose={() => !dialog?.open && cancel()}
	onclick={clicked}
>
	{#if beside}
		<div class="head"><h2 id="confirm-title">{title}</h2>{@render beside()}</div>
	{:else}
		<h2 id="confirm-title">{title}</h2>
	{/if}
	{@render children()}
</dialog>

<style>
	/* Without JS: our own backdrop. With JS the modal's ::backdrop takes over. */
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 50;
		background: rgb(0 0 0 / 0.45);
	}

	.backdrop:has(+ dialog:modal) {
		display: none;
	}

	dialog {
		position: fixed;
		inset: 0;
		z-index: 51;
		margin: auto;
		width: min(28rem, calc(100vw - 2rem));
		height: fit-content;
		box-sizing: border-box;
		padding: 1.75rem 1.75rem 1.5rem;
		border: 1px solid var(--ink);
		box-shadow: 6px 6px 0 var(--ink);
		background: var(--paper);
		color: var(--ink);
		font: inherit;
	}

	dialog::backdrop {
		background: rgb(0 0 0 / 0.45);
	}

	/* Feature 063: a preview takes more room; on a phone, the whole screen */
	dialog.wide {
		width: min(58rem, calc(100vw - 4rem));
		max-height: calc(100vh - 3rem);
		overflow: auto;
		padding: 1.5rem 1.75rem;
	}

	@media (max-width: 40rem) {
		dialog.wide {
			inset: 0;
			margin: 0;
			width: 100%;
			max-width: none;
			height: 100%;
			max-height: none;
			box-sizing: border-box;
			border: 0;
			box-shadow: none;
			padding: 1rem;
		}
	}

	/* On a phone the controls go under the name rather than squeezing it */
	.head {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		align-items: center;
		gap: 0.75rem 1rem;
		margin-bottom: 1.25rem;
	}

	.head h2 {
		flex: 1 1 16rem;
		min-width: 0;
		margin: 0;
		overflow-wrap: anywhere;
	}

	h2 {
		margin: 0 0 0.75rem;
		font-size: 1.35rem;
		font-weight: 600;
	}
</style>
