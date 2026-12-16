jest.mock('../models/Repository', () => ({
  findOne: jest.fn(), find: jest.fn(), create: jest.fn(), findById: jest.fn(),
  findByIdAndDelete: jest.fn(), countDocuments: jest.fn(),
}));
jest.mock('../models/Bookmark', () => ({
  deleteMany: jest.fn(), find: jest.fn(), findOne: jest.fn(), create: jest.fn(),
  findByIdAndUpdate: jest.fn(), findByIdAndDelete: jest.fn(), countDocuments: jest.fn(), aggregate: jest.fn(),
}));

const request = require('supertest');
const app = require('../app');
const Repository = require('../models/Repository');
const Bookmark = require('../models/Bookmark');
const chain = require('./helpers/chain');

const REPO_ID = '507f1f77bcf86cd799439011';
const BM_ID = '507f1f77bcf86cd799439012';
const payload = {
  repositoryId: REPO_ID, prNumber: 42, title: 'Add feature', author: 'alice',
  status: 'open', githubUrl: 'https://github.com/o/r/pull/42',
};

beforeEach(() => jest.resetAllMocks());

describe('POST /api/bookmarks', () => {
  test('creates a bookmark (201)', async () => {
    Repository.findById.mockResolvedValue({ _id: REPO_ID });
    Bookmark.findOne.mockResolvedValue(null);
    Bookmark.create.mockResolvedValue({ _id: BM_ID, ...payload, personalNote: '' });

    const res = await request(app).post('/api/bookmarks').send(payload);

    expect(res.status).toBe(201);
    expect(Bookmark.create).toHaveBeenCalledWith(expect.objectContaining({ repository: REPO_ID, prNumber: 42, personalNote: '' }));
  });

  test.each([
    ['missing title', { title: undefined }],
    ['bad status', { status: 'draft' }],
    ['bad repository id', { repositoryId: 'abc' }],
    ['prNumber 0', { prNumber: 0 }],
    ['non-GitHub URL', { githubUrl: 'https://evil.example.com/x' }],
    ['http URL', { githubUrl: 'http://github.com/o/r/pull/1' }],
    ['note too long', { personalNote: 'x'.repeat(1001) }],
  ])('rejects %s (400)', async (label, override) => {
    const res = await request(app).post('/api/bookmarks').send({ ...payload, ...override });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Bookmark.create).not.toHaveBeenCalled();
  });

  test('404 when the repository is not saved', async () => {
    Repository.findById.mockResolvedValue(null);
    const res = await request(app).post('/api/bookmarks').send(payload);
    expect(res.status).toBe(404);
  });

  test('409 when already bookmarked', async () => {
    Repository.findById.mockResolvedValue({ _id: REPO_ID });
    Bookmark.findOne.mockResolvedValue({ _id: BM_ID });
    const res = await request(app).post('/api/bookmarks').send(payload);
    expect(res.status).toBe(409);
    expect(Bookmark.create).not.toHaveBeenCalled();
  });
});

describe('GET /api/bookmarks', () => {
  test('lists bookmarks newest first with the repository populated', async () => {
    const query = chain([{ _id: BM_ID, ...payload }]);
    Bookmark.find.mockReturnValue(query);
    const res = await request(app).get('/api/bookmarks');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(query.sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(query.populate).toHaveBeenCalledWith('repository', 'owner name githubUrl');
  });

  test('applies status, repository and search filters', async () => {
    Bookmark.find.mockReturnValue(chain([]));
    await request(app).get('/api/bookmarks').query({ status: 'merged', repositoryId: REPO_ID, search: 'fix' });
    const filter = Bookmark.find.mock.calls[0][0];
    expect(filter.status).toBe('merged');
    expect(filter.repository).toBe(REPO_ID);
    expect(filter.$or).toHaveLength(3);
  });

  test('rejects an invalid status filter (400)', async () => {
    const res = await request(app).get('/api/bookmarks?status=nope');
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/bookmarks/:id', () => {
  test('updates the note', async () => {
    Bookmark.findByIdAndUpdate.mockReturnValue(chain({ _id: BM_ID, personalNote: 'Look at this' }));
    const res = await request(app).patch(`/api/bookmarks/${BM_ID}`).send({ personalNote: '  Look at this  ' });
    expect(res.status).toBe(200);
    expect(Bookmark.findByIdAndUpdate).toHaveBeenCalledWith(BM_ID, { personalNote: 'Look at this' }, { new: true, runValidators: true });
  });

  test('an empty note is allowed (deletes the note)', async () => {
    Bookmark.findByIdAndUpdate.mockReturnValue(chain({ _id: BM_ID, personalNote: '' }));
    const res = await request(app).patch(`/api/bookmarks/${BM_ID}`).send({ personalNote: '' });
    expect(res.status).toBe(200);
  });

  test('rejects a missing or too-long note (400)', async () => {
    expect((await request(app).patch(`/api/bookmarks/${BM_ID}`).send({})).status).toBe(400);
    expect((await request(app).patch(`/api/bookmarks/${BM_ID}`).send({ personalNote: 'x'.repeat(1001) })).status).toBe(400);
  });

  test('rejects a malformed id (400)', async () => {
    const res = await request(app).patch('/api/bookmarks/xyz').send({ personalNote: 'hi' });
    expect(res.status).toBe(400);
  });

  test('404 when the bookmark does not exist', async () => {
    Bookmark.findByIdAndUpdate.mockReturnValue(chain(null));
    const res = await request(app).patch(`/api/bookmarks/${BM_ID}`).send({ personalNote: 'hi' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/bookmarks/:id', () => {
  test('deletes (200)', async () => {
    Bookmark.findByIdAndDelete.mockResolvedValue({ _id: BM_ID });
    const res = await request(app).delete(`/api/bookmarks/${BM_ID}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(BM_ID);
  });

  test('404 when missing', async () => {
    Bookmark.findByIdAndDelete.mockResolvedValue(null);
    expect((await request(app).delete(`/api/bookmarks/${BM_ID}`)).status).toBe(404);
  });

  test('400 for a bad id', async () => {
    expect((await request(app).delete('/api/bookmarks/1')).status).toBe(400);
  });
});

describe('GET /api/stats', () => {
  test('returns counts with zero-filled statuses', async () => {
    Repository.countDocuments.mockResolvedValue(3);
    Bookmark.countDocuments.mockResolvedValue(5);
    Bookmark.aggregate.mockResolvedValue([{ _id: 'open', count: 2 }, { _id: 'merged', count: 3 }]);
    const res = await request(app).get('/api/stats');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ repositories: 3, bookmarks: 5, status: { open: 2, closed: 0, merged: 3 } });
  });
});
