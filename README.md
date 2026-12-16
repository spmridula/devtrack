# DevTrack

DevTrack is a single-user MERN application for keeping track of public GitHub repositories and selected pull requests. Save repositories, browse their pull requests by status, bookmark PRs, and keep personal notes with bookmarks.

## What it does

- **Dashboard:** shows tracked-repository and bookmark totals, bookmark status counts, and recent bookmarks.
- **Repositories:** add a public repository by `owner/name` or GitHub URL, search saved repositories, and remove a repository with its bookmarks.
- **Pull requests:** browse a saved repository's GitHub pull requests, filter by Open, Merged, or Closed, paginate results, and add or remove bookmarks.
- **Bookmarks:** search bookmarks, filter by status, and add, edit, or clear a personal note.
- **User feedback:** displays loading and error states, empty states, and a confirmation dialog for destructive actions.

The app has no authentication or multi-user support. It works with public GitHub repositories; it does not use OAuth or access private repositories. Pull-request information is fetched from GitHub when requested. A bookmark stores the PR details and status supplied when it is created, so its status does not automatically refresh later.

## Technology

| Technology | Use |
| --- | --- |
| React 18 | Builds the browser interface from reusable components and pages. |
| React Router | Provides client-side routes for the dashboard, repositories, pull requests, and bookmarks. |
| Vite | Runs the frontend development server and creates production builds. |
| Node.js and Express | Run the JSON API and organize endpoint routing and middleware. |
| MongoDB and Mongoose | Persist saved repositories and bookmarks with schema validation and indexes. |
| GitHub REST API | Supplies public repository details and pull-request data. Calls are made from the backend. |
| Jest and Supertest | Test backend logic and HTTP endpoints. |

## Architecture

```text
Browser: React + Vite (localhost:5173)
              | /api requests (Vite development proxy)
              v
Express API (localhost:5000)
       |                         |
       v                         v
 MongoDB                 GitHub REST API
```

In development, Vite forwards `/api` requests to Express. The frontend keeps backend calls in `client/src/services/api.js`. On the server, route modules connect endpoints to controllers; controllers use Mongoose models for stored data and a GitHub service for external API requests. Express middleware validates requests and formats errors. The server connects to MongoDB before it begins listening.

### Project layout

```text
devtrack/
├── client/                 React/Vite frontend
│   └── src/
│       ├── components/     Reusable interface elements
│       ├── hooks/          Data-fetching and debounce hooks
│       ├── pages/          Dashboard, repositories, PRs, bookmarks
│       ├── services/       Frontend API client
│       ├── App.jsx         Frontend route table
│       └── main.jsx        React entry point
├── server/                 Express/Mongoose backend
│   ├── config/             Environment and database connection
│   ├── controllers/        Request handling
│   ├── middleware/         Validation and error handling
│   ├── models/             Repository and bookmark schemas
│   ├── routes/             API route definitions
│   ├── services/           GitHub API integration
│   ├── tests/              Jest and Supertest tests
│   ├── app.js              Express app configuration
│   └── server.js           Database connection and server startup
└── docs/
    └── screenshots/        Screenshot assets (add your own)
```

## Application workflow

1. Start the backend. It loads server environment variables, connects to MongoDB, and then listens for requests.
2. Start the Vite frontend. In development, requests under `/api` are proxied to the backend.
3. Add a public GitHub repository. The backend retrieves its details from GitHub and stores them in MongoDB.
4. Open the saved repository to fetch pull requests from GitHub. DevTrack identifies already-saved PRs and lets you bookmark others.
5. View and search bookmarks, filter by status, and save notes. Dashboard counts and recent bookmarks are read from the backend.

GitHub provides pull-request states as open or closed. DevTrack treats a closed PR with a `merged_at` timestamp as merged. Merged and closed filters are applied to each fetched GitHub page, so a filtered page can contain fewer results than the page size.

## Requirements

- Node.js 18 or later (the server manifest specifies `>=18`; a currently supported LTS release is recommended).
- npm.
- MongoDB, either a local MongoDB server or a MongoDB Atlas cluster.
- Internet connectivity for GitHub API requests.

## Setup

The frontend and backend have separate package manifests. Run `npm install` once in each folder.

### 1. Configure the backend

In a terminal from the project directory:

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` and set `MONGODB_URI` as described below. Keep `.env` private; it is intended for local configuration and must not be committed.

### 2. Configure MongoDB Atlas

For Atlas, create a cluster and a **database user** in Atlas, then configure **Network Access** to allow the public outbound IP address of the machine running the backend. If the machine uses a VPN, proxy, or hosting provider, allow the relevant outbound IP. Copy the application connection string from the Atlas cluster's **Connect → Drivers** instructions into `MONGODB_URI`, replacing the username, password, and cluster host with your own values. Include the database name, for example:

```text
mongodb+srv://<user>:<password>@<cluster-host>/devtrack?retryWrites=true&w=majority
```

Replace the placeholders; do not copy this example literally. If the password contains reserved URL characters, percent-encode them in the URI. Do not paste credentials into source code, documentation, or shared logs.

For a local MongoDB server instead, the backend example uses:

```text
mongodb://127.0.0.1:27017/devtrack
```

### 3. Start the backend

From `server/`:

```powershell
npm run dev
```

The development server uses port `5000` by default. It must connect to MongoDB before listening. The health endpoint is `http://localhost:5000/api/health`.

### 4. Start the frontend

Open a second terminal and run from `client/`:

```powershell
npm install
npm run dev
```

Open the Vite URL printed in the terminal (configured for port `5173`).

## Environment variables

Use the checked-in examples as the source of truth: [`server/.env.example`](devtrack/server/.env.example) and [`client/.env.example`](devtrack/client/.env.example). Copy the server example to `server/.env`; never put real credentials in the README or commit them.

