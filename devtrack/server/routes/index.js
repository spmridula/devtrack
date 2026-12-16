const router = require('express').Router();
const { getStats } = require('../controllers/statsController');

router.get('/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));
router.get('/stats', getStats);
router.use('/repositories', require('./repositoryRoutes'));
router.use('/bookmarks', require('./bookmarkRoutes'));

module.exports = router;
