<script lang="ts">
	import { ui } from '#lib/ui/context.ts';
	import { RULE_IDS, TEXTS, type RuleId } from '#lib/writing/rules.ts';
	import type { WritingState } from '#lib/writing/state.svelte.ts';

	// Feature 045: the Writing patterns box in the details column. Counts per pattern,
	// the places as buttons that jump there, and the writer's own switch.

	let { writing }: { writing: WritingState } = $props();
	const { t, lang: uiLang } = ui();
	const SHOWN = 3;

	let opened = $state<RuleId | null>(null);
	let all = $state(false);

	const fmt = (n: number, digits = 0) => n.toLocaleString(uiLang, { maximumFractionDigits: digits, minimumFractionDigits: digits });
	const lang = $derived(writing.config.language ?? 'en');

	/** Every mark of the page, with the field it is in */
	const places = $derived(
		Object.values(writing.fields).flatMap((f) => f.marks.map((m, index) => ({ ...m, index, field: f })))
	);
	const rows = $derived(
		RULE_IDS.map((rule) => ({ rule, places: places.filter((p) => p.rule === rule) })).filter((r) => r.places.length)
	);

	function toggle(rule: RuleId) {
		opened = opened === rule ? null : rule;
		all = false;
	}

	const quote = (text: string) => (text.length > 48 ? `${text.slice(0, 46).trimEnd()}…` : text);
</script>

<section class="wp" aria-labelledby="wp-title" data-writing-box>
	<div class="head">
		<div class="title">
			<h2 id="wp-title" class="caption">{t('wp.title')}</h2>
			<span class="badge" title={t('wp.experimentalNote')}>{t('wp.experimental')}</span>
		</div>
		<label class="switch">
			<!-- form=: not part of the entry, so it is never saved or counted as a change -->
			<input type="checkbox" form="bark-writing-switch" checked={!writing.hidden} onchange={(e) => writing.setHidden(!e.currentTarget.checked)} />
			{t('wp.switch')}
		</label>
	</div>

	{#if writing.hidden}
		<p class="lead">{t('wp.off')}</p>
	{:else if !writing.ready}
		<p class="lead muted"><i>{t('wp.reading')}</i></p>
		<div class="bar" style="width: 90%"></div>
		<div class="bar" style="width: 70%"></div>
		<div class="bar" style="width: 80%"></div>
	{:else if writing.total === 0}
		<p class="lead" role="status"><b>{t('wp.none')}</b>{t('wp.inWords', { words: fmt(writing.words), n: writing.words })}</p>
		<p class="note">{t('wp.cleanNote')}</p>
	{:else}
		<p class="lead" role="status">
			<b>{t('wp.marks', { count: fmt(writing.total), n: writing.total })}</b>{t('wp.inWords', { words: fmt(writing.words), n: writing.words })}
			{#if writing.words >= 100}<span class="muted"> · {t('wp.rate', { rate: fmt((writing.total * 1000) / writing.words, 1) })}</span>{/if}
		</p>
		<ul class="rows">
			{#each rows as row (row.rule)}
				{@const text = TEXTS[lang][row.rule]}
				<li>
					<button type="button" class="row" aria-expanded={opened === row.rule} onclick={() => toggle(row.rule)}>
						<span class:strong={opened === row.rule}>{text.name}</span>
						<span class="muted">{row.places.length} <span aria-hidden="true">{opened === row.rule ? '▴' : '▾'}</span></span>
					</button>
					{#if opened === row.rule}
						<p class="tip">{row.places[0].tip ?? text.tip}</p>
						{#each all ? row.places : row.places.slice(0, SHOWN) as place (`${place.field.label}:${place.from}`)}
							<button type="button" class="place" aria-label={t('wp.place', { text: place.text })} onclick={() => place.field.open(place.index)}>“{quote(place.text)}”</button>
						{/each}
						{#if !all && row.places.length > SHOWN}
							<button type="button" class="place more" onclick={() => (all = true)}>{t('wp.more', { n: row.places.length - SHOWN })}</button>
						{/if}
					{/if}
				</li>
			{/each}
		</ul>
		<p class="note">{t('wp.note')}</p>
	{/if}
</section>

<style>
	.wp {
		margin: 1.5rem 0;
		padding-top: 1.125rem;
		border-top: 1px solid var(--soft);
		font-family: var(--font-ui);
	}

	.head {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 1rem;
	}

	/* the badge under the title: beside it, a long title wraps in the narrow column */
	.title {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.4rem;
		min-width: 0;
	}

	.badge {
		color: var(--muted);
	}

	h2 {
		margin: 0;
		font-size: 0.7rem;
		font-weight: 400;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.switch {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.8rem;
		color: var(--muted);
	}

	.switch input {
		width: 1rem;
		height: 1rem;
		margin: 0;
		accent-color: var(--ink);
	}

	.lead {
		margin: 0.6rem 0 0.25rem;
		font-size: 0.85rem;
		line-height: 1.5;
	}

	.muted {
		color: var(--muted);
	}

	.bar {
		height: 0.7rem;
		margin: 0.7rem 0;
		background: var(--soft);
	}

	.rows {
		margin: 0.25rem 0 0;
		padding: 0;
		list-style: none;
	}

	.row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 1rem;
		width: 100%;
		min-height: 0;
		padding: 0.5rem 0;
		font: inherit;
		font-size: 0.85rem;
		text-align: left;
		color: var(--ink);
		background: none;
		border: 0;
		border-bottom: 1px solid var(--soft);
		border-radius: 0;
	}

	.row[aria-expanded='true'] {
		border-bottom: 0;
	}

	.strong {
		font-weight: 600;
	}

	.tip {
		margin: 0;
		padding: 0 0 0.4rem 0.75rem;
		font-size: 0.75rem;
		line-height: 1.45;
		color: var(--muted);
	}

	.place {
		display: block;
		width: 100%;
		min-height: 0;
		padding: 0.45rem 0 0.45rem 0.75rem;
		font: inherit;
		font-size: 0.8rem;
		line-height: 1.45;
		text-align: left;
		color: var(--ink);
		background: none;
		border: 0;
		border-bottom: 1px solid var(--hover);
		border-radius: 0;
	}

	.place:hover,
	.row:hover {
		background: var(--hover);
	}

	.more {
		color: var(--muted);
		font-style: italic;
	}

	.note {
		margin: 0.75rem 0 0;
		font-size: 0.75rem;
		line-height: 1.5;
		font-style: italic;
		color: var(--muted);
	}
</style>
