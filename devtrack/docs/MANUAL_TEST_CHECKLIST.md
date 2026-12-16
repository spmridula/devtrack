# Manual test checklist

Run both servers first (see README). Tick each item as you verify it. If something fails, note what you saw.

## 0. Setup
- [ ] `npm run dev` in `server` prints `MongoDB connected` and `DevTrack API running`
- [ ] <http://localhost:5000/api/health> shows `{"success":true,"data":{"status":"ok"}}`
- [ ] `npm run smoke:github` in `server` prints a repository and PR counts (no `FAILED`)
- [ ] <http://localhost:5173> loads the Dashboard with zeros and an empty state

## 1. Repositories
- [ ] Add `facebook/react`: card appears with name, description, language, GitHub link
- [ ] Add `https://github.com/vercel/next.js` (URL form): card appears
- [ ] Add `facebook/react` again: error says it is already in your repositories (no second card)
- [ ] Add `this-does-not-exist-xyz/nothing`: error says repository not found
- [ ] Add `not a repo`: error explains the accepted format
- [ ] Submit an empty form: validation message, no request error
- [ ] Search by part of a name: list filters; search for nonsense: "No matches" empty state
- [ ] In MongoDB (Atlas Data Explorer or Compass) the `repositories` collection has one document per repo
- [ ] Remove a repo: confirmation dialog appears; Cancel keeps it; Remove deletes it

## 2. Pull requests
- [ ] "View pull requests" shows a list with title, number, author, date, status badge and working GitHub link
- [ ] Filters: Open, Merged, Closed, All each change the list; Merged items show purple badges
- [ ] Next/Previous page buttons work; a Merged/Closed page can be short or empty with an explanatory message
- [ ] Add a small repo with no PRs: "No pull requests found" empty state
- [ ] Bookmark a PR: button changes to "Remove bookmark"
- [ ] Refresh the page: the PR is still shown as bookmarked
- [ ] Click "Remove bookmark": it reverts to "Bookmark"

## 3. Bookmarks
- [ ] Bookmarks page lists them grouped by status with counts on the tabs
- [ ] Add a note, save: note appears; refresh: note persists
- [ ] Edit the note; save; character counter works
- [ ] Delete the note: confirmation appears; afterwards "No note yet."
- [ ] Search by words in a note, title and author
- [ ] Status tabs filter correctly
- [ ] Remove a bookmark: confirmation appears; it disappears
- [ ] Removing a repository also removes its bookmarks (check the Bookmarks page and the `bookmarks` collection)
- [ ] In MongoDB, attempt to see the unique compound index on `bookmarks` (`repository_1_prNumber_1`)

## 4. Dashboard
- [ ] Repository and bookmark totals match what you created
- [ ] Open/Merged/Closed counts match your bookmarks
- [ ] "Recent bookmarks" lists the latest five

## 5. Failure handling
- [ ] Stop the backend: pages show "Cannot reach the DevTrack server…" with a "Try again" button; restart and click it
- [ ] Temporarily set a wrong `MONGODB_URI`: the server refuses to start with a clear message (good Code0 debugging material)
- [ ] Rapidly add repos until GitHub rate-limits you (or temporarily disconnect the internet): friendly error, app keeps working

## 6. Responsive
- [ ] Narrow the browser to phone width (DevTools device mode): nothing overflows, buttons stack, dialogs fit

## API checks with Thunder Client / Postman (optional)
- [ ] `POST /api/bookmarks` with a bad status returns 400
- [ ] `PATCH /api/bookmarks/not-an-id` returns 400
- [ ] `GET /api/unknown` returns a JSON 404
