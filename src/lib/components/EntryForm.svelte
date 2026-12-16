<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { tick, type Snippet } from 'svelte';
	import type { Field } from '#lib/server/cms/config.ts';
	import type { MediaInfo } from '#lib/media.ts';
	import type { SaveState } from '#lib/save-state.svelte.ts';
	import type { SubmitFunction } from '$app/forms';
	import { applyOp, findList, KEY, parseOp, readForm, type Values } from '#lib/structures.ts';
	import Fields, { type FormContext } from './Fields.svelte';
	import Translations from './Translations.svelte';
	import type { Locale } from '#lib/i18n.ts';
	import { ui } from '#lib/ui/context.ts';
	import WritingBox from './WritingBox.svelte';
	import type { ContentLang } from '#lib/direction.ts';
	import { setWriting, WritingState, type WritingConfig } from '#lib/writing/state.svelte.ts';
	import { problemsIn } from '#lib/limits.ts';
	import Problems from '#lib/components/Problems.svelte';

	const { t } = ui();

	interface Props {
		fields: Field[];
		values: Values;
		errors?: Record<string, string>;
		action?: string;
		/** Version of the entry this form was loaded with (FR-206). */
		sha?: string;
		/** Feature 009: the media folder, for image fields */
		media?: MediaInfo | null;
		/** Feature 014: the top bar's Save button points at the form by this id */
		id?: string;
		/** Feature 016: where the entry stands, shown in the top bar */
		save?: SaveState;
		/** Feature 018: someone else is editing; the fields can be read, not changed */
		readOnly?: boolean;
		/** Feature 022: list path → item to open (after a structure button without JavaScript) */
		open?: Record<string, string>;
		/** Feature 022: a single page has no title field */
		titled?: boolean;
		/** Feature 024: a page in several languages; `fields` then has a group per language */
		translation?: { fields: Field[]; locales: Locale[]; default: string; active: string; onlyMissing: boolean } | null;
		/** Feature 035: for a search result's address */
		slug?: string;
		/** Under the details, in the same column: the file and Delete */
		side?: Snippet;
		/** Feature 045: writing patterns, when the site has them on; `file` keeps ignored marks apart */
		writing?: { config: WritingConfig; file: string } | null;
		/** Feature 046: the content's language and direction (a translated page has one per column) */
		content?: ContentLang;
	}

	let {
		fields,
		values,
		errors = {},
		action = '',
		sha,
		media = null,
		id: formId = 'entry-form',
		save,
		readOnly = false,
		open = {},
		titled = true,
		translation = null,
		slug,
		side,
		writing = null,
		content = { dir: 'auto' }
	}: Props = $props();

	// Feature 055: the hard limits that aren't met (checked on load, on typing, and after each answer)
	const checkLimits = () => {
		if (!save || !formEl) return;
		save.problems = problemsIn(formEl);
		if (!save.problems.length) save.stopped = false;
	};

	// Feature 055 (option D): after Save, a box above the form lists what keeps it
	// from being saved: the limits found here, or what the server answered
	let problemsBox: HTMLElement | undefined = $state();
	const serverProblems = $derived(
		Object.entries(errors)
			.filter(([key]) => key !== '_')
			.map(([key, text]) => ({ id: `field-${key.replaceAll('.', '-')}`, text }))
	);
	const problems = $derived(
		save?.stopped && save.problems.length
			? save.problems.map((p) => ({
					id: p.id,
					text: p.short ? t('error.tooShort', { field: p.field, min: p.min!, n: p.n }) : t('error.tooLong', { field: p.field, max: p.max!, n: p.n })
				}))
			: serverProblems
	);
	const showProblems = async () => {
		await tick();
		problemsBox?.focus();
	};
	$effect(() => {
		void values;
		void errors;
		tick().then(checkLimits);
	});

	// Feature 045: one per page, shared with every markdown field
	// svelte-ignore state_referenced_locally
	const writingState = writing ? new WritingState(writing.config, writing.file, translation?.locales.map((l) => l.code) ?? []) : null;
	setWriting(writingState);

	// The column stays in view while the fields scroll, but only when all of it fits
	// under the top bar: a taller one would hide its end until the end of the form.
	let sideEl: HTMLElement | undefined = $state();
	let stuck = $state(false);
	$effect(() => {
		const el = sideEl;
		if (!el || translation) return;
		const grid = el.closest<HTMLElement>('.editor-grid') ?? el;
		const measure = () => {
			const bar = document.querySelector<HTMLElement>('[data-bar]')?.offsetHeight ?? 0;
			const top = bar + 24;
			// at the end of the page the column can go no lower than the grid's end
			const below = document.documentElement.scrollHeight - (grid.getBoundingClientRect().bottom + window.scrollY);
			el.style.setProperty('--side-top', `${top}px`);
			stuck = top + el.offsetHeight + Math.max(below, 24) <= window.innerHeight;
		};
		const watch = new ResizeObserver(measure);
		watch.observe(el);
		watch.observe(grid);
		window.addEventListener('resize', measure);
		return () => {
			watch.disconnect();
			window.removeEventListener('resize', measure);
		};
	});

	// a control that belongs to another form (Delete) changes nothing in the entry
	const ours = (e: Event) => (e.target as HTMLInputElement).form === formEl;

	/** Feature 022: what the form holds, so items can be added and moved in the page */
	const copy = () => structuredClone($state.snapshot(values)) as Values;
	// starts from the values (the server renders it before any effect runs), then follows them
	// svelte-ignore state_referenced_locally
	let current = $state<Values>(copy());
	// svelte-ignore state_referenced_locally
	let opened = $state<Record<string, string>>({ ...open });
	let first = true;
	$effect.pre(() => {
		const next = copy();
		const nextOpen = { ...open };
		if (first) return void (first = false);
		current = next;
		opened = nextOpen;
	});
	let formEl: HTMLFormElement | undefined = $state();
	const pending = new Set<Promise<unknown>>();

	/** take what was typed into the state, before the state changes the form */
	const sync = () => {
		if (formEl) current = readForm(fields, new FormData(formEl));
	};

	// Feature 016: say "Saving…" before the server answers, and keep what was
	// typed when it doesn't (FR-1602, FR-1603).
	const submit: SubmitFunction = async ({ cancel }) => {
		// Feature 055: a hard limit that isn't met: save nothing, and say what to fix
		checkLimits();
		if (save?.problems.length) {
			cancel();
			save.stopped = true;
			await showProblems();
			return;
		}
		save?.start();
		// Feature 022: a photo still being made smaller goes in its smaller form
		if (pending.size) await Promise.all(pending);
		return async ({ result, update }) => {
			if (result.type === 'error') return save?.failed(); // no answer: leave the form as it is
			// Feature 034: saved, the page reloads where it was, not at the top
			if (result.type === 'redirect' && new URL(result.location, location.href).pathname === location.pathname) {
				await goto(result.location, { reset: false, refreshAll: true, replace: true });
				return save?.done();
			}
			await update({ reset: false });
			if (result.type === 'failure' && serverProblems.length) await showProblems();
			if (result.type === 'failure') save?.failed();
			else save?.done();
		};
	};

	/** Feature 022: add, move, copy and remove items in the page (without JavaScript the server does it) */
	async function structure(e: MouseEvent) {
		const button = (e.target as Element).closest<HTMLButtonElement>('button[name="__op"]');
		if (!button || readOnly) return;
		const op = parseOp(button.value);
		if (!op) return;
		e.preventDefault();
		sync();
		const key = applyOp(fields, current, op);
		if (key) opened[op.path] = key;
		save?.changed();
		await tick();
		const list = button.closest('.items');
		if (op.action === 'up' || op.action === 'down') {
			// the row moved: keep the focus on its arrow, or the other one at the ends
			const row = [...(formEl?.querySelectorAll<HTMLButtonElement>('button[name="__op"]') ?? [])];
			const same = row.find((b) => b.value === button.value && !b.disabled);
			const other = row.find((b) => b.value === button.value.replace(op.action, op.action === 'up' ? 'down' : 'up'));
			(same ?? other)?.focus();
		} else if (key) {
			const input = formEl?.querySelector<HTMLElement>(`input[type="hidden"][value="${key}"] ~ details .item-body :is(input:not([type=hidden]), textarea, select)`);
			input?.focus();
		} else {
			list?.querySelector<HTMLElement>('.add .button')?.focus();
		}
	}

	function move(path: string, from: string, to: string) {
		sync();
		const found = findList(fields, current, path);
		if (!found) return;
		const items = found.items;
		const i = items.findIndex((it) => it[KEY] === from);
		const j = items.findIndex((it) => it[KEY] === to);
		if (i < 0 || j < 0) return;
		items.splice(j, 0, ...items.splice(i, 1));
		save?.changed();
	}

	/** Feature 014: these go to the details column, the rest stays in the main one */
	const DETAIL_TYPES = ['date', 'datetime', 'select', 'reference', 'boolean', 'number'];
	// Feature 035: a group with `side: true` goes there too, under the others
	const aside = (f: Field) => DETAIL_TYPES.includes(f.type) || (f.type === 'object' && !!f.side);
	const mainFields = $derived(translation ? [] : fields.filter((f) => !aside(f)));
	const detailFields = $derived(translation ? [] : [...fields.filter((f) => DETAIL_TYPES.includes(f.type)), ...fields.filter((f) => f.type === 'object' && f.side)]);

	const ctx: FormContext = $derived({
		errors,
		media,
		open: opened,
		// the first main field, when it is text, is the entry's title: large, and it wraps
		titleField: titled && mainFields[0]?.type === 'string' ? mainFields[0].name : undefined,
		pending,
		move,
		changed: () => save?.changed(),
		slug,
		readOnly
	});

	const hasFiles = (list: Field[]): boolean =>
		list.some((f) => f.type === 'image' || f.type === 'file' || hasFiles([...(f.fields ?? []), ...(f.types ?? []).flatMap((t) => t.fields)]));
