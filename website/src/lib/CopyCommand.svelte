<script lang="ts">
	// The setup command with its version underlined, and a Copy button once
	// JavaScript runs (without it, the command is plain selectable text).
	import { onMount } from 'svelte';

	let { version, compact = false }: { version: string; compact?: boolean } = $props();
	const command = $derived(`npx github:barkhalla/bark-cms#${version} init`);
	let ready = $state(false);
	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout>;

	onMount(() => {
		ready = !!navigator.clipboard;
		return () => clearTimeout(timer);
	});

	async function copy() {
		await navigator.clipboard.writeText(command);
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 1800);
	}
</script>

<div class="cmd">
	<code>npx github:barkhalla/bark-cms#<u data-version>{version}</u> init</code>
	{#if ready}
		<button type="button" onclick={copy} aria-label={compact ? 'Copy the command' : undefined}>
			{#if compact && !copied}
				<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"
					><rect x="5" y="5" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.4" /><path
						d="M3 11V2h9"
						fill="none"
						stroke="currentColor"
						stroke-width="1.4"
					/></svg
				>
			{:else}
				{copied ? 'Copied' : 'Copy'}
			{/if}
		</button>
	{/if}
	<span class="visually-hidden" aria-live="polite">{copied ? 'Copied' : ''}</span>
</div>

<style>
	.cmd {
		border: 1px solid var(--ink);
		min-height: 56px;
		padding: 0 20px;
		display: flex;
		align-items: center;
		gap: 32px;
		background: #fff;
	}
	code {
		font: 15px/1.4 'JetBrains Mono', monospace;
		overflow-wrap: anywhere;
		padding: 12px 0;
	}
	button {
		margin-left: auto;
		font: inherit;
		font-size: 16px;
		text-decoration: underline;
		text-underline-offset: 3px;
		background: none;
		border: 0;
		padding: 8px 0;
		color: inherit;
		cursor: pointer;
		display: flex;
	}
	@media (max-width: 599px) {
		.cmd {
			padding: 0 14px;
			gap: 12px;
		}
		code {
			font-size: 12.5px;
		}
	}
</style>
