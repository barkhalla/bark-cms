<script lang="ts">
	// Bark CMS logo: two dachshund ears that read as a closing quote, then "bark".
	interface Props {
		/** height of the mark in px */
		size?: number;
	}
	let { size = 22 }: Props = $props();
</script>

<span class="logo">
	<svg width={size * 1.1} height={size} viewBox="6 10 49 44.64" aria-hidden="true">
		<path
			d="M16 10c9 0 13 7 13 16 0 12-6 24-13 28-4 2-6-1-5-5 2-7 3-13 1-20-2-6-6-8-6-12 0-4 4-7 10-7z"
		/>
		<path
			d="M42 10c9 0 13 7 13 16 0 12-6 24-13 28-4 2-6-1-5-5 2-7 3-13 1-20-2-6-6-8-6-12 0-4 4-7 10-7z"
		/>
	</svg>
	<span class="word">bark</span>
</span>

<style>
	.logo {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
	}

	svg {
		fill: currentColor;
		flex: none;
	}

	.word {
		font-weight: 600;
		font-style: italic;
		font-size: 1.35rem;
		line-height: 1;
	}
</style>
