# DevTrack codebase guide (for interview preparation)

Read this top to bottom once, then open each file next to its section. You should be able to answer "what does this file do and why?" for every file.

## 1. The big picture in one minute

A React page (browser) calls our Express API with `fetch`. Express validates the request, talks to MongoDB through Mongoose and/or to GitHub through `githubService`, and answers with JSON. The browser never talks to GitHub or MongoDB directly.

**Example: adding a repository**
1. User types `facebook/react` in `AddRepoForm` and submits.
2. `AddRepoForm` calls `onAdd` → `Repositories.jsx` calls `api.addRepository(input)` (`services/api.js`) → `POST /api/repositories`.
3. Vite's dev proxy forwards it to Express (`localhost:5000`).
4. `routes/repositoryRoutes.js` runs the validator (`addRepository` in `middleware/validators.js`), then `createRepository` in the controller.
5. The controller calls `parseRepoInput` → `{ owner, name }`, then `githubService.fetchRepository` → GitHub `GET /repos/facebook/react`.
6. It checks for an existing repo with the same `githubId`; if none, `Repository.create(...)` saves it in MongoDB.
7. It responds `201 { success: true, data: repository }`. The page calls `reload()` and the new card appears.

If anything fails, the error is thrown, `asyncHandler` forwards it to `middleware/errorHandler.js`, and the browser gets `{ success: false, message }` with the right status code. `api.js` turns that into an `Error` and the form shows the message.

## 2. Backend (`server/`)

| File | Purpose | Key idea |
|---|---|---|
| `server.js` | Entry point | Connects to MongoDB **first**, then listens. If the DB is unreachable the process exits with a clear message |
| `app.js` | Builds the Express app | Separate from `server.js` so tests can import it without a DB or open port. Order matters: CORS → JSON parser → routes → 404 → error handler |
| `config/env.js` | Reads `.env` | One place for all configuration |
| `config/db.js` | `mongoose.connect` | Fails fast if `MONGODB_URI` is missing |
| `routes/*.js` | URL → handler | Chains validators then controller: `router.post('/', v.createBookmark, controller.createBookmark)` |
| `controllers/*.js` | Request logic | Read input, call models/services, send JSON. No GitHub or DB-connection details |
| `services/githubService.js` | All GitHub calls | Adds headers, optional token, 10 s timeout; maps failures to status codes; converts GitHub's data to our shape |
| `models/Repository.js` | Schema | `githubId` has a unique index to prevent duplicates |
| `models/Bookmark.js` | Schema | `repository` ObjectId reference; unique compound index on `{repository, prNumber}` |
| `middleware/validators.js` | Request validation | `express-validator` chains + `handleValidation` that turns failures into a 400 |
| `middleware/errorHandler.js` | Central error → JSON | Handles our `AppError`, Mongoose validation/cast errors, duplicate key (11000), bad JSON |
| `utils/AppError.js` | Error with status code | `throw new AppError('msg', 404)` |
| `utils/asyncHandler.js` | Catches async errors | Express 4 doesn't catch rejected promises on its own |
| `utils/parseRepoInput.js` | Parse `owner/name` or URL | Strict regexes so odd input never reaches GitHub |
| `utils/escapeRegex.js` | Safe search | User text is escaped before building a MongoDB regex |

### Things worth explaining in an interview
- **Why `app.js` and `server.js` are separate:** testability.
- **Why validate in middleware *and* have schema validation:** middleware gives friendly 400s early; the schema is the last line of defence for data integrity.
- **Duplicate prevention:** explicit check for a friendly 409 message **plus** a unique index (`githubId`, and `{repository, prNumber}`) that protects against race conditions; the error handler maps Mongo error 11000 to 409.
- **Why `githubId` not `owner/name` for uniqueness:** repositories can be renamed or have different capitalisation; the numeric id is stable.
- **"Merged" PRs:** GitHub PR lists only expose open/closed. A closed PR with `merged_at` set is merged. Because GitHub can't filter on that, we fetch `state=closed` and filter the page ourselves (hence the page-level limitation).
- **Rate limits:** 60/hour unauthenticated. A 403 with `x-ratelimit-remaining: 0` or a 429 becomes our 429 with a helpful message. An optional token raises it to 5,000 and never leaves the server.
- **Reference vs embedding:** bookmarks reference a repository instead of copying owner/name (no duplicated data; `populate` joins on read). Deleting a repo deletes its bookmarks in the controller.
- **Response shape:** `{ success, data }` / `{ success: false, message }` so the frontend has one way to handle both.
- **Dashboard stats:** one `aggregate` with `$group` by status.

