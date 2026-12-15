<script lang="ts">
	// Feature 024: a page in several languages. Each field is a row with a cell per
	// language. Wide, in the Sidebar layout, the source and one translation sit side
	// by side; in Panes and on a phone one language shows at a time, with the
	// source under each field. Every cell stays in the form, so a save sends all.
	import { contentLang, dirOf, type ContentLang } from '#lib/direction.ts';
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import type { Field } from '#lib/server/cms/config.ts';
	import { leaves, missing, missingCount, valueAt, type Locale } from '#lib/i18n.ts';
	import type { Values } from '#lib/structures.ts';
	import Fields, { type FormContext } from './Fields.svelte';
	import { ui } from '#lib/ui/context.ts';

	const i18nUi = ui();
	const t = i18nUi.t;
	const and = (names: string[]) => new Intl.ListFormat(i18nUi.lang, { type: 'conjunction' }).format(names);

	interface Props {
		fields: Field[];
		values: Values;
		ctx: FormContext;
		locales: Locale[];
		source: string;
		active: string;
		onlyMissing: boolean;
		/** Feature 046: for the fields that are the same in every language */
		content?: ContentLang;
	}

	let { fields, values, ctx, locales, source, active: initialActive, onlyMissing: initialOnly, content = { dir: 'auto' } }: Props = $props();

	// svelte-ignore state_referenced_locally
	let active = $state(initialActive);
	// svelte-ignore state_referenced_locally
	let onlyMissing = $state(initialOnly);

	const i18n = $derived({ locales: locales.map((l) => l.code), default: source });
	const gaps = $derived(new Set(missing(fields, values, i18n)));
	const counts = $derived(missingCount([...gaps]));
	const rows = $derived(leaves(fields));
	/** side by side, the language beside the source */
	const beside = $derived(active === source ? locales.find((l) => l.code !== source)!.code : active);
	const sourceLabel = $derived(locales.find((l) => l.code === source)!.label);
	const labelOf = (code: string) => locales.find((l) => l.code === code)!.label;
	const everyone = $derived(locales.length === 2 ? and([locales[0].label, locales[1].label]) : t('tr.everyLanguage'));
	const shown = (path: string) => !onlyMissing || (active !== source ? gaps.has(`${active}.${path}`) : [...gaps].some((g) => g.endsWith(`.${path}`)));
	const hiddenCount = $derived(rows.filter((r) => r.field.translate !== false && !shown(r.path)).length);
	const parentOf = (path: string) => path.split('.').slice(0, -1).join('.');
	const groupValues = (code: string, path: string) => {
		const parent = parentOf(path);
		return ((parent ? valueAt(values, `${code}.${parent}`) : values[code]) ?? {}) as Values;
	};
	const prefixOf = (code: string, path: string) => `${code}.${parentOf(path) ? `${parentOf(path)}.` : ''}`;
	const inLanguage = (field: Field, code: string): Field => ({ ...field, label: `${field.label} (${labelOf(code)})` });
	const sourceText = (path: string) => {
		const v = valueAt(values, `${source}.${path}`);
		return typeof v === 'string' ? v : '';
	};

	const hrefFor = (lang: string, only: boolean) => {
		const url = new URL(page.url.href);
		url.searchParams.delete('saved');
		url.searchParams.set('lang', lang);
		if (only) url.searchParams.set('missing', '1');
		else url.searchParams.delete('missing');
		return `${url.pathname}${url.search}`;
	};

	// With JavaScript, switching keeps what was typed; without, the links load the page
	function go(e: MouseEvent, lang: string, only: boolean) {
		if (e.metaKey || e.ctrlKey || e.shiftKey) return;
		e.preventDefault();
		active = lang;
		onlyMissing = only;
		replaceState(hrefFor(lang, only), page.state);
	}
</script>

