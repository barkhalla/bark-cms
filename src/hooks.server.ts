import { isRedirect, redirect, type RequestEvent } from "@sveltejs/kit";
import type { Handle, HandleServerError } from "@sveltejs/kit/hooks";
import { resolve as resolvePath } from "$app/paths";
import * as env from "$app/env/private";
import {
  BASE,
  can,
  clearSession,
  githubRepo,
  readSession,
} from "#lib/server/auth.ts";
import { DEFAULT_LOOK, type Look } from "#lib/server/cms/config.ts";
import { clearPresence } from "#lib/server/presence.ts";
import { demoBase, readDemo } from "#lib/server/demo.ts";
import { fromBrowser } from "#lib/ui/index.ts";
import {
  ConfigError,
  fetchRole,
  GitHubAuthError,
  whyNoAccess,
} from "#lib/server/cms/index.ts";
import {
  checkSetup,
  MAX_REQUEST_BYTES,
  MAX_UPLOAD_REQUEST_BYTES,
  SECURITY_HEADERS,
} from "#lib/server/setup.ts";

const PUBLIC = ["/auth/"];
/** Feature 025: bark dev, a form with a file for the bucket */
const LOCAL_UPLOAD_REQUEST_BYTES = 1024 * 1024 * 1024;

const lookAttributes = (look: Look = DEFAULT_LOOK) =>
  `data-theme="${look.theme}" data-appearance="${look.appearance}"`;

const text = (status: number, body: string) =>
  new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });

let reported = false;

/**
 * Feature 011: security headers on every response, including redirects and
 * errors, then the setup and size checks, then sign-in (`guard`).
 */
export const handle: Handle = async (input) => {
  let response: Response;
  // Feature 015: the look goes on <html>, so the first paint is right (FR-1503)
  const resolve: typeof input.resolve = (event, opts) =>
    input.resolve(event, {
      ...opts,
      transformPageChunk: ({ html }) =>
        html.replace("%bark.look%", lookAttributes(event.locals.look)).replace("%bark.lang%", event.locals.lang ?? "en"),
    });
  // Feature 029: the browser's language, if Bark has it. The root layout puts the
  // site's language (Settings → Appearance) first, and English last.
  input.event.locals.lang = fromBrowser(input.event.request.headers.get("accept-language"));
  try {
    response = await guard({ ...input, resolve });
  } catch (e) {
    if (!isRedirect(e)) throw e;
    response = new Response(null, {
      status: e.status,
      headers: { Location: e.location },
    });
  }
  // Feature 025: the page may upload to the bucket and play files from it
  const bucket = input.event.locals.bucket;
  const csp = response.headers.get("content-security-policy");
  if (bucket && csp) {
    const upload = csp.replace(/connect-src ([^;]*)/, `connect-src $1 ${bucket.endpoint}`);
    // Feature 038: a private bucket only takes uploads; nothing is shown from it
    response.headers.set(
      "content-security-policy",
      bucket.publicUrl
        ? upload
            .replace(/img-src ([^;]*)/, `img-src $1 ${bucket.publicUrl}`)
            .concat(`; media-src 'self' ${bucket.publicUrl}`)
        : upload,
    );
  }
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!response.headers.has(name)) response.headers.set(name, value);
  }
  return response;
};

/**
 * Every request passes here first (FR-201, FR-204, FR-207):
 * local mode → admin; GitHub mode → valid session + current role from GitHub.
 */