## 3. Frontend (`client/src/`)

| File | Purpose |
|---|---|
| `main.jsx` | Mounts React, wraps the app in `BrowserRouter` |
| `App.jsx` | Route table: `/`, `/repositories`, `/repositories/:id/pulls`, `/bookmarks`, and a not-found page |
| `services/api.js` | The only place that calls `fetch`. `request()` unwraps `{success, data}` and throws readable errors, including "backend not running" |
| `hooks/useFetch.js` | Runs an async function, tracks `data/loading/error`, re-runs when dependencies change, exposes `reload()`. Ignores stale responses via a `cancelled` flag. Keeps old data during reload so the UI doesn't flash |
| `hooks/useDebounce.js` | Delays a changing value (used for search so we don't fetch on every keystroke) |
| `pages/Dashboard.jsx` | Stats via `/api/stats` and recent bookmarks |
| `pages/Repositories.jsx` | Add form, search, repo grid, confirm-before-remove |
| `pages/PullRequests.jsx` | Reads `:id` from the URL (`useParams`), filter tabs, pagination, bookmark/un-bookmark |
| `pages/Bookmarks.jsx` | Search (server) + status tabs (client), grouped by status, note editing, confirm-before-remove |
| `components/*` | Small reusable pieces: `Navbar`, `StatCard`, `RepoCard`, `AddRepoForm`, `PRCard`, `StatusBadge`, `FilterTabs`, `SearchInput`, `NoteEditor`, `ConfirmDialog`, `Loader`, `ErrorMessage`, `EmptyState` |
| `index.css` | CSS variables (colors, radius), light theme, responsive rules |

### Things worth explaining
- **Vite proxy:** in development the browser calls `/api/...` on port 5173; Vite forwards to port 5000, so no CORS issues. The backend still has `cors` configured for direct access.
- **Why a custom `useFetch`:** avoids repeating loading/error/data state in every page.
- **Bookmarked state on the PR page:** the backend adds `bookmarkId` to each PR it returns, so the page knows which PRs are already bookmarked without extra requests.
- **Deleting a note:** it's `PATCH` with an empty string; a confirmation dialog protects it.
- **State vs props:** page components own the data and actions; presentational components receive props and callbacks.
- **Empty / loading / error states:** every page handles all three.

## 4. Testing (`server/tests/`)

| File | What it checks |
|---|---|
| `parseRepoInput.test.js` | Accepts URL/short forms, rejects bad input with 400 |
| `githubService.test.js` | Status mapping, merged/closed filtering, 404, rate limit, network error, invalid JSON, bad shapes (global `fetch` is mocked) |
| `models.test.js` | Schema validation and indexes using `validateSync()` (no DB needed) |
| `repositories.api.test.js` / `bookmarks.api.test.js` | Every endpoint through Supertest with models and GitHub service mocked |
| `helpers/chain.js` | A fake Mongoose query that supports `.sort().populate().lean()` and `await` |

**Limitation to be upfront about:** these tests mock the database, so they don't prove real MongoDB behaviour. That's why `docs/MANUAL_TEST_CHECKLIST.md` exists.

## 5. Likely interview questions (practise answering without looking)

1. Walk me through what happens from clicking "Add repository" to the card appearing.
2. How do you prevent duplicate repositories and duplicate bookmarks?
3. How do you know whether a PR is merged?
4. What happens when GitHub rate-limits you? When it's down?
5. Why does the frontend never call GitHub directly?
6. Why separate routes, controllers and services?
7. How does `asyncHandler` work and why is it needed?
8. What does the unique compound index do?
9. How would you add authentication? (Add a `User` model, JWT or sessions, a `user` field on repositories and bookmarks, and scope every query by it.)
10. What would you improve next? (Refresh bookmark statuses from GitHub, OAuth for private repos, frontend tests, pagination on bookmarks, rate limiting on our own API.)
11. What isn't tested, and how would you test it? (Real DB behaviour → integration tests with `mongodb-memory-server` or a test database; UI → Vitest + React Testing Library.)
