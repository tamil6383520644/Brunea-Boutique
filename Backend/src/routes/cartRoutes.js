const router = require('express').Router();
const c = require('../controllers/cartController');
const { protectCustomer, protectStaff } = require('../middleware/authMiddleware');

// Staff read-only list; must stay above the customer-only routes.
router.get('/admin', protectStaff, c.adminList);

router.use(protectCustomer);
router.route('/').get(c.getCart).post(c.addToCart);
router.post('/apply-coupon', c.applyCoupon);
router.delete('/remove-coupon', c.removeCoupon); // must stay above /:itemId
router.route('/:itemId').put(c.updateCartItem).delete(c.removeCartItem);

module.exports = router;
