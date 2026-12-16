// Every call to the DevTrack backend lives in this file.
// Components import these functions and never call fetch() directly.
const BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Cannot reach the DevTrack server. Make sure the backend is running.');
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    /* non-JSON response, handled below */
  }

  if (!response.ok || !body || body.success !== true) {
    throw new Error((body && body.message) || `Request failed (${response.status}).`);
  }
  return body.data;
}

// Builds "?a=1&b=2" and skips empty values.
function toQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, value);
  });
  const text = query.toString();
  return text ? `?${text}` : '';
}

export const api = {
  getStats: () => request('/stats'),

  getRepositories: (search) => request(`/repositories${toQuery({ search })}`),
  addRepository: (input) => request('/repositories', { method: 'POST', body: JSON.stringify({ input }) }),
  deleteRepository: (id) => request(`/repositories/${id}`, { method: 'DELETE' }),
  getPullRequests: (id, { state, page } = {}) => request(`/repositories/${id}/pulls${toQuery({ state, page })}`),

  getBookmarks: (params) => request(`/bookmarks${toQuery(params)}`),
  createBookmark: (bookmark) => request('/bookmarks', { method: 'POST', body: JSON.stringify(bookmark) }),
  updateNote: (id, personalNote) => request(`/bookmarks/${id}`, { method: 'PATCH', body: JSON.stringify({ personalNote }) }),
  deleteBookmark: (id) => request(`/bookmarks/${id}`, { method: 'DELETE' }),
};
