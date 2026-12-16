import { dev } from "$app/env";
import * as env from "$app/env/private";
import { githubRepo } from "./auth.ts";

/** Requests larger than this are refused before any handler runs (FR-1104). */
export const MAX_REQUEST_BYTES = 512 * 1024;
/** Feature 009 (FR-908): a request that carries an image: 4 MB plus room for the other fields. */
export const MAX_UPLOAD_REQUEST_BYTES = 4 * 1024 * 1024 + 64 * 1024;
const MIN_SECRET_LENGTH = 32;

/** Feature 054: `firstRun` when the repository is known and none of the app's values are set yet */
export type Setup = { mode: "local" | "github"; problems: string[]; firstRun?: boolean };

/**
 * Which mode Bark runs in, and what's wrong with its configuration (FR-1101, FR-1102).
 * Fails closed: without GITHUB_REPO, local mode (everyone is admin) is only
 * allowed under the Vite dev server (`bark dev`) or with BARK_LOCAL=1.
 * Messages name variables, never their values.
 */
export function checkSetup(): Setup {
  if (!githubRepo()) {
    if (dev || env.BARK_LOCAL === "1") return { mode: "local", problems: [] };
    return {
      mode: "local",
      problems: [
        'GITHUB_REPO is not set. Set it to "owner/name" of the content repository (on Netlify, Vercel and AWS Amplify Bark finds it when the site is built from GitHub), or set BARK_LOCAL=1 to edit a local folder without sign-in (only on your own machine).',
      ],
    };
  }
  if (!env.GITHUB_CLIENT_ID && !env.GITHUB_CLIENT_SECRET && !env.SESSION_SECRET)
    return { mode: "github", problems: [], firstRun: true };
  const problems: string[] = [];
  if (!env.GITHUB_CLIENT_ID) problems.push("GITHUB_CLIENT_ID is not set.");
  if (!env.GITHUB_CLIENT_SECRET)
    problems.push("GITHUB_CLIENT_SECRET is not set.");
  if (!env.SESSION_SECRET) problems.push("SESSION_SECRET is not set.");
  else if (env.SESSION_SECRET.length < MIN_SECRET_LENGTH)
    problems.push(
      `SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters (e.g. \`openssl rand -base64 32\`).`,
    );
  return { mode: "github", problems };
}

/** Headers for every response of the CMS (FR-1103). The CSP comes from SvelteKit's `csp` option. */
export const SECURITY_HEADERS: Record<string, string> = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "X-Robots-Tag": "noindex, nofollow",
};
