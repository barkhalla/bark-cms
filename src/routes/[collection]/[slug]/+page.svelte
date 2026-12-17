<script lang="ts">
	import { resolve } from '$app/paths';
	import Avatar from '#lib/components/Avatar.svelte';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import PageBar from '#lib/components/PageBar.svelte';
	import LimitStatus from '#lib/components/LimitStatus.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import { SaveState } from '#lib/save-state.svelte.ts';
	import { onMount } from 'svelte';
	import { ui } from '#lib/ui/context.ts';
	import { remember } from '#lib/recent.ts';
	import type { PageProps } from './$types';
	import { page } from '$app/state';

	let { data, form }: PageProps = $props();

	let values = $derived((form && 'values' in form && form.values) || data.values);
	let errors = $derived(form && 'errors' in form ? form.errors : undefined);
	// Feature 022: after an add or move button without JavaScript, the change isn't saved yet
	let open = $derived(form && 'open' in form ? form.open : undefined);
	let pending = $derived(!!form && 'pending' in form);
	let deleteError = $derived(form && 'deleteError' in form ? form.deleteError : undefined);
	// Feature 018: a refused save says who saved in between (null: we can't tell)
	let conflicted = $derived(!!form && 'conflict' in form);
	type Conflict = { name: string; avatar: string | null; ago: string };
	let conflict = $derived(form && 'conflict' in form ? (form.conflict as Conflict | null) : null);

	// Feature 018: the others editing this entry, renewed while the page is open
	// from the server on load (so it works without JavaScript), then from each renewal
	let others = $derived<{ login: string; name: string; avatar: string | null }[]>(data.presence?.editing ?? []);
	const readOnly = $derived(!!data.presence?.readOnly);
	const i = ui();
	const t = i.t;
	// "Ana, Ben and Cleo", in the interface language
	const names = (people: { name: string }[]) => new Intl.ListFormat(i.lang, { type: 'conjunction' }).format(people.map((p) => p.name));

	$effect(() => {
		const presence = data.presence;
		if (!presence || presence.readOnly) return; // reading doesn't count as editing
		const url = resolve('/[collection]/[slug]/presence', { collection: data.collection.name, slug: data.entry.slug });
		const renew = async () => {
			const res = await fetch(url, { method: 'POST', body: new FormData() }).catch(() => null);
			if (res?.ok) others = (await res.json()).editing;
		};
		const bye = () => {
			const body = new FormData();
			body.set('leave', '1');
			navigator.sendBeacon(url, body);
		};
		const timer = setInterval(renew, presence.renewMs);
		addEventListener('pagehide', bye);
		return () => {
			clearInterval(timer);
			removeEventListener('pagehide', bye);
			bye(); // another entry, or away from the editor
		};
	});

	// Feature 030: for the home page's "Continue" and "Your last pages"
	$effect(() => {
		remember({
			href: resolve('/[collection]/[slug]', { collection: data.collection.name, slug: data.entry.slug }),
			label: data.entry.title,
			collection: data.collection.label
		});
	});

	// Feature 059: the languages an entry is written in; any but the default can go alone
	const written = $derived(data.translation && !data.page ? data.translation.files.filter((f) => f.exists) : []);
	const deletable = $derived(written.length > 1 ? written.filter((f) => f.code !== data.translation?.default) : []);
	const and = (labels: string[]) => new Intl.ListFormat(i.lang, { type: 'conjunction' }).format(labels);
	const deletedLanguage = $derived(data.translation && !data.page ? data.translation.locales.find((l) => l.code === page.url.searchParams.get('deleted')) : undefined);

	// Feature 016
	const save = new SaveState();
	onMount(() => {
		save.ready = true;
		if (data.saved) save.flash(); // arriving from a save (or from "New entry")
		else if (pending) save.changed(); // a button was used before the page was ready: not saved yet
	});
</script>

