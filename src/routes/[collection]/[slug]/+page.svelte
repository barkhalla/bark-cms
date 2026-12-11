<script lang="ts">
	import { resolve } from '$app/paths';
	import Avatar from '#lib/components/Avatar.svelte';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import PageBar from '#lib/components/PageBar.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import { SaveState } from '#lib/save-state.svelte.ts';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';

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
	const names = (people: { name: string }[]) =>
		people.length === 1 ? people[0].name : `${people.slice(0, -1).map((p) => p.name).join(', ')} and ${people.at(-1)!.name}`;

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
			{#if save.ready}
				<span data-save-status role={save.step === 'failed' ? 'alert' : 'status'} class:failed={save.step === 'failed'}>{save.status}</span>
			{:else if pending}
				<span data-save-status role="status">Not saved yet.</span>
			{:else if data.saved && !errors}
				<span data-save-status role="status">Saved.</span>
			{/if}
		{/snippet}
		{#snippet actions()}
			{#if !readOnly}<SaveButton state={save} form="entry-form" />{/if}
		{/snippet}
	</PageBar>

	{#if others.length}
		<div class="presence" class:locked={readOnly} data-presence role="status">
			<span class="faces">
				{#each others as person (person.login)}<Avatar name={person.name} avatar={person.avatar} size={28} />{/each}
			</span>
			{#if readOnly}
				<p>
					<strong>{names(others)} {others.length === 1 ? 'is' : 'are'} editing this entry.</strong>
					It is open read-only, so you don't overwrite each other.
				</p>
				<a class="edit-anyway" href="?edit=1">Edit anyway</a>
			{:else}
				<p>
					<strong>{names(others)} {others.length === 1 ? 'is' : 'are'} also editing this entry.</strong>
					Whoever saves second will be asked to reload first.
				</p>
			{/if}
		</div>
	{/if}

	{#if conflicted}
		<div class="presence conflict" data-conflict role="alert">
			{#if conflict}
				<span class="faces"><Avatar name={conflict.name} avatar={conflict.avatar} size={28} /></span>
				<p>
					<strong>{conflict.name} changed this entry {conflict.ago}</strong>, after you opened it, so your save was
					stopped. Your changes are still below: copy what you need, then reload.
				</p>
			{:else}
				<p>
					<strong>This entry was changed by someone else</strong> after you opened it, so your save was stopped. Your
					changes are still below: copy what you need, then reload.
				</p>
			{/if}
			<a class="edit-anyway" href={resolve('/[collection]/[slug]', { collection: data.collection.name, slug: data.entry.slug })} target="_blank" rel="noopener">Open the latest version</a>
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
		/>

		<div class="editor-meta" data-details>
			{#if data.translation}
				<p class="file">
					<span class="caption">Files</span>
					{#each data.translation.files as f (f.code)}<code>/{f.path}</code>{#if !f.exists}<span class="muted"> · saving creates it</span>{/if}<br />{/each}
				</p>
			{:else if data.page}
				<p class="file"><span class="caption">File</span> <code>/{data.page.file}</code></p>
				{#if !data.page.exists}<p class="muted small">This file doesn’t exist yet. Saving creates it.</p>{/if}
			{:else}
				<p class="file"><span class="caption">File</span> <code>/{data.collection.folder}/{data.entry.slug}.md</code></p>
			{/if}

			{#if !readOnly && !data.page}<form method="POST" action="?/delete" class="danger">
				<label>
					<input type="checkbox" name="confirm" value="yes" />
					Yes, delete “{data.entry.title}”.
				</label>
				{#if deleteError}<p class="error" role="alert">{deleteError}</p>{/if}
				<button type="submit" class="quiet">Delete entry</button>
			</form>{/if}
		</div>
	</div>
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
</style>
