import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { repoSettings } from '#lib/host.ts';
import type { Cookies } from '@sveltejs/kit';
import * as env from '$app/env/private';
import { resolve } from '$app/paths';
import type { GitHubRepo, Role } from './cms/index.ts';

export const SESSION_COOKIE = 'bark_session';

/** The CMS base path (feature 004), "" at the root. */
export const BASE = resolve('/').replace(/\/$/, '');
/** Cookies only go to the CMS, never to the public site on the same domain (FR-303). */
export const COOKIE_PATH = BASE || '/';
const SESSION_HOURS = 8; // like GitHub App user tokens

export interface Session {
	login: string;
	name: string;
	/** GitHub avatar URL (feature 018); missing in sessions from before it */
	avatar?: string | null;
	token: string;
	exp: number;
}

export interface User {
	login: string;
	name: string;
	avatar: string | null;
	role: Role;
	/** null in local mode */
	token: string | null;
	/** Feature 040: a demo visitor's id; they have no token and reach no GitHub */
	demo?: string;
}

/** GitHub mode when a repository is configured; otherwise local mode (FR-210). */
export function githubRepo(): GitHubRepo | null {
	// Feature 053: else the repository the host built from
	const settings = repoSettings(env, __BARK_HOST__);
	return settings && { ...settings, api: env.GITHUB_API_URL };
}

/** What each role may do. The server checks this on every request (FR-204). */
export function can(role: Role, action: 'content' | 'settings'): boolean {
	return action === 'content' || role === 'admin';
}

// --- encrypted session cookie (AES-256-GCM) ------------------------------------

function key() {
	if (!env.SESSION_SECRET) throw new Error('SESSION_SECRET is not set');
	return createHash('sha256').update(env.SESSION_SECRET).digest();
}

export function writeSession(cookies: Cookies, data: Omit<Session, 'exp'>, secure: boolean) {
	const session: Session = { ...data, exp: Date.now() + SESSION_HOURS * 3600_000 };
	const iv = randomBytes(12);
	const cipher = createCipheriv('aes-256-gcm', key(), iv);
	const body = Buffer.concat([cipher.update(JSON.stringify(session), 'utf8'), cipher.final()]);
	const value = Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
	cookies.set(SESSION_COOKIE, value, {
		path: COOKIE_PATH,
		httpOnly: true,
		sameSite: 'lax',
		secure,
		maxAge: SESSION_HOURS * 3600
	});
}

export function readSession(cookies: Cookies): Session | null {
	const value = cookies.get(SESSION_COOKIE);
	if (!value) return null;
	try {
		const raw = Buffer.from(value, 'base64url');
		const decipher = createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12));
		decipher.setAuthTag(raw.subarray(12, 28));
		const json = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
		const session = JSON.parse(json) as Session;
		return session.exp > Date.now() ? session : null;
	} catch {
		return null; // tampered or old cookie
	}
}

export function clearSession(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE, { path: COOKIE_PATH });
}
