# Code0 usage log

This log records the Code0 activities for which prompts and outcomes are available. The activity numbers below are **log entry numbers**, not official checkpoint numbers from `docs/CODE0_CHECKPOINTS.md`.

Record dates/times and screenshots from your own Code0 session if the assessor requires them. Do not invent timestamps. The current archive contains no Code0 screenshots.

## Activity 1 — Investigating the missing Express root route

- **Official checkpoint:** Additional debugging activity; not one of the five prescribed checkpoint tasks.
- **Files inspected:** `server/app.js`, `server/index.js` (as referenced in the Code0 investigation), `server/middleware/errorHandler.js`, `server/tests/repositories.api.test.js`.
- **Prompt used:**

  > I'm debugging a real issue in my DevTrack Express backend. When I visit `http://localhost:5000/`, I receive a route-not-found response instead of the expected health-check response. Investigate the existing backend code, identify why GET / returns 404, check route registration and 404 middleware placement, check whether a health-check route exists under another path, and suggest the smallest correct fix. Do not rewrite the backend.

- **Recorded Code0 findings:** The API router was mounted at `/api`; the existing health endpoint was `GET /api/health`; there was no root-level `GET /` route. Code0 suggested adding the root route in `server/app.js` before mounting `/api`.
- **Independent verification recorded:** Reviewed route registration and middleware order and checked the existing health endpoint. The later implementation/test activity verified the root endpoint.
- **Decision:** Accepted the minimal root-route approach; did not change existing API routes or middleware order during this investigation.
- **Outcome:** Cause identified. This entry records investigation only; the code change is recorded separately below.

## Activity 2 — Adding and testing the root endpoint

- **Official checkpoint:** Additional implementation activity; not one of the five prescribed checkpoint tasks.
- **Files changed:** `server/app.js`, `server/tests/repositories.api.test.js`.
- **Prompt used:**

  > Add a root GET route in `server/app.js` before `app.use('/api', routes)`, returning `{ success: true, data: { name: 'DevTrack API', health: '/api/health' } }`. Add one test in `server/tests/repositories.api.test.js` checking that GET / returns 200 and `data.health` equals `/api/health`. Run `npm test`, show the full output, and provide a diff of every changed file. Do not modify environment files or dependencies.

- **Recorded Code0 changes:** Added the root GET endpoint and a corresponding Supertest test. Existing API routing, not-found middleware and error-handler order were preserved.
- **Independent verification recorded:** Reviewed the Git diff and Jest output.
- **Decision:** Accepted the two requested changes. No additional files or dependencies were changed for this activity.
- **Outcome:** `npm test` reported **5 test suites passed and 82 tests passed**.

## Activity 3 — Investigating the MongoDB Atlas startup failure

- **Official checkpoint:** This was an attempt at **Checkpoint 5 (Debugging a real error)**.
- **Files inspected:** `server/config/db.js`, `server/server.js`, `server/config/env.js`.
- **Prompt used:**

  > My Express server fails to start with the error: "Could not connect to any servers in your MongoDB Atlas cluster." Explain the likely causes in order of probability, how I can identify which cause applies, and the exact fix. Also explain why the server exits instead of starting without a database.

- **Recorded Code0 findings:** Suggested checking the Atlas IP access list, cluster status, connection-string hostname, DNS/network/firewall/VPN and database credentials. It explained that `server.js` awaits `connectDB()` before calling `app.listen()` and exits with status 1 when startup fails.
- **Independent verification recorded:** Ran `npm run dev` in `server/`, observed an Atlas server-selection/connection error, and reviewed the startup sequence.
- **Decision:** Used the diagnosis as troubleshooting guidance. No backend code change was made because the exact network/configuration cause was not established.
- **Outcome:** The startup failure was reproduced, but the exact cause was **not conclusively identified** and a successful Atlas connection was **not verified**. This is an attempted Checkpoint 5, not a completed/fixed database integration test.

## Activity 4 — Resolving the Windows Rollup native-module build block

- **Official checkpoint:** Additional environment/build troubleshooting activity; not one of the prescribed checkpoint tasks.
- **Files changed:** `client/package.json`, `client/package-lock.json` (the lockfile was regenerated during reinstall).
- **Prompt used:**

  > In the client folder, the build fails with "An Application Control policy has blocked this file ... rollup.win32-x64-msvc.node". Add `"overrides": { "rollup": "npm:@rollup/wasm-node" }` to `client/package.json` as a new top-level key after devDependencies. Delete `client/node_modules` and `client/package-lock.json`, run `npm install`, then run `npm run build`. Show the full output of each command. Do not change any other file or disable Windows security settings. If the build fails, show the exact error and stop.

- **Recorded Code0 changes/actions:** Added the Rollup WASM override, removed the client dependency directory and lockfile as requested, and reinstalled dependencies. No Windows security setting was disabled.
- **Independent verification recorded:** Reviewed the package configuration and command output.
- **Decision:** Accepted the targeted override and reinstall.
- **Outcome:** Vite 5.4.21 transformed 55 modules and the production build completed successfully in 1.87 seconds. `npm install` reported **4 vulnerabilities (2 moderate, 2 high)**; they were not automatically fixed. Review them separately with `npm audit`.

## Activity 5 — Creating the repository-root README

- **Official checkpoint:** Additional documentation activity; not one of the prescribed checkpoint tasks.
- **Files inspected:** Repository structure, frontend/backend source, package manifests, route definitions and `.env.example` files.
- **File created:** Repository-root `README.md`.
- **Prompt used:**

  > Inspect my entire DevTrack MERN repository and create or improve the root README.md. Document the actual implementation, not assumed functionality. Include the project overview, implemented features, technology stack, architecture, folder structure, application workflow, installation and setup, MongoDB Atlas configuration, environment variables, frontend and backend commands, API endpoints, and screenshot placeholders. Inspect the existing code before writing. Do not invent features, modify application code, or introduce unnecessary dependencies. Explain what you documented and identify anything you could not verify.

- **Recorded Code0 output:** Inspected source files, manifests, environment examples and project structure; created the root README with the requested documentation and screenshot placeholders. No application code or dependencies were changed.
- **Independent verification recorded:** Manually compared the README with source files, package manifests, environment examples and folder structure.
- **Decision:** Accepted the documentation change.
- **Outcome:** README created and manually reviewed. No automated tests were run because this was a documentation-only activity. Live production behaviour and Atlas settings were not verified.

---

## Summary of evidence

| Activity | Result | Code changes |
|---|---|---|
| Root route investigation | Cause identified | None in this activity |
| Root route implementation | 82 backend tests passed | `server/app.js`, `server/tests/repositories.api.test.js` |
| Atlas startup debugging | Error reproduced; exact cause unresolved | None |
| Rollup build workaround | Client build passed; install reported 4 audit vulnerabilities | `client/package.json`, regenerated `client/package-lock.json` |
| Root README | Documentation manually checked | Root `README.md` |

These are five recorded Code0 activities. Only Activity 3 was an attempt at an official prescribed checkpoint (Checkpoint 5). The supplied evidence does not show completion of official Checkpoints 1–4.

## Supporting CodeZero Evidence

The following screenshot provides additional visual context for CodeZero-assisted codebase exploration.

![CodeZero Function Map](devtrack/docs/screenshots/09-codezero-function-map.png)

The visualization shows relationships between selected frontend components and illustrates how the codebase exploration interface represents component connections.

This screenshot is supplementary evidence and does not represent completion of an official CodeZero checkpoint.
