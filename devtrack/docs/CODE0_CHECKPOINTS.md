# Code0 checkpoints

The assessment requires you to **actually use** the Code0 VS Code extension and document 3–5 activities. These five checkpoints give you real tasks, each tied to specific code in this project.

## Ground rules

## Activity status (based on the recorded Code0 work)

The five activities recorded in `../code0-log.md` are **not the same thing as completing official Checkpoints 1–4**. The activities include root-route investigation/implementation, Atlas startup debugging, a client build workaround and README documentation.

- Official Checkpoint 1 (GitHub service explanation): **not recorded as completed**.
- Official Checkpoint 2 (bookmark data-layer review): **not recorded as completed**.
- Official Checkpoint 3 (additional test generation and mutation check): **not recorded as completed**.
- Official Checkpoint 4 (frontend custom-hook refactor): **not recorded as completed**.
- Official Checkpoint 5 (debug a real startup error): **attempted** using the MongoDB Atlas connection failure. The likely causes were discussed, but the exact network/configuration cause was not conclusively identified and a successful Atlas connection was not recorded.

The additional Code0 activities are still valid tool-use evidence if the assessment asks for 3–5 activities; describe them as activities, not as official checkpoint numbers. Only change the status above if you later complete and verify a checkpoint.

---

1. **Do the work, then log it.** After each checkpoint, add an entry to [`code0-log.md`](../code0-log.md) *immediately*, using Code0's real output (copy or screenshot it). Do not write entries in advance or from memory.
2. **Be honest about what you see.** The "what to expect" notes below describe what AI code tools *typically* produce. Neither this document nor I can see Code0's actual output, so what you record must be what Code0 *really* said, even if it is wrong, vague or different from the notes.
3. **Verify before accepting.** Never paste a suggestion you can't explain. If Code0 is wrong, that is a valuable thing to log ("rejected, because…"): it shows independent understanding.
4. **I don't know Code0's exact interface.** Instructions say "open Code0" generically: use its chat/side panel, its inline command or its Command Palette entry, whichever the extension provides. If it can attach the open file or selected code as context, use that.
5. Run `npm test` (in `server`) and `npm run build` (in `client`) after any change you accept.

**Before Checkpoint 1:** get the app running (README setup) and skim `docs/CODEBASE_GUIDE.md`.

---

## Checkpoint 1: Code explanation (understand the GitHub integration)

**When:** right after the app is running.

**Open:** `server/services/githubService.js`. Select the whole file (or just the `githubRequest` function).

**Prompt to enter:**
> Explain this file as if I'm preparing for a technical interview. For `githubRequest`, list every failure case and the HTTP status my API returns for it. Explain how `derivePrStatus` decides "merged", and why `fetchPullRequests` filters the "merged" and "closed" states after fetching instead of asking GitHub.

**What to expect:** a walkthrough covering fetch with a timeout, 404 → 404, rate limit (429, or 403 with `x-ratelimit-remaining: 0`) → 429, 401 → 502, network error → 502, invalid JSON → 502; closed + `merged_at` = merged; GitHub's list endpoint only supports open/closed/all.

**How to verify:**
- Compare each claim line by line with the code. Does every status code it names exist in the file?
- Cross-check against `server/tests/githubService.test.js` (each case has a test).
- Check one claim against GitHub's docs: that the PR list has `merged_at` and no "merged" state filter.

**Accept / reject / modify:**
- Accept explanations that match the code. Reject or note anything it states that isn't in the file (for example invented retry logic).
- Don't change code in this checkpoint. Instead, write your own 3–4 sentence summary of the file in your own words; that's your interview answer.

**Result to log:** what you asked, the key points Code0 made, which claims you verified (and how), any inaccuracy you caught, and your own summary.

---

## Checkpoint 2: Code review (find weaknesses in the data layer)

**When:** after you've added a few repositories and bookmarks in the UI.

**Open:** `server/controllers/bookmarkController.js`. Then also give it `server/models/Bookmark.js` and `server/middleware/validators.js` (open them or attach them as context).

**Prompt to enter:**
> Review these three files as a senior backend engineer. Look for: validation gaps, race conditions, security issues, data-integrity problems, and error-handling mistakes. For each finding give the file and line, why it matters, and a minimal fix. Rank them by severity and say which are real bugs vs. design trade-offs.

**What to expect:** a list that may mention some of the already-known trade-offs: bookmark data is trusted from the client (status can go stale), no rate limiting on the API, check-then-create race (mitigated by the unique index), non-transactional deletes. It may also raise things that are wrong or irrelevant for a small single-user app.

**How to verify each finding:**
1. Find the exact line it refers to. Is the claim true?
2. Try to reproduce it (for example with Thunder Client: send a bookmark with an odd `status`, or a 1001-character note, and check what the API returns).
3. Check whether a test or the schema already covers it (`server/tests/`, `models/Bookmark.js`).
4. Decide: real bug, accepted trade-off, or not applicable.

**Accept / reject / modify:**
- Accept only findings you reproduced or can explain. Make at most one or two small fixes.
- Reject suggestions that add complexity out of proportion (auth, queues, transactions, big rewrites). Write down why.
- Anything accepted but not fixed: add it to **Known limitations** in the README.
- After a fix: `npm test`. If you changed behaviour, add or update a test.

