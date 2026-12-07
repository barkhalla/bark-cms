# Implementation Plan: Production Hardening

**Branch**: `011-production-hardening` | **Spec**: [spec.md](spec.md)

## Approach

- `src/lib/server/setup.ts`: `setupProblems()` returns the list of problems (empty = ready) and the mode (`local` | `github`). Local is allowed when `dev` (from `$app/environment`) is true or `BARK_LOCAL === '1'`.
- `src/hooks.server.ts`, in this order: security headers on every response → setup check (503) → size check (413) → existing sign-in and role checks.
- CSP through SvelteKit's `csp` option in `vite.config.ts` (`mode: 'auto'`): `default-src 'self'`, `script-src 'self'`, `style-src 'self' 'unsafe-inline'` (Svelte's `style:` and the `display: contents` wrapper), `img-src 'self' data:`, `form-action 'self'` plus the GitHub web origin (sign-in), `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`. The other headers are set in the hook.
- Size: `Content-Length` over 512 KB → 413 in the hook. Requests without a length are left to the adapter (adapter-node already caps at 512 KB, Netlify at 6 MB).
- `env.ts`: declare `BARK_LOCAL`. `bark dev` sets it too, so the intent is explicit.
- Tests: `features/hardening.feature` (@ui). A step starts an extra `node build` on port 4330 with the scenario's environment and checks status, body and headers with `fetch`. The shared local UI server gets `BARK_LOCAL=1`.

## Constitution check

- I (spec first): this plan follows the spec; scenarios are written and seen red first.
- IV (readable errors): 503 and 413 bodies are plain sentences.
- V (no JS needed): nothing here needs JS; the @js scenarios prove the CSP doesn't break the enhancement.