### Backend (`server/.env`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string. The backend exits if it cannot connect. |
| `PORT` | No | API port; defaults to `5000`. |
| `GITHUB_TOKEN` | No | Optional GitHub token. The example recommends a token with no scopes; it raises the unauthenticated API rate limit. |
| `CLIENT_ORIGIN` | No | CORS origin allowed by Express; defaults to `http://localhost:5173`. |

### Frontend (`client/.env`)

`VITE_API_URL` is optional and normally left unset in development because Vite proxies `/api` to `http://localhost:5000`. Set it only when the API is hosted at a different base URL; its value should include `/api`, as shown in `client/.env.example`.

## Commands

Run each command from its indicated folder.

| Folder | Command | Purpose |
| --- | --- | --- |
| `server/` | `npm run dev` | Start the backend with nodemon. |
| `server/` | `npm start` | Start the backend with Node.js. |
| `server/` | `npm test` | Run backend Jest tests. |
| `server/` | `npm run smoke:github` | Run the GitHub API smoke script. |
| `client/` | `npm run dev` | Start the Vite development server. |
| `client/` | `npm run build` | Create the frontend production build. |
| `client/` | `npm run preview` | Preview the production build locally. |

## API

All backend endpoints below are under `/api`, except the root metadata route `GET /`. Successful API responses use `{ "success": true, "data": ... }`; errors use `{ "success": false, "message": "..." }`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/` | Return API metadata, including the health endpoint path. |
| `GET` | `/api/health` | Return `{ "status": "ok" }` inside the standard success response. |
| `GET` | `/api/stats` | Return repository and bookmark totals, with bookmarked pull-request counts by status. |
| `POST` | `/api/repositories` | Add a public GitHub repository from an `input` containing `owner/name` or a GitHub URL. |
| `GET` | `/api/repositories?search=` | List saved repositories; optionally search by name, owner, or description. |
| `DELETE` | `/api/repositories/:id` | Remove a saved repository and its bookmarks. |
| `GET` | `/api/repositories/:id/pulls?state=all&page=1` | Fetch a page of pull requests from GitHub. `state` may be `all`, `open`, `merged`, or `closed`; the response includes bookmark IDs and pagination information. |
| `POST` | `/api/bookmarks` | Bookmark a pull request using repository ID, PR details, and optional personal note. |
| `GET` | `/api/bookmarks?status=&repositoryId=&search=` | List bookmarks with optional status, repository, and text filters. |
| `PATCH` | `/api/bookmarks/:id` | Update a bookmark's `personalNote`; an empty note clears it. |
| `DELETE` | `/api/bookmarks/:id` | Remove a bookmark. |

Request validation and error responses are handled by the backend. There is no authentication or user scoping, so records are shared by anyone using the same database.


## AI Development Tool Usage: Code0

Code0 was used as a development assistant for five documented activities. Each suggestion was reviewed against the repository and/or command output before being accepted.

| Activity | Purpose | Files / outcome | Verification |
|---|---|---|---|
| Root-route investigation | Diagnose why `GET /` returned a route-not-found response. | Identified that the API router was mounted at `/api` and only `/api/health` existed. | Reviewed route registration and middleware order. |
| Root endpoint implementation | Add a small root metadata route and a Supertest test. | Updated `server/app.js` and `server/tests/repositories.api.test.js`. | `npm test`: 5 suites and 82 tests passed. |
| MongoDB Atlas startup debugging | Investigate a real server startup failure. | Reviewed database configuration and startup sequence; no code change was made. | Reproduced the Atlas server-selection/connection error. The exact cause and a successful Atlas connection remain unverified. |
| Windows build troubleshooting | Address a Windows Application Control block on Rollup's native module. | Added the `rollup` override for `npm:@rollup/wasm-node` and regenerated the client lockfile. | `npm run build` succeeded (55 modules transformed). Dependency installation reported 4 audit vulnerabilities (2 moderate, 2 high). |
| Root README documentation | Document the actual implementation and setup. | Created this repository's root `README.md`; no application code or dependencies changed. | Manually compared documentation with source, manifests, environment examples and folder structure. |

The full prompts, decisions and outcomes are recorded in [`devtrack/code0-log.md`](devtrack/code0-log.md). These activity numbers are log entries, not official Code0 checkpoint numbers. The Atlas debugging activity was an attempt at official Checkpoint 5; official Checkpoints 1–4 are not claimed as completed.

## Screenshots

Add genuine screenshots from your local run to `devtrack/docs/screenshots/`. See [`devtrack/docs/SCREENSHOT_GUIDE.md`](devtrack/docs/SCREENSHOT_GUIDE.md) for suggested filenames and what each image should demonstrate. Replace or supplement these placeholders:


## Screenshots

### Dashboard
Displays repository statistics, bookmarked pull requests, and recent activity.

![DevTrack Dashboard](devtrack/docs/screenshots/01-dashboard.png)

### Repository Management
Displays saved public GitHub repositories and repository management actions.

![Repository Management](devtrack/docs/screenshots/02-repositories.png)

### Pull Request Tracking
Displays pull requests fetched for a selected GitHub repository, including their statuses.

![Pull Request Tracking](devtrack/docs/screenshots/03-pull-requests.png)

### Bookmark Management
Displays bookmarked pull requests and the removal confirmation interface.

![Bookmark Management](devtrack/docs/screenshots/04-bookmarks.png)

### Input Validation
Demonstrates the application's response to an invalid or unavailable GitHub repository.

![Repository Validation](devtrack/docs/screenshots/05-repository-validation.png)

### API Response
Demonstrates the successful response from the root API endpoint.

![Root API Response](devtrack/docs/screenshots/06-root-api-response.png)
