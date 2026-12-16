# DevTrack codebase guide

This guide describes the implementation present in this repository. It is intended for code walkthroughs and interview preparation. File names below are relative to the application directory, `devtrack/`.

## 1. Application overview

DevTrack is a single-user MERN application for tracking public GitHub repositories and selected pull requests.

The browser uses React to call an Express JSON API. The API reads and writes repository and bookmark records through Mongoose/MongoDB. The backend also calls the GitHub REST API to retrieve public repository and pull-request information. The frontend does not connect directly to MongoDB or GitHub.

### Example: adding a repository

1. The user enters `owner/name` or a GitHub repository URL in the Add Repository form.
2. The repository page calls the frontend API helper in `client/src/services/api.js`.
3. The request is sent to `POST /api/repositories`. During development, Vite proxies `/api` requests to the Express server.
4. The Express route applies request validation, then calls `createRepository` in `server/controllers/repositoryController.js`.
5. The controller parses the input with `parseRepoInput`, then asks `server/services/githubService.js` to retrieve the repository from GitHub.
6. The controller checks for an existing record by GitHub repository ID and creates a Mongoose `Repository` document if one is not already stored.
7. The API responds with a success envelope and the created repository. The page reloads its repository data and displays the new entry.

Errors are passed through the async handler and centralized error middleware. The API uses a consistent JSON response shape: successful responses contain `success: true` and `data`; errors contain `success: false` and `message`.

## 2. Backend map (`server/`)

| File or directory | Responsibility |
|---|---|
| `server.js` | Application entry point. Awaits the MongoDB connection before calling `app.listen`. Logs a startup error and exits with status 1 if startup fails. |
| `app.js` | Creates and configures the Express app. Applies CORS, JSON parsing and request logging; defines `GET /`; mounts `/api` routes; then registers not-found and error middleware. It can be imported by tests without opening a port or connecting to MongoDB. |
| `config/env.js` | Loads and exposes environment-based configuration. |
| `config/db.js` | Connects Mongoose using `MONGODB_URI`. Throws a clear error if the URI is missing. |
| `routes/index.js` | Registers health, stats, repository and bookmark routes under `/api`. |
| `routes/repositoryRoutes.js` | Maps repository create/list/delete and pull-request endpoints to validators and controller functions. |
| `routes/bookmarkRoutes.js` | Maps bookmark create/list/update-note/delete endpoints to validators and controller functions. |
| `controllers/repositoryController.js` | Parses repository input, calls GitHub service, persists repositories, searches and deletes repositories, fetches PRs, and adds bookmark IDs to returned PRs. |
| `controllers/bookmarkController.js` | Creates, lists, updates notes on, and deletes bookmarks. |
| `controllers/statsController.js` | Builds dashboard counts from repository and bookmark data. |
| `services/githubService.js` | Contains backend GitHub REST API calls, request headers and timeout, error mapping, repository response mapping, PR status derivation and PR filtering. |
| `models/Repository.js` | Mongoose schema for saved GitHub repositories. The GitHub ID has a uniqueness constraint. |
| `models/Bookmark.js` | Mongoose schema for bookmarked PRs, including a repository reference, PR number, status and personal note. A compound uniqueness constraint prevents duplicate PR bookmarks for the same repository. |
| `middleware/validators.js` | Express-validator rules for request bodies, route parameters and query parameters. |
| `middleware/errorHandler.js` | Not-found handling and centralized conversion of application, validation, Mongoose and duplicate-key errors into JSON responses. |
| `utils/AppError.js` | Error class carrying an HTTP status code. |
| `utils/asyncHandler.js` | Wraps async Express handlers and forwards rejected promises to error middleware. |
| `utils/parseRepoInput.js` | Validates and parses supported GitHub repository input formats. |
| `utils/escapeRegex.js` | Escapes user-provided search text before it is used in a regular expression. |
| `tests/` | Jest and Supertest tests for parsing, models, GitHub service behavior and API endpoints. |
| `scripts/github-smoke.js` | Optional smoke script for making live GitHub API requests. |

### Backend behaviour worth understanding

- **Startup order:** `server.js` awaits `connectDB()` before starting the HTTP listener. A database connection failure prevents the API server from starting.
- **Testability:** `app.js` is separate from `server.js`, so Supertest can import the Express app without starting a listener or requiring a live database connection.
- **Duplicate prevention:** the controllers perform a pre-check to return a readable conflict response. MongoDB unique indexes provide a second layer of protection against concurrent duplicate inserts.
- **Repository deletion:** the repository controller deletes the repository and then deletes its related bookmarks. This is a sequential operation, not a MongoDB transaction.
- **Bookmark relationship:** bookmarks store a reference to a repository. The list endpoint populates selected repository fields for display.
- **Search:** repository and bookmark search strings are escaped before constructing case-insensitive regular expressions.
- **Pull-request status:** GitHub's pull-request list API returns `open` or `closed`. DevTrack treats a closed PR with a non-empty `merged_at` value as `merged`.
- **Merged/closed filtering:** the GitHub service requests the appropriate GitHub state and filters merged or unmerged-closed results within the fetched page. Therefore, a filtered page may contain fewer than the requested page size even when GitHub has more results on other pages.
- **GitHub failures:** the service maps repository-not-found to 404, rate-limit responses to 429, and network, invalid-response, unauthorized-token and other upstream failures to 502. Check the current implementation and tests for the exact message and condition.
- **No authentication:** the app is single-user and does not implement login, user accounts or per-user data isolation. Anyone with access to the same running app/database can work with the same records.