<div data-editor>
	<PageBar>
		{#snippet where()}
			{#if data.page}
				<span>{data.collection.label}</span>
			{:else}
				<a href={resolve('/[collection]', { collection: data.collection.name })}>{data.collection.label}</a>
			{/if}
			<span aria-hidden="true">/</span>
			<h1>{data.entry.title}</h1>
		{/snippet}
		{#snippet status()}
			<!-- Feature 058: one live region that stays; only its text changes, and a failure is said at once -->
			<span data-save-status role="status" aria-live={save.step === 'failed' ? 'assertive' : undefined} class:failed={save.step === 'failed'}>
				{#if save.ready}
					{#if save.problems.length && save.step !== 'saving'}<LimitStatus {save} />{:else}{t(save.status)}{/if}
				{:else if pending}{t('save.notYet')}{:else if data.saved && !errors}{t('save.savedDot')}{/if}
			</span>
		{/snippet}
		{#snippet actions()}
			{#if !readOnly}<SaveButton state={save} form="entry-form" />{/if}
		{/snippet}
	</PageBar>

	{#if deletedLanguage}<p class="deleted" role="status">{t('entry.languageDeleted', { language: deletedLanguage.label })}</p>{/if}

	{#if others.length}
		<div class="presence" class:locked={readOnly} data-presence role="status">
			<span class="faces">
				{#each others as person (person.login)}<Avatar name={person.name} avatar={person.avatar} size={28} />{/each}
			</span>
			{#if readOnly}
				<p>
					<strong>{t('presence.editingThis', { names: names(others), n: others.length })}</strong>
					{t('presence.readOnly')}
				</p>
				<a class="edit-anyway" href="?edit=1">{t('presence.editAnyway')}</a>
			{:else}
				<p>
					<strong>{t('presence.alsoEditing', { names: names(others), n: others.length })}</strong>
					{t('presence.secondReloads')}
				</p>
			{/if}
		</div>
	{/if}

	{#if conflicted}
		<div class="presence conflict" data-conflict role="alert">
			{#if conflict}
				<span class="faces"><Avatar name={conflict.name} avatar={conflict.avatar} size={28} /></span>
				<p>
					<strong>{t('conflict.changedBy', { name: conflict.name, ago: conflict.ago })}</strong>{t('conflict.after')}
				</p>
			{:else}
				<p>
					<strong>{t('conflict.changed')}</strong>{t('conflict.after')}
				</p>
			{/if}
			<a class="edit-anyway" href={resolve('/[collection]/[slug]', { collection: data.collection.name, slug: data.entry.slug })} target="_blank" rel="noopener">{t('conflict.openLatest')}</a>
		</div>
	{/if}

	<div class="editor-grid" class:translated={!!data.translation}>
		<EntryForm
			fields={data.fields}
			{values}
			{errors}
			{open}
			action="?/save"
			sha={data.entry.sha}
			media={data.media}
			{save}
			{readOnly}
			titled={!data.page}
			translation={data.translation}
			slug={data.entry.slug}
			writing={data.writing}
			content={data.content}
		>
			{#snippet side()}
				<div class="editor-meta" data-details>
				{#if data.translation}
					<p class="file">
						<span class="caption">{t('entry.files')}</span>
						{#each data.translation.files as f (f.code)}<code>/{f.path}</code>{#if !f.exists}<span class="muted"> · {t('entry.savingCreatesIt')}</span>{/if}<br />{/each}
					</p>
				{:else if data.page}
					<p class="file"><span class="caption">{t('entry.file')}</span> <code>/{data.page.file}</code></p>
					{#if !data.page.exists}<p class="muted small">{t('entry.noFileYet')}</p>{/if}
				{:else}
					<p class="file"><span class="caption">{t('entry.file')}</span> <code>/{data.collection.folder}/{data.entry.slug}.md</code></p>
				{/if}

				{#if !readOnly && !data.page}<div class="danger">
					<!-- Feature 059: one language of an entry in several, or every language -->
					{#if deletable.length}
						<fieldset class="which">
							<legend class="visually-hidden">{t('entry.deleteWhich')}</legend>
							{#each deletable as f (f.code)}
								<label><input type="radio" name="only" value={f.code} form="delete-entry" checked={f.code === data.translation?.active} /> {t('entry.deleteOnly', { language: f.label })}</label>
							{/each}
							<label><input type="radio" name="only" value="" form="delete-entry" checked={!deletable.some((f) => f.code === data.translation?.active)} /> {and(written.map((f) => f.label))}</label>
						</fieldset>
					{/if}
					<label>
						<input type="checkbox" name="confirm" value="yes" form="delete-entry" />
						{t('entry.confirmDelete', { title: data.entry.title })}
					</label>
					{#if deleteError}<p class="error" role="alert">{deleteError}</p>{/if}
					<button type="submit" class="quiet" form="delete-entry">{t('entry.delete')}</button>
				</div>{/if}
				</div>
			{/snippet}
		</EntryForm>
	</div>
	<!-- its controls sit in the entry form's column and point here with form= -->
	{#if !readOnly && !data.page}<form id="delete-entry" method="POST" action="?/delete" hidden></form>{/if}
</div>

<style>
	h1 {
		display: inline;
		margin: 0;
		font-size: inherit;
		font-weight: 400;
		letter-spacing: 0;
		color: var(--ink);
	}


	/* Feature 018: who else is here, above the fields */
	.presence {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
		margin: 1.5rem 0 0;
		padding: 0.75rem 1rem;
		border: 1px solid var(--soft);
		border-radius: var(--radius);
		background: var(--sidebar-bg);
	}

	.presence.locked {
		border-color: var(--rule);
	}

	.presence + .presence {
		margin-top: 0.75rem;
	}

	.presence.conflict {
		border-color: var(--error);
	}

	.presence p {
		flex: 1 1 18rem;
		margin: 0;
		font-size: 0.95rem;
	}

	.faces {
		display: flex;
	}

	.faces > :global(* + *) {
		margin-left: -0.4rem;
		box-shadow: 0 0 0 2px var(--paper);
	}

	.edit-anyway {
		font-family: var(--font-ui);
		font-size: var(--ui-size);
		white-space: nowrap;
	}

	.failed {
		color: var(--error);
		font-style: normal;
	}

	/* Feature 024: both languages need the width; the files go below */
	.editor-grid.translated {
		display: block;
	}

	.editor-grid.translated :global(.editor-side) {
		padding: 0;
		border: 0;
	}

	.editor-grid.translated .editor-meta {
		margin-top: 2.5rem;
		padding: 1.5rem 0 0;
		border-left: 0;
		border-top: 1px solid var(--soft);
	}

	.file {
		margin: 0 0 1.5rem;
		font-size: 0.85rem;
		overflow-wrap: anywhere;
	}

	.caption {
		display: block;
		margin-bottom: 0.25rem;
		font-family: var(--font-ui);
		font-size: 0.7rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.danger {
		padding-top: 1.25rem;
		border-top: 1px solid var(--soft);
		font-size: 0.9rem;
	}

	.danger label {
		margin-bottom: 0.75rem;
	}

	/* Feature 059 */
	.which {
		display: grid;
		gap: 0.6rem;
		margin: 0 0 1rem;
		padding: 0;
		border: 0;
	}

	.which label {
		margin: 0;
	}

	/* the same box and gap as the checkbox under it, so the labels start on one line */
	.which input {
		accent-color: var(--ink);
		width: 1rem;
		height: 1rem;
		margin: 0 0.5rem 0 0;
		vertical-align: -0.1rem;
	}

	.deleted {
		margin: 1.5rem 0 0;
		font-family: var(--font-ui);
		font-size: var(--ui-size);
		color: var(--muted);
	}

</style>
