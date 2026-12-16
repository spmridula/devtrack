const mongoose = require('mongoose');

const repositorySchema = new mongoose.Schema(
  {
    owner: { type: String, required: [true, 'owner is required'], trim: true },
    name: { type: String, required: [true, 'name is required'], trim: true },
    description: { type: String, default: '', trim: true },
    language: { type: String, default: null },
    githubUrl: { type: String, required: [true, 'githubUrl is required'] },
    // GitHub's numeric id survives renames, so it is the duplicate-prevention key.
    githubId: { type: Number, required: [true, 'githubId is required'], unique: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('Repository', repositorySchema);
