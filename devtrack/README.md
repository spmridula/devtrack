# DevTrack: GitHub Repository & Pull Request Tracker

DevTrack is a small MERN application that lets a developer save the public GitHub repositories they care about, browse each repository's pull requests (Open / Merged / Closed), bookmark the interesting ones and keep personal notes about them.

> **Status of this README:** sections marked **TODO** must be completed by the author (screenshots and the Code0 usage section). Nothing in those sections has been filled in on your behalf.

## Problem statement

GitHub shows data but does not let you curate it. If you follow several projects, there is no simple way to keep a shortlist of repositories, remember *why* a pull request mattered, or see the state of everything you follow in one place. DevTrack adds that personal layer on top of public GitHub data.

## Features

- **Dashboard:** number of tracked repositories, number of bookmarked PRs, and Open / Merged / Closed counts for bookmarked PRs, plus recent bookmarks.
- **My Repositories:** add a repository by `owner/name` or GitHub URL, fetch its details from the GitHub REST API, search saved repositories, remove with confirmation. Duplicates are rejected.
- **Pull Requests:** fetch a repository's PRs from GitHub (title, number, author, date, status, link), filter by Open / Merged / Closed, bookmark or un-bookmark.
- **Bookmarks:** grouped by status, searchable, with personal notes you can add, edit and delete.
- Loading indicators, error messages, empty states, confirmation dialogs and a responsive light theme.

Deliberately **not** included: login / multi-user, OAuth, private repositories, webhooks, real-time updates.

## Technology stack

