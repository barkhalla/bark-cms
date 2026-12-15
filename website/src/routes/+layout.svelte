<script lang="ts">
	// Bark's own fonts, served from this site: Lora as in Classic, Inter as in Soft.
	import '@fontsource/lora/400.css';
	import '@fontsource/lora/400-italic.css';
	import '@fontsource/lora/600.css';
	import '@fontsource/lora/600-italic.css';
	import '@fontsource/lora/700.css';
	import '@fontsource/inter/400.css';
	import '@fontsource/inter/500.css';
	import '@fontsource/inter/600.css';
	import '@fontsource/jetbrains-mono/400.css';

	let { children } = $props();
</script>

{@render children()}

<style>
	:global(:root) {
		--ink: #111;
		--mute: #5e5e5e;
		--soft: #f4f2ee;
		--sink: #1c1b19;
		--pad: 80px;
		/* The space between sections (spec 048): one rhythm per screen size. */
		--gap: 160px;
	}
	:global(*),
	:global(*::before),
	:global(*::after) {
		box-sizing: border-box;
	}
	:global(body) {
		margin: 0;
		font-family: Lora, Georgia, serif;
		color: var(--ink);
		background: #fff;
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	:global(h1),
	:global(h2),
	:global(h3),
	:global(p),
	:global(figure) {
		margin: 0;
	}
	:global(a) {
		color: inherit;
	}
	:global(:focus-visible) {
		outline: 2px solid #2f6fdb;
		outline-offset: 3px;
	}
	/* Netlify adds a badge to deploys; this page doesn't want it. */
	:global(#nl-badge-frame) {
		display: none !important;
	}
	:global(.visually-hidden) {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (max-width: 1100px) {
		:global(:root) {
			--pad: 40px;
			--gap: 120px;
		}
	}
	@media (max-width: 599px) {
		:global(:root) {
			--pad: 20px;
			--gap: 80px;
		}
	}
</style>
