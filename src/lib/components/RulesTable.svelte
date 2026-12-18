<script lang="ts">
	import type { RulesView } from '#lib/rules.ts';
	import { ui } from '#lib/ui/context.ts';

	// Feature 061: which rule applies in each case. A real table: its caption,
	// column and row headers, and every cell complete without colour (FR-6109).
	interface Props {
		view: RulesView;
		/** unique in the form, for the caption */
		id: string;
		/** the number of the rule the pointer or the focus is in; its cells are marked */
		hot?: number | null;
	}

	let { view, id, hot = null }: Props = $props();
	const { t } = ui();
	const table = $derived(view.table!);
	const summaryOf = (n: number) => view.rows[n - 1]?.summary ?? '';
</script>

<div class="rules-table" data-rules-table>
	<p class="caption" id="{id}-caption">
		<span>{t('rules.table')}</span>
		<span class="badge" title={t('rules.experimentalNote')}>{t('wp.experimental')}</span>
	</p>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="scroll" role="region" aria-labelledby="{id}-caption" tabindex="0">
		<table aria-labelledby="{id}-caption">
			<thead>
				<tr>
					{#if table.down}<td class="corner"></td>{/if}
					{#each table.columns as column (column.value)}<th scope="col">{column.label}</th>{/each}
				</tr>
			</thead>
			<tbody>
				{#each table.rows as row (row.value)}
					<tr>
						{#if table.down}<th scope="row">{row.label}</th>{/if}
						{#each row.cells as cell, i (table.columns[i].value)}
							<td class:hot={hot !== null && cell.rules.includes(hot)} data-rules={cell.rules.join(' ')}>
								{#if cell.rules.length}
									<span class="who"
										>{#each cell.rules as n, j (n)}{#if j}<span aria-hidden="true">&nbsp;→&nbsp;</span><span class="visually-hidden">, {t('rules.then')} </span>{/if}{n}{/each}</span
									>
									<span class="what">{summaryOf(cell.rules[0])}</span>
								{:else}
									<span aria-hidden="true">—</span><span class="visually-hidden">{t('rules.nothing')}</span>
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<style>
	.rules-table {
		margin-top: 1.5rem;
	}

	.caption {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin: 0 0 0.4rem;
		font-family: var(--font-ui);
		font-size: 0.75rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}

	/* FR-6109: a wide table scrolls inside itself, never the page */
	.scroll {
		overflow-x: auto;
	}

	table {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
	}

	th {
		padding: 0.3rem 0.25rem;
		font-family: var(--font-ui);
		font-size: 0.7rem;
		font-weight: 400;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}

	th[scope='col'] {
		min-width: 4.5rem;
	}

	th[scope='row'],
	.corner {
		width: 3.75rem;
		text-align: start;
	}

	td:not(.corner) {
		padding: 0.35rem 0.25rem;
		border: 1px solid var(--soft);
		text-align: center;
		vertical-align: top;
		font-size: 0.85rem;
		line-height: 1.25;
	}

	.who {
		display: block;
		font-variant-numeric: tabular-nums;
	}

	.what {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow-wrap: anywhere;
		font-size: 0.72rem;
		color: var(--muted);
	}

	td.hot {
		background: var(--ink);
		color: var(--paper);
	}

	td.hot .what {
		color: inherit;
	}
</style>
