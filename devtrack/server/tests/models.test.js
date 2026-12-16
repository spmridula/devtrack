// Schema checks that run without a database connection (validateSync only).
const Repository = require('../models/Repository');
const Bookmark = require('../models/Bookmark');

const validBookmark = () => ({
  repository: '507f1f77bcf86cd799439011', prNumber: 5, title: 'Fix bug', author: 'alice',
  status: 'open', githubUrl: 'https://github.com/o/r/pull/5',
});

describe('Repository schema', () => {
  test('requires owner, name, githubUrl and githubId', () => {
    const error = new Repository({}).validateSync();
    expect(Object.keys(error.errors).sort()).toEqual(['githubId', 'githubUrl', 'name', 'owner']);
  });

  test('accepts a valid document and defaults optional fields', () => {
    const doc = new Repository({ owner: 'o', name: 'r', githubUrl: 'https://github.com/o/r', githubId: 1 });
    expect(doc.validateSync()).toBeUndefined();
    expect(doc.description).toBe('');
    expect(doc.language).toBeNull();
  });

  test('githubId has a unique index', () => {
    expect(Repository.schema.path('githubId').options.unique).toBe(true);
  });
});

describe('Bookmark schema', () => {
  test('accepts a valid bookmark with empty default note', () => {
    const doc = new Bookmark(validBookmark());
    expect(doc.validateSync()).toBeUndefined();
    expect(doc.personalNote).toBe('');
  });

  test('rejects an unknown status', () => {
    const error = new Bookmark({ ...validBookmark(), status: 'draft' }).validateSync();
    expect(error.errors.status).toBeDefined();
  });

  test('rejects a note longer than 1000 characters', () => {
    const error = new Bookmark({ ...validBookmark(), personalNote: 'x'.repeat(1001) }).validateSync();
    expect(error.errors.personalNote).toBeDefined();
  });

  test('has a unique compound index on repository + prNumber', () => {
    const [fields, options] = Bookmark.schema.indexes().find(([f]) => f.repository === 1 && f.prNumber === 1);
    expect(fields).toEqual({ repository: 1, prNumber: 1 });
    expect(options.unique).toBe(true);
  });
});
