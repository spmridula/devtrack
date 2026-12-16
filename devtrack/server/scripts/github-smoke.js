// Quick manual check of the GitHub integration (no MongoDB needed).
// Run:  npm run smoke:github   (optionally: npm run smoke:github -- owner/name)
const { fetchRepository, fetchPullRequests } = require('../services/githubService');
const parseRepoInput = require('../utils/parseRepoInput');

(async () => {
  try {
    const { owner, name } = parseRepoInput(process.argv[2] || 'octocat/Hello-World');
    const repo = await fetchRepository(owner, name);
    console.log('Repository:', repo);
    for (const state of ['all', 'open', 'merged']) {
      const result = await fetchPullRequests(owner, name, { state, perPage: 5 });
      console.log(`PRs (${state}): ${result.pulls.length} on page 1, hasNextPage=${result.hasNextPage}`);
      if (result.pulls[0]) console.log('  first:', result.pulls[0]);
    }
  } catch (err) {
    console.error(`FAILED (${err.statusCode || '-'}): ${err.message}`);
    process.exit(1);
  }
})();
