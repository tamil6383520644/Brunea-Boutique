const router = require('express').Router();
const c = require('../controllers/wishlistController');
const { protectCustomer, protectStaff } = require('../middleware/authMiddleware');

// Staff read-only list; must stay above the customer-only routes.
router.get('/admin', protectStaff, c.adminList);

router.use(protectCustomer);
router.route('/').post(c.addToWishlist).get(c.getWishlist);
router.delete('/:itemId', c.removeFromWishlist);

module.exports = router;
