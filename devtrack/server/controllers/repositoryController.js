const Repository = require('../models/Repository');
const Bookmark = require('../models/Bookmark');
const githubService = require('../services/githubService');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const parseRepoInput = require('../utils/parseRepoInput');
const escapeRegex = require('../utils/escapeRegex');

// POST /api/repositories  { input: "owner/name" | GitHub URL }
exports.createRepository = asyncHandler(async (req, res) => {
  const { owner, name } = parseRepoInput(req.body.input);
  const details = await githubService.fetchRepository(owner, name);

  const existing = await Repository.findOne({ githubId: details.githubId });
  if (existing) throw new AppError(`${details.owner}/${details.name} is already in your repositories.`, 409);

  const repository = await Repository.create(details);
  res.status(201).json({ success: true, data: repository });
});

// GET /api/repositories?search=
exports.listRepositories = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { owner: rx }, { description: rx }];
  }
  const repositories = await Repository.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: repositories });
});

// DELETE /api/repositories/:id  (also removes that repository's bookmarks)
exports.deleteRepository = asyncHandler(async (req, res) => {
  const repository = await Repository.findByIdAndDelete(req.params.id);
  if (!repository) throw new AppError('Repository not found.', 404);

  await Bookmark.deleteMany({ repository: repository._id });
  res.json({ success: true, data: { id: req.params.id } });
});

// GET /api/repositories/:id/pulls?state=all|open|closed|merged&page=1
exports.getPullRequests = asyncHandler(async (req, res) => {
  const repository = await Repository.findById(req.params.id);
  if (!repository) throw new AppError('Repository not found.', 404);

  const state = req.query.state || 'all';
  const page = req.query.page || 1;
  const result = await githubService.fetchPullRequests(repository.owner, repository.name, { state, page });

  // Tell the frontend which of these PRs are already bookmarked.
  const bookmarks = await Bookmark.find({
    repository: repository._id,
    prNumber: { $in: result.pulls.map((pr) => pr.prNumber) },
  }).select('prNumber').lean();
  const bookmarkIds = new Map(bookmarks.map((b) => [b.prNumber, String(b._id)]));

  const pulls = result.pulls.map((pr) => ({ ...pr, bookmarkId: bookmarkIds.get(pr.prNumber) || null }));

  res.json({
    success: true,
    data: {
      repository: {
        _id: repository._id,
        owner: repository.owner,
        name: repository.name,
        githubUrl: repository.githubUrl,
      },
      pulls,
      page: result.page,
      hasNextPage: result.hasNextPage,
    },
  });
});
