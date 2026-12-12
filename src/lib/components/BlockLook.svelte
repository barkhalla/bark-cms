<script lang="ts">
	import type { BlockLook } from '#lib/server/cms/config.ts';

	// Feature 035: a small drawing of a kind of section, at the start of its row; null = a plain box
	let { look }: { look: BlockLook | null } = $props();
</script>

<span class="look {look ?? 'plain'}" aria-hidden="true" data-look={look ?? 'plain'}>
	{#if look === 'hero'}
		<span class="bar wide light"></span><span class="bar short dim"></span>
	{:else if look === 'list'}
		<span class="bar"></span><span class="bar mid"></span><span class="bar"></span>
	{:else if look === 'text-media'}
		<span class="text"><span class="bar ink short"></span><span class="bar"></span><span class="bar mid"></span></span><span class="block"></span>
	{:else if look === 'grid'}
		<span class="block"></span><span class="block"></span><span class="block"></span>
	{:else if look === 'footer'}
		<span class="bar short dim"></span>
	{/if}
</span>

<style>
	.look {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 4px;
		flex: none;
		box-sizing: border-box;
		width: 3.5rem;
		height: 2.5rem;
		padding: 5px;
		--shade: color-mix(in srgb, var(--ink) 22%, transparent);
		border: 1px solid var(--soft);
		border-radius: calc(var(--radius) / 2);
		background: var(--paper);
	}

	.hero {
		justify-content: flex-start;
		background: var(--ink);
		border-color: var(--ink);
	}

	.footer {
		justify-content: flex-end;
		background: var(--hover);
	}

	.text-media,
	.grid {
		flex-direction: row;
		align-items: stretch;
		justify-content: flex-start;
	}

	.text {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 4px;
		flex: 1;
	}

	.bar {
		display: block;
		height: 3px;
		width: 80%;
		background: var(--shade);
	}

	.mid {
		width: 60%;
	}

	.short {
		width: 40%;
	}

	.wide {
		width: 55%;
		height: 4px;
	}

	.ink {
		background: var(--ink);
	}

	.hero .dim {
		background: color-mix(in srgb, var(--paper) 50%, transparent);
	}

	.light {
		background: var(--paper);
	}

	.dim {
		background: color-mix(in srgb, var(--ink) 45%, transparent);
	}

	.block {
		flex: 1;
		background: var(--shade);
	}

	.text-media .block {
		flex: 0 0 40%;
	}
</style>
