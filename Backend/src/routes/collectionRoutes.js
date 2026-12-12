const router = require('express').Router();
const c = require('../controllers/collectionController');
const { protectStaff, optionalAuth } = require('../middleware/authMiddleware');

router.route('/').get(optionalAuth, c.getCollections).post(protectStaff, c.createCollection);
router
  .route('/:id')
  .get(optionalAuth, c.getCollection)
  .put(protectStaff, c.updateCollection)
  .delete(protectStaff, c.deleteCollection);

module.exports = router;
