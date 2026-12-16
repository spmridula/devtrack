const router = require('express').Router();
const controller = require('../controllers/bookmarkController');
const v = require('../middleware/validators');

router.post('/', v.createBookmark, controller.createBookmark);
router.get('/', v.listBookmarksQuery, controller.listBookmarks);
router.patch('/:id', v.updateNote, controller.updateNote);
router.delete('/:id', v.idParam, controller.deleteBookmark);

module.exports = router;
