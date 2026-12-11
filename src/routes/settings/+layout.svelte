<script lang="ts">
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import './settings.css';
	let { children } = $props();

	// The layout stays while moving between Settings pages, so this plays only on the way in
	const enter = (node: Element) =>
		fly(node, { y: 8, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200, easing: cubicOut });
</script>

<!-- Feature 020: every Settings page is its own page; the sidebar is their menu -->
<div class="settings" in:enter>{@render children()}</div>
