const { fetchRepository, fetchPullRequests, derivePrStatus } = require('../services/githubService');

// Builds a fake fetch() Response.
function fakeResponse({ status = 200, body = {}, headers = {}, badJson = false } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (key) => headers[key.toLowerCase()] ?? null },
    json: async () => {
      if (badJson) throw new SyntaxError('Unexpected token');
      return body;
    },
  };
}

const pr = (over) => ({
  number: 1, title: 'T', user: { login: 'alice' }, state: 'open', merged_at: null,
  html_url: 'https://github.com/o/r/pull/1', created_at: '2024-01-01T00:00:00Z', ...over,
});

beforeEach(() => { global.fetch = jest.fn(); });
afterEach(() => { delete global.fetch; });

describe('derivePrStatus', () => {
  test('open, merged and closed', () => {
    expect(derivePrStatus({ state: 'open', merged_at: null })).toBe('open');
    expect(derivePrStatus({ state: 'closed', merged_at: '2024-01-02T00:00:00Z' })).toBe('merged');
    expect(derivePrStatus({ state: 'closed', merged_at: null })).toBe('closed');
  });
});

describe('fetchRepository', () => {
  test('maps GitHub fields to our shape', async () => {
    global.fetch.mockResolvedValue(fakeResponse({
      body: { id: 99, name: 'react', owner: { login: 'facebook' }, description: null, language: 'JavaScript', html_url: 'https://github.com/facebook/react' },
    }));
    await expect(fetchRepository('facebook', 'react')).resolves.toEqual({
      githubId: 99, owner: 'facebook', name: 'react', description: '', language: 'JavaScript', githubUrl: 'https://github.com/facebook/react',
    });
    expect(global.fetch.mock.calls[0][0]).toBe('https://api.github.com/repos/facebook/react');
  });

  test('404 becomes a 404 AppError', async () => {
    global.fetch.mockResolvedValue(fakeResponse({ status: 404 }));
    await expect(fetchRepository('no', 'such')).rejects.toMatchObject({ statusCode: 404 });
  });

  test('rate limit (403 + remaining 0) becomes 429', async () => {
    global.fetch.mockResolvedValue(fakeResponse({ status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 600) } }));
    await expect(fetchRepository('a', 'b')).rejects.toMatchObject({ statusCode: 429, message: expect.stringMatching(/rate limit/i) });
  });

  test('network failure becomes 502', async () => {
    global.fetch.mockRejectedValue(new TypeError('fetch failed'));
    await expect(fetchRepository('a', 'b')).rejects.toMatchObject({ statusCode: 502 });
  });

  test('invalid JSON becomes 502', async () => {
    global.fetch.mockResolvedValue(fakeResponse({ badJson: true }));
    await expect(fetchRepository('a', 'b')).rejects.toMatchObject({ statusCode: 502 });
  });

  test('unexpected body shape becomes 502', async () => {
    global.fetch.mockResolvedValue(fakeResponse({ body: { hello: 'world' } }));
    await expect(fetchRepository('a', 'b')).rejects.toMatchObject({ statusCode: 502 });
  });

  test('other GitHub errors become 502', async () => {
    global.fetch.mockResolvedValue(fakeResponse({ status: 500 }));
    await expect(fetchRepository('a', 'b')).rejects.toMatchObject({ statusCode: 502 });
  });
});

describe('fetchPullRequests', () => {
  const body = [
    pr({ number: 3, state: 'open' }),
    pr({ number: 2, state: 'closed', merged_at: '2024-01-03T00:00:00Z' }),
    pr({ number: 1, state: 'closed', merged_at: null, user: null }),
  ];

  test('maps status, author and pagination', async () => {
    global.fetch.mockResolvedValue(fakeResponse({ body, headers: { link: '<https://api.github.com/x?page=2>; rel="next"' } }));
    const result = await fetchPullRequests('o', 'r', { state: 'all' });
    expect(result.pulls.map((p) => p.status)).toEqual(['open', 'merged', 'closed']);
    expect(result.pulls[2].author).toBe('unknown');
    expect(result.hasNextPage).toBe(true);
  });

  test('merged filter keeps only merged PRs and asks GitHub for closed', async () => {
    global.fetch.mockResolvedValue(fakeResponse({ body }));
    const result = await fetchPullRequests('o', 'r', { state: 'merged' });
    expect(result.pulls.map((p) => p.prNumber)).toEqual([2]);
    expect(global.fetch.mock.calls[0][0]).toContain('state=closed');
  });

  test('closed filter excludes merged PRs', async () => {
    global.fetch.mockResolvedValue(fakeResponse({ body }));
    const result = await fetchPullRequests('o', 'r', { state: 'closed' });
    expect(result.pulls.map((p) => p.prNumber)).toEqual([1]);
  });

  test('empty list is fine', async () => {
    global.fetch.mockResolvedValue(fakeResponse({ body: [] }));
    await expect(fetchPullRequests('o', 'r')).resolves.toEqual({ pulls: [], page: 1, hasNextPage: false });
  });

  test('non-array response becomes 502', async () => {
    global.fetch.mockResolvedValue(fakeResponse({ body: { message: 'weird' } }));
    await expect(fetchPullRequests('o', 'r')).rejects.toMatchObject({ statusCode: 502 });
  });
});
