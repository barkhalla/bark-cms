import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { After, Given, Then, When, type DataTable } from "@cucumber/cucumber";
import { BASE_PATH } from "../support/browser";
import type { BarkWorld } from "../support/world";

/**
 * Feature 011: talk to the built server with plain HTTP, so we can see
 * status codes and headers. "On that server" means an extra `node build`
 * started with exactly the scenario's environment (no BARK_LOCAL, no GitHub
 * settings unless the table gives them).
 */
const EXTRA_PORT = 4330;
const EXTRA_ORIGIN = `http://localhost:${EXTRA_PORT}`;
let extra: ChildProcess | undefined;

const COLLECTIONS: Record<string, string> = {
  "Blog posts": "posts",
  Pages: "pages",
};

// Headers of the last response; status and body go to the World like ui.steps.ts.
const headers = new WeakMap<BarkWorld, Headers>();

Given(
  "a CMS server started with:",
  async function (this: BarkWorld, table: DataTable) {
    const env: Record<string, string> = {
      PATH: process.env.PATH ?? "",
      PORT: String(EXTRA_PORT),
      ORIGIN: EXTRA_ORIGIN,
    };
    for (const { variable, value } of table.hashes()) env[variable] = value;
    extra = spawn("node", ["build"], {
      env,
      stdio: ["ignore", "ignore", "ignore"],
    });
    for (let i = 0; i < 50; i++) {
      try {
        await fetch(EXTRA_ORIGIN, { redirect: "manual" });
        return;
      } catch {
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    throw new Error("The extra CMS server did not start");
  },
);

After({ tags: "@F011" }, async function () {
  if (!extra) return;
  const stopped = new Promise((r) => extra!.once("exit", r));
  extra.kill();
  await stopped;
  extra = undefined;
});

async function request(
  world: BarkWorld,
  origin: string,
  path: string,
  init?: RequestInit,
) {
  const response = await fetch(origin + BASE_PATH + path, {
    redirect: "manual",
    ...init,
  });
  headers.set(world, response.headers);
  world.lastStatus = response.status;
  world.lastBody = await response.text();
}

function post(
  world: BarkWorld,
  origin: string,
  label: string,
  title: string,
  body = "",
) {
  const form = new URLSearchParams({ title, body });
  return request(world, origin, `/${COLLECTIONS[label]}/new`, {
    method: "POST",
    // SvelteKit refuses cross-site form posts; a browser on the CMS sends its own origin.
    headers: {
      origin,
      accept: "text/html",
      "content-type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });
}

When("anyone opens the CMS", function (this: BarkWorld) {
  return request(this, this.origin, "/");
});

When(
  "anyone opens {string} in the CMS",
  function (this: BarkWorld, path: string) {
    return request(this, this.origin, path);
  },
);

When("anyone opens the CMS on that server", function (this: BarkWorld) {
  return request(this, EXTRA_ORIGIN, "/");
});

When(
  "anyone posts a new {string} entry titled {string} on that server",
  function (this: BarkWorld, label: string, title: string) {
    return post(this, EXTRA_ORIGIN, label, title);
  },
);

When(
  "anyone posts a new {string} entry titled {string} with a body of {int} KB",
  function (this: BarkWorld, label: string, title: string, kb: number) {
    return post(this, this.origin, label, title, "x".repeat(kb * 1024));
  },
);

Then(
  "the response status is {int}",
  function (this: BarkWorld, status: number) {
    assert.equal(this.lastStatus, status, this.lastBody?.slice(0, 300));
  },
);

Then(
  "the response does not contain {string}",
  function (this: BarkWorld, text: string) {
    assert.ok(!this.lastBody?.includes(text), `Did not expect "${text}"`);
  },
);

Then(
  "the response header {string} contains {string}",
  function (this: BarkWorld, name: string, value: string) {
    const header = headers.get(this)?.get(name) ?? "";
    assert.ok(header.includes(value), `${name}: "${header}" lacks "${value}"`);
  },
);

Then(
  "the response header {string} is {string}",
  function (this: BarkWorld, name: string, value: string) {
    assert.equal(headers.get(this)?.get(name), value);
  },
);
