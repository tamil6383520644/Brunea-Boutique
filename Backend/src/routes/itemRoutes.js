const router = require('express').Router();
const c = require('../controllers/itemController');
const { protectStaff, optionalAuth } = require('../middleware/authMiddleware');

router.route('/').get(optionalAuth, c.getItems).post(protectStaff, c.createItem);
router.get('/filters', c.getFilterOptions); // must stay above /:id
router
  .route('/:id')
  .get(optionalAuth, c.getItem)
  .put(protectStaff, c.updateItem)
  .delete(protectStaff, c.deleteItem);

router.post('/:id/variants', protectStaff, c.addVariant);
router.put('/:id/variants/:color', protectStaff, c.updateVariant);
router.put('/:id/stock', protectStaff, c.updateStock);

module.exports = router;
