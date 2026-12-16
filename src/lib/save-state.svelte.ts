/**
 * Feature 016: where an entry stands while it is edited and saved. Shared by
 * the form (which reports typing and the server's answer) and the top bar
 * (which shows it). Only used once JavaScript runs; without it the page works
 * as a plain form (Constitution V).
 */
import type { Problem } from '#lib/limits.ts';

export type SaveStep = 'clean' | 'dirty' | 'saving' | 'saved' | 'failed';

const SAVED_FOR_MS = 2000;

export class SaveState {
	step = $state<SaveStep>('clean');
	/** false until the app runs in the browser */
	ready = $state(false);
	/** Feature 055: the fields whose hard limit isn't met */
	problems = $state<Problem[]>([]);
	/** Feature 055: Save was pressed while there were problems, so nothing was saved */
	stopped = $state(false);
	#typedWhileSaving = false;
	#timer: ReturnType<typeof setTimeout> | undefined;

	changed() {
		if (this.step === 'saving') this.#typedWhileSaving = true;
		else this.#set('dirty');
	}

	start() {
		this.#typedWhileSaving = false;
		this.#set('saving');
	}

	done() {
		if (this.#typedWhileSaving) return this.#set('dirty');
		this.flash();
	}

	/** "Saved" for a moment, then back to "nothing changed" */
	flash() {
		this.#set('saved');
		this.#timer = setTimeout(() => this.step === 'saved' && this.#set('clean'), SAVED_FOR_MS);
	}

	failed() {
		this.#set('failed');
	}

	#set(step: SaveStep) {
		clearTimeout(this.#timer);
		this.step = step;
	}

	/** Feature 029: the key of the status text; the page translates it */
	get status() {
		return `save.${this.step}` as const;
	}
}