</script>

<!-- Works as a plain HTML form; use:enhance only avoids the full page reload (FR-012).
     The click handler catches the structure buttons, which Enter and Space also click. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<form
	bind:this={formEl}
	id={formId}
	class="entry-form"
	method="POST"
	{action}
	use:enhance={submit}
	oninput={(e) => {
		if (ours(e)) save?.changed();
		checkLimits();
	}}
	onchange={(e) => ours(e) && save?.changed()}
	onclick={structure}
	novalidate
	enctype={hasFiles(fields) ? 'multipart/form-data' : undefined}
>
	<!-- one disabled fieldset turns every field read-only, and takes no room -->
	<fieldset class="lock" disabled={readOnly}>
	<div class="editor-main" class:untitled={!titled} class:translated={!!translation}>
		{#if errors._}<p class="notice" role="alert">{errors._}</p>{/if}
		{#if problems.length}<Problems items={problems} bind:box={problemsBox} />{/if}
		{#if sha !== undefined}<input type="hidden" name="sha" value={sha} />{/if}
		{#if translation}
			<Translations
				fields={translation.fields}
				values={current}
				{ctx}
				locales={translation.locales}
				source={translation.default}
				active={translation.active}
				onlyMissing={translation.onlyMissing}
				{content}
			/>
		{:else}
			<Fields fields={mainFields} values={current} {ctx} {content} />
		{/if}
	</div>
	{#if detailFields.length || side || writingState}
		<div class="editor-side" class:stuck bind:this={sideEl} data-side>
			{#if detailFields.length}
				<div class="editor-details" aria-label={t('entry.details')} role="group">
					<Fields fields={detailFields} values={current} {ctx} {content} />
				</div>
			{/if}
			{#if writingState}<WritingBox writing={writingState} />{/if}
			{@render side?.()}
		</div>
	{/if}
	</fieldset>
</form>

<style>
	.lock {
		display: contents;
		border: 0;
		margin: 0;
		padding: 0;
		min-width: 0;
	}

	/* Feature 014: the form's two columns are items of the page's .editor-grid */
	.entry-form {
		display: contents;
	}

	.editor-main.translated {
		max-width: none;
	}

	.editor-details :global(> .field:last-child) {
		margin-bottom: 0;
	}

	.editor-main:not(.untitled) :global(> .field:first-of-type input[type='text']) {
		font-family: var(--font-text);
		font-size: 1.9rem;
		font-weight: 600;
		line-height: 1.2;
		letter-spacing: -0.01em;
		padding-bottom: 0.5rem;
	}

	/* Soft: the title is large type on the page, not a box */
	:global([data-theme='soft']) .editor-main:not(.untitled) :global(> .field:first-of-type input[type='text']) {
		font-size: 1.9rem;
		min-height: 0;
		padding: 0;
		border: 0;
		background: transparent;
	}
</style>