**Result to log:** the findings list, your verdict on each (reproduced / rejected / already known), what you changed, and the test result.

---

## Checkpoint 3: Test generation (extend the test suite)

**When:** after Checkpoint 2.

**Open:** `server/tests/repositories.api.test.js` (so Code0 can see the existing style), plus `server/middleware/validators.js` and `server/controllers/repositoryController.js`.

**Prompt to enter:**
> Using the same Jest + Supertest + mocking style as this test file, write additional tests for `GET /api/repositories/:id/pulls`: invalid `page` values (0, -1, "abc", 5000), `state` values in different cases, and the `bookmarkId` merge when several PRs are bookmarked. Also add tests for the repositories search filter with regex special characters. Don't change application code.

**What to expect:** new `test(...)` blocks using the same `jest.mock` setup. Common problems to watch for: tests that assert behaviour the code doesn't have (for example expecting `state=OPEN` to work), mocks configured inconsistently with `resetAllMocks`, or tests that pass without asserting anything.

**How to verify:**
1. Paste the tests into the file and run `npm test` in `server`. Read any failure *carefully*: is the test wrong or is the app wrong?
2. **Mutation check (important):** temporarily break the code the test targets (for example change `max: 1000` to `max: 100000` in `validators.js`, or remove `escapeRegex`), run `npm test`, and confirm the new test fails. Then undo the break. A test that still passes after you break the code is worthless.
3. Make sure each test has a meaningful `expect`.

**Accept / reject / modify:**
- Keep tests that pass, are meaningful and fail on a mutation. Fix or delete tests that assert wrong expectations. Don't weaken an assertion just to make it pass without understanding why.
- Make sure you can explain every test you keep.

**Result to log:** how many tests Code0 proposed, how many you kept, any that were wrong and why, the before/after test counts, and the mutation check result.

---

## Checkpoint 4: Refactoring (remove duplication in the frontend)

**When:** after you've manually tested the UI (use `docs/MANUAL_TEST_CHECKLIST.md`) so you know the current behaviour.

**Open:** `client/src/pages/Repositories.jsx` and `client/src/pages/Bookmarks.jsx` (attach both).

**Why:** both pages repeat the same pattern: state for "item to remove", "removing", "action error", plus a confirm-then-delete function. `PullRequests.jsx` repeats a similar busy/error pattern.

**Prompt to enter:**
> These two React pages duplicate the same confirm-then-delete state and logic (toRemove, removing, actionError, confirmRemove). Propose a small custom hook that removes the duplication without changing behaviour. Show the hook and the updated usage in both pages. Keep it simple and explain each line.

**What to expect:** a hook such as `useConfirmAction` returning the pending item, a `busy` flag, an error and `request` / `confirm` / `cancel` functions. Watch for over-engineering (generic state machines, extra libraries) and for subtle behaviour changes (for example errors no longer shown, the dialog not closing after a failure).

**How to verify:**
1. `npm run build` in `client` succeeds.
2. Re-run the deletion items in the manual checklist: remove a repository (confirm and cancel), remove a bookmark, and force a failure by stopping the backend and confirming a delete (an error should show and the dialog should close).
3. Diff the before/after: behaviour must be identical.

**Accept / reject / modify:**
- Accept only if all checks pass and you can explain the hook. Simplify anything you don't understand.
- If the refactor is not clearly simpler, reject it and log why. That's a legitimate outcome.

**Result to log:** the proposed hook, what you changed, what you rejected, and your manual verification.

---

## Checkpoint 5: Debugging (diagnose a real error)

**When:** whenever you hit a **real** error. You probably will during MongoDB setup. Use that one. If setup goes perfectly, run the controlled experiment below instead.

**Controlled experiment (only if you have no real error to use):**
1. In `server/.env` change the password (Atlas) or the port in `MONGODB_URI` to something wrong.
2. Run `npm run dev` in `server` and copy the full terminal output.
3. Restore the correct `MONGODB_URI` afterwards.

**Open:** `server/config/db.js` and `server/server.js`, and have the terminal error text ready.

**Prompt to enter** (paste the real error):
> My Express server fails to start with this error: `<paste the exact terminal output>`. Here are `db.js` and `server.js`. Explain the likely causes in order of probability, how I can tell which one it is, and the exact fix. Also explain why the server exits instead of starting without a database.

**What to expect:** causes such as wrong credentials, Atlas IP not allow-listed, MongoDB service not running, `localhost` vs `127.0.0.1` on Windows, URI special characters needing URL-encoding.

**How to verify:** follow its diagnostic steps yourself one at a time (e.g. check the Atlas Network Access page, check the Windows service, try `127.0.0.1`). Confirm which cause was real. A suggestion that doesn't match your error text is a wrong lead.

**Accept / reject / modify:** apply only the fix matching your actual cause. Don't "fix" things that weren't broken.

**Result to log:** the real error text, Code0's diagnosis, which suggestion was correct, how you confirmed it, and the final working state (server prints `MongoDB connected`). If it was the controlled experiment, say so honestly in the log.

---

## Finishing

- Choose the 3–5 best-documented activities and copy them into the **AI Development Tool Usage: Code0** section of `README.md` (the four-point format is already there).
- Keep `code0-log.md` in the repository as the detailed record.
- If you can, add one or two screenshots of real Code0 interactions to `docs/screenshots/`.
