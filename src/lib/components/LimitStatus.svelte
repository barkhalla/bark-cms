<script lang="ts">
	import { goTo } from '#lib/limits.ts';
	import type { SaveState } from '#lib/save-state.svelte.ts';
	import { ui } from '#lib/ui/context.ts';

	const { t } = ui();

	// Feature 055: the status while a hard limit isn't met: the field, or how many,
	// and after Save was pressed, that nothing was saved. Leads to the first field.
	let { save }: { save: SaveState } = $props();

	const first = $derived(save.problems[0]);
	const n = $derived(save.problems.length);
	const text = $derived(
		save.stopped
			? t('limit.notSaved', { n })
			: n > 1
				? t('limit.fixFields', { n })
				: t(first.short ? 'limit.lengthen' : 'limit.shorten', { field: first.field })
	);
</script>

<!-- Feature 058: the link only; the page's one save status holds it -->
<a href="#{first.id}" onclick={(e) => goTo(e, first.id)}>{text}</a>

<style>
	a {
		color: var(--error);
		font-style: normal;
	}
</style>
