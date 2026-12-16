const router = require('express').Router();
const controller = require('../controllers/repositoryController');
const v = require('../middleware/validators');

router.post('/', v.addRepository, controller.createRepository);
router.get('/', controller.listRepositories);
router.delete('/:id', v.idParam, controller.deleteRepository);
router.get('/:id/pulls', v.pullsQuery, controller.getPullRequests);

module.exports = router;
