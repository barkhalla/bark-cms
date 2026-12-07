# Tasks: Production Hardening

- [x] T1101 `features/hardening.feature` + `features/steps/hardening.steps.ts`; run, see red
- [x] T1102 `BARK_LOCAL` in `src/env.ts`; shared UI local server and `bark dev` set it
- [x] T1103 `src/lib/server/setup.ts` with `setupProblems()`; 503 in the hook (US1, US2)
- [x] T1104 Security headers in the hook + `csp` in `vite.config.ts` (US3)
- [x] T1105 413 for requests over 512 KB (US4)
- [x] T1106 README: "Security" section (sanitize HTML, headers, fail closed) + real-GitHub checklist in `quickstart.md`
- [x] T1107 All suites green (default, github, ui, ui with `BARK_BASE_PATH=/admin`, cli)
