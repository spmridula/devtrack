const AppError = require('./AppError');

const OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const NAME_RE = /^[A-Za-z0-9._-]{1,100}$/;
const HELP = 'Enter a repository as "owner/name" or a GitHub URL, e.g. facebook/react.';

/**
 * Turns "facebook/react", "https://github.com/facebook/react",
 * "github.com/facebook/react.git" etc. into { owner, name }.
 * Throws a 400 AppError for anything that cannot be a valid repository.
 */
function parseRepoInput(input) {
  if (typeof input !== 'string' || !input.trim()) throw new AppError(HELP, 400);

  let value = input.trim().split(/[?#]/)[0];
  const isUrl = /^(https?:\/\/)?(www\.)?github\.com\//i.test(value);
  value = value.replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '');

  const parts = value.split('/').filter(Boolean);
  if (parts.length < 2 || (!isUrl && parts.length !== 2)) throw new AppError(HELP, 400);

  const owner = parts[0];
  const name = parts[1].replace(/\.git$/i, '');

  if (!OWNER_RE.test(owner) || !NAME_RE.test(name) || name === '.' || name === '..') {
    throw new AppError(HELP, 400);
  }
  return { owner, name };
}

module.exports = parseRepoInput;
