const { body, param, query, validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

const STATUSES = ['open', 'closed', 'merged'];

// Placed after a validation chain: turns validation failures into one 400 error.
function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const message = [...new Set(errors.array().map((e) => e.msg))].join(' ');
  return next(new AppError(message, 400));
}

const idParam = [param('id').isMongoId().withMessage('Invalid id.'), handleValidation];

const addRepository = [
  body('input')
    .isString().withMessage('input is required and must be text.').bail()
    .trim().notEmpty().withMessage('input must not be empty.'),
  handleValidation,
];

const pullsQuery = [
  param('id').isMongoId().withMessage('Invalid id.'),
  query('state').optional().isIn([...STATUSES, 'all']).withMessage('state must be open, closed, merged or all.'),
  query('page').optional().isInt({ min: 1, max: 1000 }).withMessage('page must be a positive number.').toInt(),
  handleValidation,
];

const createBookmark = [
  body('repositoryId').isMongoId().withMessage('repositoryId must be a valid id.'),
  body('prNumber').isInt({ min: 1 }).withMessage('prNumber must be a positive integer.').toInt(),
  body('title').isString().withMessage('title is required.').bail().trim().notEmpty().withMessage('title is required.')
    .isLength({ max: 500 }).withMessage('title must be 500 characters or fewer.'),
  body('author').isString().withMessage('author is required.').bail().trim().notEmpty().withMessage('author is required.'),
  body('status').isIn(STATUSES).withMessage('status must be open, closed or merged.'),
  body('githubUrl').isString().bail().trim().isURL({ protocols: ['https'], require_protocol: true }).bail()
    .matches(/^https:\/\/github\.com\//).withMessage('githubUrl must be a https://github.com/ link.'),
  body('personalNote').optional().isString().withMessage('personalNote must be text.').bail().trim()
    .isLength({ max: 1000 }).withMessage('personalNote must be 1000 characters or fewer.'),
  handleValidation,
];

const updateNote = [
  param('id').isMongoId().withMessage('Invalid id.'),
  body('personalNote').isString().withMessage('personalNote must be text.').bail().trim()
    .isLength({ max: 1000 }).withMessage('personalNote must be 1000 characters or fewer.'),
  handleValidation,
];

const listBookmarksQuery = [
  query('status').optional().isIn(STATUSES).withMessage('status must be open, closed or merged.'),
  query('repositoryId').optional().isMongoId().withMessage('repositoryId must be a valid id.'),
  query('search').optional().isString().isLength({ max: 100 }).withMessage('search must be 100 characters or fewer.'),
  handleValidation,
];

module.exports = { idParam, addRepository, pullsQuery, createBookmark, updateNote, listBookmarksQuery };
