const Repository = require('../models/Repository');
const Bookmark = require('../models/Bookmark');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/stats  - numbers for the dashboard
exports.getStats = asyncHandler(async (req, res) => {
  const [repositories, bookmarks, grouped] = await Promise.all([
    Repository.countDocuments(),
    Bookmark.countDocuments(),
    Bookmark.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  const status = { open: 0, closed: 0, merged: 0 };
  grouped.forEach((group) => {
    if (group._id in status) status[group._id] = group.count;
  });

  res.json({ success: true, data: { repositories, bookmarks, status } });
});
