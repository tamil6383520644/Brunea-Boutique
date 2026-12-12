const router = require('express').Router();
const c = require('../controllers/categoryController');
const { protectStaff, optionalAuth } = require('../middleware/authMiddleware');

router.route('/').get(optionalAuth, c.getCategories).post(protectStaff, c.createCategory);
router
  .route('/:id')
  .get(optionalAuth, c.getCategory)
  .put(protectStaff, c.updateCategory)
  .delete(protectStaff, c.deleteCategory);

module.exports = router;