const guard: Handle = async ({ event, resolve }) => {
  // Fail closed (FR-1101, FR-1102): a missing setting never opens the CMS.
  const setup = checkSetup();
  if (setup.problems.length) {
    if (!reported)
      console.error(`[bark] not set up:\n- ${setup.problems.join("\n- ")}`);
    reported = true;
    return text(
      503,
      `Bark is not set up yet.\n\n- ${setup.problems.join("\n- ")}\n`,
    );
  }
  // Feature 054: no GitHub App yet: every page leads to the screen that creates it
  if (setup.firstRun) return firstRun(event, resolve);

  // FR-1104: refuse oversized requests before any handler reads them.
  // FR-908: forms with a file (images, feature 009) may be larger.
  const length = Number(event.request.headers.get("content-length") ?? 0);
  const upload = (event.request.headers.get("content-type") ?? "").startsWith("multipart/form-data");
  // Feature 025: on your own computer (bark dev) a form may carry a song for the bucket
  const local = !githubRepo();
  const limit = upload ? (local ? LOCAL_UPLOAD_REQUEST_BYTES : MAX_UPLOAD_REQUEST_BYTES) : MAX_REQUEST_BYTES;
  if (length > limit) {
    return text(
      413,
      `This request is too large (${Math.ceil(length / 1024)} KB, the limit is ${Math.floor(limit / 1024)} KB).`,
    );
  }

  const repo = githubRepo();
  // Path inside the CMS: "/admin/posts" → "/posts" (feature 004)
  const path = event.url.pathname.slice(BASE.length) || "/";

  if (!repo) {
    event.locals.user = {
      login: "local",
      name: "Local",
      avatar: null,
      role: "admin",
      token: null,
    };
    return resolve(event);
  }

  event.locals.user = null;
  if (PUBLIC.some((p) => path.startsWith(p))) return resolve(event);

  // Tests only (feature 018): the test server runs every scenario in one process
  if (process.env.BARK_TEST_HOOKS === "1" && path === "/__test/reset") {
    await clearPresence();
    return new Response(null, { status: 204 });
  }

  const isRead =
    event.request.method === "GET" || event.request.method === "HEAD";
  const next = encodeURIComponent(event.url.pathname + event.url.search);
  const signin = resolvePath("/auth/signin");

  const session = readSession(event.cookies);

  // Feature 040: a demo visitor (auth/demo gave them the cookie) gets their own copy;
  // a signed-in person keeps their real session.
  const demo = session ? null : readDemo(event.cookies);
  const base = demo ? await demoBase() : null;
  if (demo && base) {
    event.locals.user = { login: "visitor", name: "Visitor", avatar: null, role: "admin", token: null, demo };
    event.locals.demoBase = base;
    return resolve(event);
  }

  if (!session) {
    // Writes without a session are refused; nothing reaches an action.
    redirect(303, `${signin}?next=${next}${isRead ? "" : "&expired=1"}`);
  }

  // Ask GitHub on every request, so removed access applies immediately.
  let role;
  try {
    role = await fetchRole(repo, session.token);
  } catch (e) {
    if (!(e instanceof GitHubAuthError)) throw e;
    clearSession(event.cookies);
    redirect(303, `${signin}?next=${next}&expired=1`);
  }
  if (!role) {
    clearSession(event.cookies);
    redirect(303, `${signin}?error=${await whyNoAccess(repo, session.token)}`);
  }

  event.locals.user = {
    login: session.login,
    name: session.name,
    avatar: session.avatar ?? null,
    role,
    token: session.token,
  };

  // Actions are blocked here; pages get a styled 403 from settings/+layout.server.ts.
  if (path.startsWith("/settings") && !isRead && !can(role, "settings")) {
    return text(403, "You don't have permission to change the configuration");
  }

  return resolve(event);
};

async function firstRun(event: RequestEvent, resolve: Parameters<Handle>[0]["resolve"]) {
  const screen = resolvePath("/auth/setup");
  if (!event.url.pathname.startsWith(screen)) redirect(303, screen);
  event.locals.user = null;
  const response = await resolve(event);
  // The button posts to GitHub; the values on the page are shown once
  const csp = response.headers.get("content-security-policy");
  if (csp) response.headers.set("content-security-policy", csp.replace(/form-action ([^;]*)/, `form-action $1 ${new URL(env.GITHUB_WEB_URL).origin}`));
  response.headers.set("cache-control", "no-store");
  return response;
}

// Constitution IV: configuration problems are shown as readable messages,
// even when a page's load function hits them. Everything else keeps
// SvelteKit's defaults.
export const handleError: HandleServerError = ({ kind, error }) => {
  if (kind !== "unknown") return;
  if (error instanceof ConfigError) return { message: error.message };
  console.error(error); // our own hook replaces SvelteKit's default logging
};
