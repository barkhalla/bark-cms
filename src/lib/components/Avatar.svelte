<script lang="ts">
	// Feature 018: a person, as their GitHub picture over their initial. The
	// initial shows while the picture loads, and stays if it can't load.
	interface Props {
		name: string;
		avatar?: string | null;
		/** px */
		size?: number;
		/** Spoken name; empty when the text next to it already says who */
		label?: string;
	}
	let { name, avatar = null, size = 24, label = '' }: Props = $props();

	let broken = $state(false);
	// GitHub serves the size asked for; twice the size for sharp screens
	const src = $derived(avatar ? `${avatar}${avatar.includes('?') ? '&' : '?'}s=${size * 2}` : null);
</script>

<span
	class="avatar"
	style:--size="{size}px"
	role={label ? 'img' : undefined}
	aria-label={label || undefined}
	aria-hidden={label ? undefined : 'true'}
	title={label || undefined}
>
	{name.slice(0, 1).toUpperCase()}
	{#if src && !broken}<img {src} alt="" width={size} height={size} onerror={() => (broken = true)} />{/if}
</span>

<style>
	.avatar {
		position: relative;
		display: inline-grid;
		flex: none;
		place-items: center;
		width: var(--size);
		height: var(--size);
		overflow: hidden;
		border-radius: 50%;
		background: var(--hover);
		color: var(--ink);
		font-family: var(--font-ui);
		font-size: calc(var(--size) * 0.45);
		font-weight: 600;
		line-height: 1;
		vertical-align: middle;
	}

	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