| Layer | Tool | Why |
|---|---|---|
| Frontend | React 18 + Vite | Component model; Vite gives a fast dev server and build |
| Routing | react-router-dom | Four pages with clean URLs |
| Styling | Plain CSS with variables | No UI library to learn; every style is readable |
| Backend | Node.js + Express | Simple REST API |
| Validation | express-validator | Declarative request validation |
| Database | MongoDB + Mongoose | Document store; Mongoose adds schemas, validation and indexes |
| External API | GitHub REST API (via Node's built-in `fetch`) | Public repository and PR data, no OAuth needed |
| Testing | Jest + Supertest | API and unit tests |

## Architecture

```
┌──────────────────┐   HTTP/JSON    ┌───────────────────────────────┐
│  React (Vite)    │ ─────────────► │  Express API (Node.js)        │
│  localhost:5173  │ ◄───────────── │  localhost:5000               │
│                  │                │                               │
│  pages           │                │  routes → controllers         │
│  components      │                │      ↓            ↓           │
│  services/api.js │                │  models        services       │
└──────────────────┘                │  (Mongoose)   (githubService) │
                                    └──────┬─────────────┬──────────┘
                                           │             │ HTTPS
                                           ▼             ▼
                                    ┌────────────┐  ┌─────────────────┐
                                    │  MongoDB   │  │ GitHub REST API │
                                    └────────────┘  └─────────────────┘
```

- The browser only talks to **our** API (through `client/src/services/api.js`). In development, Vite proxies `/api` to Express.
- Only the backend calls GitHub, so an optional `GITHUB_TOKEN` stays on the server.
- Server layers: **routes** map URLs to **controllers**; controllers use **models** (database) and **services** (GitHub); **middleware** handles validation and errors.

For a file-by-file explanation, read [`docs/CODEBASE_GUIDE.md`](docs/CODEBASE_GUIDE.md).

## Folder structure

```
devtrack/
├── client/                     React app (Vite)
│   ├── index.html
│   ├── vite.config.js          dev server + /api proxy
│   └── src/
│       ├── main.jsx            React entry, wraps app in BrowserRouter
│       ├── App.jsx             route table
│       ├── index.css           all styles
│       ├── utils.js            date formatting
│       ├── services/api.js     every backend call
│       ├── hooks/              useFetch, useDebounce
│       ├── components/         reusable UI pieces
│       └── pages/              Dashboard, Repositories, PullRequests, Bookmarks
├── server/
│   ├── server.js               connects to MongoDB, starts listening
│   ├── app.js                  Express app (importable by tests)
│   ├── config/                 env.js, db.js
│   ├── routes/                 URL → controller mapping
│   ├── controllers/            request/response logic
│   ├── services/githubService.js   all GitHub API calls
│   ├── models/                 Mongoose schemas
│   ├── middleware/             validators, error handler
│   ├── utils/                  AppError, asyncHandler, parseRepoInput, escapeRegex
│   ├── scripts/github-smoke.js manual GitHub check
│   └── tests/                  Jest + Supertest tests
├── docs/                       codebase guide, Code0 checkpoints, checklists
├── code0-log.md                real Code0 interactions (you fill this in)
└── README.md
```

## Database schema

**Repository** (collection `repositories`)

| Field | Type | Notes |
|---|---|---|
| `owner` | String | required |
| `name` | String | required |
| `description` | String | default `""` |
| `language` | String | may be `null` |
| `githubUrl` | String | required |
| `githubId` | Number | required, **unique index** (prevents duplicates, survives repo renames) |
| `createdAt` | Date | automatic |

**Bookmark** (collection `bookmarks`; the "Bookmarked Pull Requests" collection)

| Field | Type | Notes |
|---|---|---|
| `repository` | ObjectId → Repository | required; reference instead of copying owner/name |
| `prNumber` | Number | required, ≥ 1 |
| `title` | String | required, ≤ 500 chars |
| `author` | String | required |
| `status` | String | `open` \| `closed` \| `merged` |
| `githubUrl` | String | required |
| `personalNote` | String | ≤ 1000 chars, default `""` |
| `createdAt` | Date | automatic |

Indexes: unique `{ repository, prNumber }` on bookmarks (one bookmark per PR). Deleting a repository also deletes its bookmarks. (`repository` is used instead of the spec's `repositoryId` because Mongoose's `populate` works by field name.)

## API endpoints

All responses are JSON: `{ "success": true, "data": ... }` or `{ "success": false, "message": "..." }`.

| Method | Endpoint | Description | Success | Errors |
|---|---|---|---|---|
| GET | `/api/health` | Server check | 200 | |
| POST | `/api/repositories` | Body `{ "input": "owner/name" or URL }`. Fetch from GitHub and save | 201 | 400 invalid input, 404 not on GitHub, 409 duplicate, 429 rate limit, 502 GitHub failure |
| GET | `/api/repositories?search=` | List saved repositories | 200 | |
| DELETE | `/api/repositories/:id` | Delete repo and its bookmarks | 200 | 400, 404 |
| GET | `/api/repositories/:id/pulls?state=all\|open\|closed\|merged&page=1` | PRs from GitHub, each with `bookmarkId` (or `null`) | 200 | 400, 404, 429, 502 |
| POST | `/api/bookmarks` | Body `{ repositoryId, prNumber, title, author, status, githubUrl, personalNote? }` | 201 | 400, 404, 409 |
| GET | `/api/bookmarks?status=&repositoryId=&search=` | List bookmarks (repository populated) | 200 | 400 |
| PATCH | `/api/bookmarks/:id` | Body `{ "personalNote": "..." }`; empty string deletes the note | 200 | 400, 404 |
| DELETE | `/api/bookmarks/:id` | Remove bookmark | 200 | 400, 404 |
| GET | `/api/stats` | `{ repositories, bookmarks, status: { open, closed, merged } }` | 200 | |

**Merged status:** GitHub's PR list only reports `open` or `closed`. DevTrack treats a closed PR with a non-null `merged_at` as **merged**.

## Installation and setup (Windows)

### 1. Prerequisites

- **Node.js 20 or 22 LTS**: check with `node -v`
- **Git**
- **MongoDB**: choose one:
  - **MongoDB Atlas (free tier, recommended):** create a cluster, create a database user, under *Network Access* allow your IP, then copy the connection string (*Connect → Drivers*).
  - **Local MongoDB Community Server:** install it as a Windows service; your URI will be `mongodb://127.0.0.1:27017/devtrack`.

### 2. Backend

Open a terminal (PowerShell) in the project folder:

```powershell
cd server
npm install
copy .env.example .env
```

Edit `server\.env` and set `MONGODB_URI` (see the file for Atlas and local examples). `GITHUB_TOKEN` is optional.

```powershell
npm run dev
```

You should see `MongoDB connected: ...` and `DevTrack API running on http://localhost:5000`. Check <http://localhost:5000/api/health>.

### 3. Frontend

In a **second** terminal:

```powershell
cd client
npm install
npm run dev
```

Open <http://localhost:5173>.

## Environment variables

`server/.env` (copy from `server/.env.example`):

| Variable | Required | Description |
|---|---|---|
| `PORT` | no (5000) | API port. If you change it, update the proxy in `client/vite.config.js` |
| `MONGODB_URI` | **yes** | MongoDB connection string |
| `GITHUB_TOKEN` | no | Raises GitHub's limit from 60 to 5,000 requests/hour. Create a token with **no scopes**. Stays on the server |
| `CLIENT_ORIGIN` | no (`http://localhost:5173`) | Allowed CORS origin |

`client/.env` is optional (`VITE_API_URL`) and normally unnecessary. Real `.env` files are git-ignored; never commit them.

## Testing

```powershell
cd server
npm test
```

The backend suite (Jest + Supertest) covers URL parsing, the GitHub service (status mapping, merged filtering, 404, rate limit, network failure, bad JSON), Mongoose schema rules and indexes, and every API endpoint (success, validation failure, not-found, duplicate, GitHub failure). The tests mock MongoDB and GitHub, so they need no database or internet.

Because MongoDB and GitHub are mocked, you must also test those integrations yourself:

- `npm run smoke:github` (in `server`) calls the real GitHub API.
- Follow [`docs/MANUAL_TEST_CHECKLIST.md`](docs/MANUAL_TEST_CHECKLIST.md) for the browser workflows and real database checks.

See [`docs/VERIFICATION.md`](docs/VERIFICATION.md) for exactly what was and wasn't executed when the project was generated.

## Screenshots / demo

**TODO (author):** after the app runs, add screenshots to `docs/screenshots/` and link them here, e.g.:

```markdown
![Dashboard](docs/screenshots/dashboard.png)
![Repositories](docs/screenshots/repositories.png)
![Pull requests](docs/screenshots/pull-requests.png)
![Bookmarks](docs/screenshots/bookmarks.png)
```

Optionally record a 1-2 minute screen capture and add the link.

## Known limitations

- **Single user, no authentication.** Everyone using the same database shares the same data.
- **Public repositories only.** No OAuth.
- **GitHub rate limit:** 60 requests/hour without `GITHUB_TOKEN`.
- **Dashboard status counts cover bookmarked PRs only**, not every PR in every repository (that would need many GitHub calls).
- **Stored bookmark status can go stale.** A bookmark stores the PR's status when it was saved; if the PR is merged on GitHub later, the bookmark is not updated automatically. (The PR list page always shows live status.)
- **Merged/Closed filters work per page.** GitHub cannot filter by "merged", so the server filters each fetched page of 20; a page can contain fewer items (or none) even when more exist on later pages.
- **Bookmark data comes from the client.** The server validates the shape and that the URL is on github.com but does not re-fetch the PR from GitHub.
- **Repository deletion is not transactional.** Bookmarks are deleted after the repository; a crash between the two steps could leave orphaned bookmarks.
- No frontend automated tests; the UI is tested manually.

## AI development tool usage: Code0

> **TODO (author):** Fill this in only with things you actually did. Do not write anything here until you have used Code0. See [`docs/CODE0_CHECKPOINTS.md`](docs/CODE0_CHECKPOINTS.md) for the five checkpoints and [`code0-log.md`](code0-log.md) for the log you keep while working.

### Activity 1: _(placeholder)_
1. **What I asked Code0:**
2. **What it generated or suggested:**
3. **What I independently verified:**
4. **Final outcome:**

### Activity 2: _(placeholder)_
1. **What I asked Code0:**
2. **What it generated or suggested:**
3. **What I independently verified:**
4. **Final outcome:**

### Activity 3: _(placeholder)_
1. **What I asked Code0:**
2. **What it generated or suggested:**
3. **What I independently verified:**
4. **Final outcome:**

_(Add activities 4 and 5 if you complete them.)_

## Other AI assistance disclosure

The initial version of this project (source files, tests and documentation) was generated with Claude (Anthropic) at the author's direction, then reviewed, run, tested and modified by the author. Code0 was used for the activities documented above.

> **Author: keep this section accurate.** Edit it to describe what you actually did.
