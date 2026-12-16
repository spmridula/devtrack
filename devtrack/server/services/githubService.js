// All communication with the GitHub REST API lives here.
// Controllers never call fetch() themselves, and the browser never talks to GitHub.
const config = require('../config/env');
const AppError = require('../utils/AppError');

const GITHUB_API = 'https://api.github.com';

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'DevTrack-App',
  };
  // Optional token: only ever sent from the server.
  if (config.githubToken) headers.Authorization = `Bearer ${config.githubToken}`;
  return headers;
}

// Sends the request and converts every failure into an AppError with a useful status.
async function githubRequest(path) {
  let response;
  try {
    response = await fetch(`${GITHUB_API}${path}`, {
      headers: buildHeaders(),
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    throw new AppError('Could not reach GitHub. Check your internet connection and try again.', 502);
  }

  if (response.ok) {
    try {
      return { data: await response.json(), headers: response.headers };
    } catch (err) {
      throw new AppError('GitHub returned an invalid response.', 502);
    }
  }

  if (response.status === 404) {
    throw new AppError('Repository not found on GitHub. It may not exist or may be private.', 404);
  }

  const remaining = response.headers.get('x-ratelimit-remaining');
  if (response.status === 429 || (response.status === 403 && remaining === '0')) {
    let message = 'GitHub API rate limit reached.';
    const reset = Number(response.headers.get('x-ratelimit-reset'));
    if (reset) {
      const minutes = Math.max(1, Math.ceil((reset * 1000 - Date.now()) / 60000));
      message += ` Try again in about ${minutes} minute(s).`;
    }
    if (!config.githubToken) message += ' Adding a GITHUB_TOKEN to server/.env raises the limit.';
    throw new AppError(message, 429);
  }

  if (response.status === 401) {
    throw new AppError('GitHub rejected the configured GITHUB_TOKEN. Check server/.env.', 502);
  }

  throw new AppError(`GitHub returned an unexpected error (${response.status}).`, 502);
}

// GET /repos/{owner}/{repo}
async function fetchRepository(owner, name) {
  const { data } = await githubRequest(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`);

  if (!data || typeof data.id !== 'number' || !data.name || !data.html_url) {
    throw new AppError('GitHub returned an unexpected repository format.', 502);
  }
  return {
    githubId: data.id,
    owner: (data.owner && data.owner.login) || owner,
    name: data.name,
    description: data.description || '',
    language: data.language || null,
    githubUrl: data.html_url,
  };
}

// GitHub only says "open" or "closed". A closed PR with merged_at set is "merged".
function derivePrStatus(pr) {
  if (pr.state === 'open') return 'open';
  return pr.merged_at ? 'merged' : 'closed';
}

// GET /repos/{owner}/{repo}/pulls
// state: open | closed | merged | all  (our 3-state filter, see derivePrStatus)
async function fetchPullRequests(owner, name, { state = 'all', page = 1, perPage = 20 } = {}) {
  const githubState = state === 'open' ? 'open' : state === 'all' ? 'all' : 'closed';
  const path =
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/pulls` +
    `?state=${githubState}&per_page=${perPage}&page=${page}&sort=created&direction=desc`;

  const { data, headers } = await githubRequest(path);
  if (!Array.isArray(data)) throw new AppError('GitHub returned an unexpected pull request format.', 502);

  let pulls = data.map((pr) => ({
    prNumber: pr.number,
    title: pr.title,
    author: (pr.user && pr.user.login) || 'unknown',
    status: derivePrStatus(pr),
    githubUrl: pr.html_url,
    createdAt: pr.created_at,
  }));

  // GitHub cannot filter by "merged" or "closed but not merged", so we filter the fetched page.
  if (state === 'merged') pulls = pulls.filter((pr) => pr.status === 'merged');
  if (state === 'closed') pulls = pulls.filter((pr) => pr.status === 'closed');

  const hasNextPage = /rel="next"/.test(headers.get('link') || '');
  return { pulls, page, hasNextPage };
}

module.exports = { fetchRepository, fetchPullRequests, derivePrStatus };
