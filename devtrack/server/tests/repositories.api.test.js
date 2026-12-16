// API tests for repository endpoints. MongoDB models and the GitHub service are
// mocked, so these test routing, validation, status codes and controller logic.
jest.mock('../models/Repository', () => ({
  findOne: jest.fn(), find: jest.fn(), create: jest.fn(), findById: jest.fn(),
  findByIdAndDelete: jest.fn(), countDocuments: jest.fn(),
}));
jest.mock('../models/Bookmark', () => ({
  deleteMany: jest.fn(), find: jest.fn(), findOne: jest.fn(), create: jest.fn(),
  findByIdAndUpdate: jest.fn(), findByIdAndDelete: jest.fn(), countDocuments: jest.fn(), aggregate: jest.fn(),
}));
jest.mock('../services/githubService');

const request = require('supertest');
const app = require('../app');
const Repository = require('../models/Repository');
const Bookmark = require('../models/Bookmark');
const github = require('../services/githubService');
const AppError = require('../utils/AppError');
const chain = require('./helpers/chain');

const ID = '507f1f77bcf86cd799439011';
const details = { githubId: 10270250, owner: 'facebook', name: 'react', description: 'UI lib', language: 'JavaScript', githubUrl: 'https://github.com/facebook/react' };

beforeEach(() => jest.resetAllMocks());

describe('GET /api/health', () => {
  test('returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { status: 'ok' } });
  });
});

describe('GET /', () => {
  test('returns API metadata', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.data.health).toBe('/api/health');
  });
});

describe('unknown routes and bad JSON', () => {
  test('unknown route returns JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('malformed JSON body returns 400', async () => {
    const res = await request(app).post('/api/repositories').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/json/i);
  });
});

describe('POST /api/repositories', () => {
  test('adds a repository (201)', async () => {
    github.fetchRepository.mockResolvedValue(details);
    Repository.findOne.mockResolvedValue(null);
    Repository.create.mockResolvedValue({ _id: ID, ...details });

    const res = await request(app).post('/api/repositories').send({ input: 'https://github.com/facebook/react' });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('react');
    expect(github.fetchRepository).toHaveBeenCalledWith('facebook', 'react');
    expect(Repository.create).toHaveBeenCalledWith(details);
  });

  test('rejects missing input (400)', async () => {
    const res = await request(app).post('/api/repositories').send({});
    expect(res.status).toBe(400);
    expect(github.fetchRepository).not.toHaveBeenCalled();
  });

  test('rejects an invalid repository string without calling GitHub (400)', async () => {
    const res = await request(app).post('/api/repositories').send({ input: 'not a repo' });
    expect(res.status).toBe(400);
    expect(github.fetchRepository).not.toHaveBeenCalled();
  });

  test('rejects duplicates (409)', async () => {
    github.fetchRepository.mockResolvedValue(details);
    Repository.findOne.mockResolvedValue({ _id: ID });
    const res = await request(app).post('/api/repositories').send({ input: 'facebook/react' });
    expect(res.status).toBe(409);
    expect(Repository.create).not.toHaveBeenCalled();
  });

  test('maps a Mongo duplicate-key race to 409', async () => {
    github.fetchRepository.mockResolvedValue(details);
    Repository.findOne.mockResolvedValue(null);
    Repository.create.mockRejectedValue(Object.assign(new Error('E11000'), { code: 11000 }));
    const res = await request(app).post('/api/repositories').send({ input: 'facebook/react' });
    expect(res.status).toBe(409);
  });

  test.each([[404, 'not found'], [429, 'rate limit'], [502, 'unreachable']])('passes GitHub error %i through', async (code, msg) => {
    github.fetchRepository.mockRejectedValue(new AppError(msg, code));
    const res = await request(app).post('/api/repositories').send({ input: 'a/b' });
    expect(res.status).toBe(code);
    expect(res.body).toEqual({ success: false, message: msg });
  });
});

