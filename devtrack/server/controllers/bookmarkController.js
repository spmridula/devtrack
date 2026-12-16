const Repository = require('../models/Repository');
const Bookmark = require('../models/Bookmark');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');

const REPO_FIELDS = 'owner name githubUrl';

// POST /api/bookmarks
exports.createBookmark = asyncHandler(async (req, res) => {
  const { repositoryId, prNumber, title, author, status, githubUrl, personalNote } = req.body;

  const repository = await Repository.findById(repositoryId);
  if (!repository) throw new AppError('Repository not found. Save the repository first.', 404);

  const existing = await Bookmark.findOne({ repository: repositoryId, prNumber });
  if (existing) throw new AppError('This pull request is already bookmarked.', 409);

  const bookmark = await Bookmark.create({
    repository: repositoryId,
    prNumber,
    title,
    author,
    status,
    githubUrl,
    personalNote: personalNote || '',
  });
  res.status(201).json({ success: true, data: bookmark });
});

// GET /api/bookmarks?status=&repositoryId=&search=
exports.listBookmarks = asyncHandler(async (req, res) => {
  const { status, repositoryId, search } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (repositoryId) filter.repository = repositoryId;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: rx }, { author: rx }, { personalNote: rx }];
  }

  const bookmarks = await Bookmark.find(filter)
    .sort({ createdAt: -1 })
    .populate('repository', REPO_FIELDS)
    .lean();
  res.json({ success: true, data: bookmarks });
});

// PATCH /api/bookmarks/:id  { personalNote }   (an empty string deletes the note)
exports.updateNote = asyncHandler(async (req, res) => {
  const bookmark = await Bookmark.findByIdAndUpdate(
    req.params.id,
    { personalNote: req.body.personalNote },
    { new: true, runValidators: true }
  ).populate('repository', REPO_FIELDS);
  if (!bookmark) throw new AppError('Bookmark not found.', 404);

  res.json({ success: true, data: bookmark });
});

// DELETE /api/bookmarks/:id
exports.deleteBookmark = asyncHandler(async (req, res) => {
  const bookmark = await Bookmark.findByIdAndDelete(req.params.id);
  if (!bookmark) throw new AppError('Bookmark not found.', 404);

  res.json({ success: true, data: { id: req.params.id } });
});