## 3. Frontend map (`client/src/`)

| File or directory | Responsibility |
|---|---|
| `main.jsx` | Mounts the React application and wraps it with `BrowserRouter`. |
| `App.jsx` | Defines the client-side routes for dashboard, repositories, repository pull requests and bookmarks, plus the not-found page. |
| `services/api.js` | Central frontend HTTP helper. It sends requests to the API, unwraps successful response data and turns API/network failures into readable errors. |
| `hooks/useFetch.js` | Shared asynchronous data-loading hook with data, loading and error state plus a reload function. It avoids applying stale results after a dependency change/unmount. |
| `hooks/useDebounce.js` | Delays updates to a changing value; used to avoid firing a search request on every keystroke. |
| `pages/Dashboard.jsx` | Displays repository/bookmark statistics and recent bookmarks. |
| `pages/Repositories.jsx` | Adds and searches saved repositories and provides the remove-confirmation flow. |
| `pages/PullRequests.jsx` | Loads PRs for the selected repository, supports state filters and pagination, and adds/removes bookmarks. |
| `pages/Bookmarks.jsx` | Lists and searches bookmarks, filters by status, edits personal notes and removes bookmarks. |
| `components/` | Reusable UI elements, including navigation, cards, status badges, search, note editor, confirmation dialog, loading/error and empty-state components. |
| `index.css` | Global styles, design variables and responsive styling. |

### Frontend behaviour worth understanding

- The development Vite proxy forwards `/api` requests to the backend configured in `vite.config.js`.
- Page components own page-level data and actions. Reusable components receive values and callbacks through props.
- The PR response includes a `bookmarkId` for PRs already saved as bookmarks, allowing the PR page to show the correct bookmark action.
- Bookmark notes are updated through `PATCH`; sending an empty note clears it.
- Pages include loading, error and empty-state handling. Confirm dialogs are used for destructive actions.

## 4. API route summary

All routes except `GET /` are mounted under `/api`.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/` | Root API metadata, including the health endpoint path. |
| `GET` | `/api/health` | Health response. |
| `GET` | `/api/stats` | Dashboard repository and bookmark counts. |
| `POST` | `/api/repositories` | Add a public GitHub repository using an `input` value. |
| `GET` | `/api/repositories?search=` | List saved repositories, optionally filtered by search text. |
| `DELETE` | `/api/repositories/:id` | Delete a repository and its bookmarks. |
| `GET` | `/api/repositories/:id/pulls?state=all&page=1` | Fetch a page of pull requests and include bookmark IDs. |
| `POST` | `/api/bookmarks` | Create a bookmark for a pull request. |
| `GET` | `/api/bookmarks?status=&repositoryId=&search=` | List bookmarks with optional filters. |
| `PATCH` | `/api/bookmarks/:id` | Update a bookmark's personal note; an empty string clears it. |
| `DELETE` | `/api/bookmarks/:id` | Delete a bookmark. |

For exact accepted values, required fields and validation limits, inspect `server/middleware/validators.js` and the corresponding tests rather than relying only on this summary.

## 5. Tests and their limits

The backend test suite uses Jest and Supertest. The tests cover repository-input parsing, GitHub-service response/error handling, Mongoose schema validation, and API/controller behavior.

The API tests mock model and GitHub-service dependencies. They are useful for testing request handling and controller logic, but they do not establish that a live MongoDB Atlas connection, real database queries, GitHub success requests or browser workflows work end to end.

The client has a production build command. A successful build confirms that Vite can compile the client; it does not prove that the UI has been manually exercised in a browser.

## 6. Interview practice questions

1. Trace a repository from the Add Repository form through the API to MongoDB.
2. Why are the Express app and server startup separated?
3. How does the application avoid saving the same repository twice?
4. How does the application determine whether a closed pull request was merged?
5. Why can the merged/closed PR filter return a short page?
6. What happens when GitHub returns 404, a rate-limit response or a network error?
7. What is the purpose of request validation if Mongoose schemas also validate data?
8. What does the compound unique index on bookmarks protect against?
9. Why does the frontend call the backend instead of GitHub directly?
10. What does `populate()` do for bookmark repository references?
11. What is the difference between unit/API tests with mocks and a live database integration test?
12. What would need to change to support multiple users securely?

For each answer, point to the relevant implementation and test. Do not describe planned improvements as existing features.