describe('GET /api/repositories', () => {
  test('lists repositories', async () => {
    Repository.find.mockReturnValue(chain([{ _id: ID, ...details }]));
    const res = await request(app).get('/api/repositories');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(Repository.find).toHaveBeenCalledWith({});
  });

  test('builds a case-insensitive, escaped search filter', async () => {
    Repository.find.mockReturnValue(chain([]));
    await request(app).get('/api/repositories').query({ search: 'a.b(' });
    const filter = Repository.find.mock.calls[0][0];
    expect(filter.$or).toHaveLength(3);
    expect(filter.$or[0].name.source).toBe('a\\.b\\(');
    expect(filter.$or[0].name.flags).toBe('i');
  });
});

describe('DELETE /api/repositories/:id', () => {
  test('rejects a malformed id (400)', async () => {
    const res = await request(app).delete('/api/repositories/123');
    expect(res.status).toBe(400);
  });

  test('404 when missing', async () => {
    Repository.findByIdAndDelete.mockResolvedValue(null);
    const res = await request(app).delete(`/api/repositories/${ID}`);
    expect(res.status).toBe(404);
    expect(Bookmark.deleteMany).not.toHaveBeenCalled();
  });

  test('deletes the repository and its bookmarks', async () => {
    Repository.findByIdAndDelete.mockResolvedValue({ _id: ID });
    Bookmark.deleteMany.mockResolvedValue({ deletedCount: 2 });
    const res = await request(app).delete(`/api/repositories/${ID}`);
    expect(res.status).toBe(200);
    expect(Bookmark.deleteMany).toHaveBeenCalledWith({ repository: ID });
  });
});

describe('GET /api/repositories/:id/pulls', () => {
  const pulls = [
    { prNumber: 2, title: 'B', author: 'bob', status: 'merged', githubUrl: 'https://github.com/facebook/react/pull/2', createdAt: '2024-01-02T00:00:00Z' },
    { prNumber: 1, title: 'A', author: 'amy', status: 'open', githubUrl: 'https://github.com/facebook/react/pull/1', createdAt: '2024-01-01T00:00:00Z' },
  ];

  test('404 when the repository is not saved', async () => {
    Repository.findById.mockResolvedValue(null);
    const res = await request(app).get(`/api/repositories/${ID}/pulls`);
    expect(res.status).toBe(404);
  });

  test('rejects an invalid state (400)', async () => {
    const res = await request(app).get(`/api/repositories/${ID}/pulls?state=weird`);
    expect(res.status).toBe(400);
  });

  test('returns PRs and marks the bookmarked ones', async () => {
    Repository.findById.mockResolvedValue({ _id: ID, owner: 'facebook', name: 'react', githubUrl: details.githubUrl });
    github.fetchPullRequests.mockResolvedValue({ pulls, page: 1, hasNextPage: true });
    Bookmark.find.mockReturnValue(chain([{ _id: 'b1', prNumber: 1 }]));

    const res = await request(app).get(`/api/repositories/${ID}/pulls?state=merged&page=1`);

    expect(res.status).toBe(200);
    expect(github.fetchPullRequests).toHaveBeenCalledWith('facebook', 'react', { state: 'merged', page: 1 });
    expect(res.body.data.pulls.find((p) => p.prNumber === 1).bookmarkId).toBe('b1');
    expect(res.body.data.pulls.find((p) => p.prNumber === 2).bookmarkId).toBeNull();
    expect(res.body.data.hasNextPage).toBe(true);
  });

  test('an empty pull request list is a normal 200', async () => {
    Repository.findById.mockResolvedValue({ _id: ID, owner: 'o', name: 'r', githubUrl: 'https://github.com/o/r' });
    github.fetchPullRequests.mockResolvedValue({ pulls: [], page: 1, hasNextPage: false });
    Bookmark.find.mockReturnValue(chain([]));
    const res = await request(app).get(`/api/repositories/${ID}/pulls`);
    expect(res.status).toBe(200);
    expect(res.body.data.pulls).toEqual([]);
  });

  test('GitHub rate limit surfaces as 429', async () => {
    Repository.findById.mockResolvedValue({ _id: ID, owner: 'o', name: 'r' });
    github.fetchPullRequests.mockRejectedValue(new AppError('GitHub API rate limit reached.', 429));
    const res = await request(app).get(`/api/repositories/${ID}/pulls`);
    expect(res.status).toBe(429);
  });
});
