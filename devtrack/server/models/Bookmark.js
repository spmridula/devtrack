const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema(
  {
    // Reference to the saved repository instead of copying owner/name.
    repository: { type: mongoose.Schema.Types.ObjectId, ref: 'Repository', required: [true, 'repository is required'] },
    prNumber: { type: Number, required: [true, 'prNumber is required'], min: [1, 'prNumber must be at least 1'] },
    title: { type: String, required: [true, 'title is required'], trim: true, maxlength: [500, 'title is too long'] },
    author: { type: String, required: [true, 'author is required'], trim: true },
    status: { type: String, required: [true, 'status is required'], enum: { values: ['open', 'closed', 'merged'], message: 'status must be open, closed or merged' } },
    githubUrl: { type: String, required: [true, 'githubUrl is required'] },
    personalNote: { type: String, default: '', trim: true, maxlength: [1000, 'personalNote must be 1000 characters or fewer'] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// The same PR in the same repository can only be bookmarked once.
// This also makes lookups by repository fast (repository is the index prefix).
bookmarkSchema.index({ repository: 1, prNumber: 1 }, { unique: true });

module.exports = mongoose.model('Bookmark', bookmarkSchema);