<div class="translations" data-translations data-active={active}>
	<!-- after a save, the page opens again on this language -->
	<input type="hidden" name="__lang" value={active} />
	{#if onlyMissing}<input type="hidden" name="__missing" value="1" />{/if}
	<div class="bar">
	<nav class="tabs" aria-label={t('tr.language')}>
		{#each locales as l (l.code)}
			<a
				href={hrefFor(l.code, onlyMissing)}
				class:source={l.code === source}
				aria-current={l.code === active ? 'true' : undefined}
				onclick={(e) => go(e, l.code, onlyMissing)}
				><span lang={l.code} dir={dirOf(l.code)}>{l.label}</span>{#if counts[l.code]}<span class="count">&nbsp;· {t('tr.missing', { n: counts[l.code] })}</span>{/if}</a
			>
		{/each}
	</nav>

	<div class="heads">
		<p><strong lang={source} dir={dirOf(source)}>{sourceLabel}</strong> <span class="muted">{t('tr.source')}</span></p>
		<p>
			<strong lang={beside} dir={dirOf(beside)}>{labelOf(beside)}</strong>
			{#if counts[beside]}<span>{t('tr.missing', { n: counts[beside] })}</span>{/if}
		</p>
	</div>

	<a class="filter" href={hrefFor(active, !onlyMissing)} role="switch" aria-checked={onlyMissing} onclick={(e) => go(e, active, !onlyMissing)}>
		<span class="box" aria-hidden="true">{#if onlyMissing}<svg viewBox="0 0 12 12" width="12" height="12"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="currentColor" stroke-width="1.8" /></svg>{/if}</span>
		{t('tr.onlyMissing')}
	</a>
	</div>

	{#each rows as row, i (row.path)}
		{@const trail = row.trail.join(' · ')}
		{@const shared = row.field.translate === false}
		{#if trail && trail !== rows[i - 1]?.trail.join(' · ')}
			<h2 class="group" class:hidden={onlyMissing && rows.every((r) => r.trail.join(' · ') !== trail || !shown(r.path) || r.field.translate === false)}>{trail}</h2>
		{/if}
		<div class="row" class:hidden={!shown(row.path) || (onlyMissing && shared)} class:shared data-row={row.path}>
			<p class="caption">
				<span>{row.field.label}</span>
				{#if shared}
					<span class="same"
						><svg width="11" height="12" viewBox="0 0 12 14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"
							><rect x="1.5" y="6" width="9" height="6.5" rx="1" /><path d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" /></svg
						> {t('tr.sameIn', { languages: everyone })}</span
					>
				{/if}
			</p>
			{#if shared}
				<div class="cell">
					<Fields fields={[row.field]} values={groupValues(source, row.path)} {ctx} prefix={prefixOf(source, row.path)} {content} />
				</div>
			{:else}
				{#each locales as l (l.code)}
					{@const gap = gaps.has(`${l.code}.${row.path}`)}
					<div class="cell" class:missing={gap} class:is-source={l.code === source} data-locale={l.code} class:current={l.code === active} class:beside={l.code === beside}>
						{#if gap}
							<div class="gap">
								<span>{t('tr.missingIn', { language: l.label })}</span>
								<button type="submit" class="quiet copy" name="__op" value="translate|{l.code}.{row.path}|{source}">{t('tr.copyFrom', { language: sourceLabel })}</button>
							</div>
						{/if}
						<Fields fields={[inLanguage(row.field, l.code)]} values={groupValues(l.code, row.path)} {ctx} prefix={prefixOf(l.code, row.path)} content={contentLang(l.code)} />
						{#if l.code !== source && sourceText(row.path)}
							<p class="from"><span class="code">{source}</span> <span lang={source} dir={dirOf(source)}>{sourceText(row.path)}</span></p>
						{/if}
					</div>
				{/each}
			{/if}
		</div>
	{/each}

	{#if onlyMissing}
		<p class="rest">
			{#if hiddenCount === rows.filter((r) => r.field.translate !== false).length}
				{t('tr.nothingMissing', { language: labelOf(active) })}
			{:else}
				{t('tr.everythingElse', { where: active === source ? t('tr.everyLanguage') : and([sourceLabel, labelOf(active)]), n: hiddenCount })}
			{/if}
			<a href={hrefFor(active, false)} onclick={(e) => go(e, active, false)}>{t('tr.showAll')}</a>
		</p>
	{/if}
</div>

<style>
	.translations {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
	}

	/* --- one language at a time (Panes, phones, narrow windows) ------------- */
	.tabs {
		display: flex;
		flex-wrap: wrap;
		border: 1px solid var(--rule);
		border-radius: var(--radius);
		overflow: hidden;
		justify-self: start;
		font-family: var(--font-ui);
		font-size: var(--ui-size);
	}

	.tabs a {
		padding: 0.5rem 1rem;
		text-decoration: none;
		color: var(--ink);
	}

	.tabs a[aria-current] {
		background: var(--accent);
		color: var(--accent-ink);
		box-shadow: var(--accent-shadow);
	}

	.heads {
		display: none;
	}

	.filter {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		justify-self: start;
		margin: 1rem 0 0.5rem;
		min-height: 2rem;
		font-family: var(--font-ui);
		font-size: var(--ui-size);
		color: var(--ink);
		text-decoration: none;
	}

	.box {
		display: grid;
		place-items: center;
		width: 0.95rem;
		height: 0.95rem;
		border: 1px solid var(--ink);
		border-radius: calc(var(--radius) / 3);
	}

	.group {
		margin: 1.5rem 0 0;
		padding-top: 1rem;
		border-top: 1px solid var(--soft);
		font-family: var(--font-text);
		font-size: 1rem;
		font-weight: 600;
		letter-spacing: 0;
	}

	.row {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		margin-top: 1.25rem;
	}

	.caption {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		margin: 0 0 0.35rem;
		font-family: var(--font-ui);
		font-size: 0.7rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.same {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		letter-spacing: 0;
		text-transform: none;
		font-size: 0.75rem;
	}

	/* each cell's own label is for screen readers ("Hero (Deutsch)"); the caption shows it once */
	.cell :global(.field > label[for]) {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.cell :global(.field) {
		margin-bottom: 0;
	}

	.cell:not(.current) {
		display: none;
	}

	.row.shared .cell {
		display: block;
	}

	.cell.missing {
		padding: 0.6rem 0.75rem 0.75rem;
		border: 1px dashed var(--ink);
		border-radius: var(--radius);
	}

	.gap {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.25rem;
		font-family: var(--font-ui);
		font-size: var(--ui-size);
	}

	.copy {
		padding: 0.25rem 0.75rem;
		font-family: var(--font-ui);
		font-size: 0.85rem;
		border-radius: var(--radius);
	}

	.from {
		margin: 0.4rem 0 0;
		font-size: 0.85rem;
		line-height: 1.45;
		color: var(--muted);
		overflow-wrap: anywhere;
	}

	.code {
		margin-right: 0.35rem;
		font-family: var(--font-ui);
		font-size: 0.7rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.hidden {
		display: none !important;
	}

	.rest {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.5rem 1rem;
		margin: 1.5rem 0 0;
		padding-top: 1rem;
		border-top: 1px solid var(--soft);
		font-size: 0.9rem;
		color: var(--muted);
	}

	.rest a {
		color: var(--ink);
	}

	/* --- side by side: when there is room and no list of entries beside it --- */
	@media (min-width: 64rem) {
		:global(body:not(:has([data-panes]))) .translations {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: 1.75rem;
		}

		:global(body:not(:has([data-panes]))) .translations > :is(.bar, .group, .rest) {
			grid-column: 1 / -1;
		}

		:global(body:not(:has([data-panes]))) .bar {
			display: grid;
			grid-template-columns: subgrid;
			align-items: baseline;
			padding-bottom: 0.6rem;
			border-bottom: 1px solid var(--rule);
		}

		:global(body:not(:has([data-panes]))) .tabs {
			display: none;
		}

		/* more than two languages: the tabs choose the one beside the source */
		:global(body:not(:has([data-panes]))) .bar:has(.tabs a:nth-child(3)) .tabs {
			display: flex;
			grid-column: 1 / -1;
			margin-bottom: 1rem;
		}

		:global(body:not(:has([data-panes]))) .tabs a.source {
			display: none;
		}

		:global(body:not(:has([data-panes]))) .heads {
			display: contents;
			font-family: var(--font-ui);
		}

		.heads p {
			margin: 0;
			display: flex;
			gap: 0.6rem;
			align-items: baseline;
			font-family: var(--font-ui);
		}

		.heads p {
			grid-column: 1;
			grid-row: 2;
		}

		.heads p:last-child {
			grid-column: 2;
		}

		.heads span {
			font-size: 0.85rem;
		}

		:global(body:not(:has([data-panes]))) .filter {
			grid-column: 2;
			grid-row: 2;
			justify-self: end;
			margin: 0;
		}

		:global(body:not(:has([data-panes]))) .row {
			grid-column: 1 / -1;
			grid-template-columns: subgrid;
			align-items: start;
		}

		:global(body:not(:has([data-panes]))) .caption {
			grid-column: 1 / -1;
		}

		:global(body:not(:has([data-panes]))) .row .cell {
			display: none;
			grid-row: 2;
		}

		:global(body:not(:has([data-panes]))) .row .cell.is-source {
			display: block;
			grid-column: 1;
		}

		:global(body:not(:has([data-panes]))) .row .cell.beside {
			display: block;
			grid-column: 2;
		}

		:global(body:not(:has([data-panes]))) .row.shared .cell {
			display: block;
			grid-column: 1 / -1;
		}

		:global(body:not(:has([data-panes]))) .from {
			display: none;
		}
	}
</style>
