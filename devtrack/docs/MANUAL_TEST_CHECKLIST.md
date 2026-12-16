# Manual test checklist

Use this checklist when testing the application in a browser with a working MongoDB connection. Tick an item only after you personally complete it. Add a short note or screenshot filename for failures or important evidence. The checked-in archive did not contain any screenshots, so add your own captured images under `docs/screenshots/`.

## Test setup

- [ ] Backend dependencies are installed in `server/`.
- [ ] `server/.env` exists locally and contains a valid `MONGODB_URI`. Do not commit this file.
- [ ] MongoDB is reachable and the backend starts with `MongoDB connected` followed by `DevTrack API running`.
- [ ] `GET http://localhost:5000/` returns the root metadata JSON.
- [ ] `GET http://localhost:5000/api/health` returns `{"success":true,"data":{"status":"ok"}}`.
- [ ] Frontend dependencies are installed in `client/`.
- [ ] `npm run dev` in `client/` starts Vite and the app loads in the browser.

## Repositories

- [ ] Add a repository using `owner/name` format; confirm its card appears.
- [ ] Add a repository using a GitHub URL; confirm its card appears.
- [ ] Try adding the same repository again; confirm a duplicate message appears and no duplicate card is created.
- [ ] Try a repository that does not exist or is private; confirm a useful error is shown.
- [ ] Submit malformed and empty input; confirm validation feedback appears.
- [ ] Search for part of a repository name/owner/description; confirm the list filters.
- [ ] Search for text with regex-special characters; confirm it is treated as literal search text.
- [ ] Open the repository's GitHub link and confirm it points to the expected repository.
- [ ] Select Remove and cancel; confirm the repository remains.
- [ ] Select Remove and confirm; confirm the repository disappears.
- [ ] Confirm the deleted repository's bookmarks are also removed.

## Pull requests

- [ ] Open the pull-request page for a saved repository.
- [ ] Confirm PR cards show the title, number, author, date/status and GitHub link when those fields are available.
- [ ] Test Open, Merged, Closed and All filters.
- [ ] Confirm merged PRs are distinguished from closed-but-not-merged PRs.
- [ ] Test Next and Previous pagination controls.
- [ ] Confirm a filtered page may be shorter than the unfiltered GitHub page.
- [ ] Bookmark a PR; confirm its action changes to the bookmarked state.
- [ ] Refresh the page; confirm the bookmark state remains.
- [ ] Remove the bookmark; confirm the action returns to its unbookmarked state.
- [ ] Open a repository with no pull requests, if available; confirm the empty state is understandable.

## Bookmarks

- [ ] Open Bookmarks and confirm saved PRs are displayed.
- [ ] Test status filters and search across the fields supported by the UI.
- [ ] Add a personal note and save it.
- [ ] Refresh the page and confirm the note persists.
- [ ] Edit an existing note and save the change.
- [ ] Clear a note and confirm the empty-note state appears.
- [ ] Remove a bookmark and confirm it disappears.
- [ ] Confirm the confirmation dialog's Cancel action does not delete the bookmark.

## Dashboard

- [ ] Confirm repository and bookmark totals reflect the records created during testing.
- [ ] Confirm bookmark status counts match the saved bookmarks.
- [ ] Confirm recent bookmarks are displayed when bookmarks exist.
- [ ] Confirm the empty state is understandable when there are no records.

## Error handling and responsive layout

- [ ] Stop the backend while the frontend is open; confirm the UI displays a useful connection error.
- [ ] Restart the backend and use the retry/reload action if displayed.
- [ ] Test a malformed API request using an API client; confirm a JSON validation error is returned.
- [ ] Test an unknown API path; confirm a JSON 404 response is returned.
- [ ] Resize the browser to a narrow/mobile viewport; check for horizontal overflow, clipped dialogs and inaccessible controls.
- [ ] If testing GitHub rate-limit handling, record the exact response and do not deliberately generate excessive requests.

## API checks (optional)

Use Thunder Client, Postman or another HTTP client. Use valid IDs from your own test database.

- [ ] `POST /api/repositories` with invalid input returns a validation error.
- [ ] `POST /api/bookmarks` with an invalid status or missing required field returns a validation error.
- [ ] `PATCH /api/bookmarks/not-an-id` returns a validation error.
- [ ] `GET /api/unknown` returns a JSON 404.
- [ ] Confirm the API response envelope is consistent for success and error responses.

## Record your results

For each failed or partially completed item, record:

- Date/time:
- Test item:
- Expected result:
- Actual result:
- Screenshot filename (if captured):
- Follow-up required:

Do not mark items complete based only on source-code inspection. A route existing in the code is not evidence that its live integration works.

## Screenshot Evidence

The following screenshots provide visual evidence of selected application scenarios.

| Screenshot | Scenario |
|---|---|
| `01-dashboard.png` | Dashboard statistics and recent bookmarks |
| `02-repositories.png` | Repository listing |
| `03-pull-requests.png` | Pull request listing |
| `04-bookmarks.png` | Bookmark listing and removal confirmation |
| `05-repository-validation.png` | Invalid repository input handling |

Screenshots are stored in `docs/screenshots/`.

These images supplement the manual test checklist. They do not imply that every test case in this checklist has been completed.
