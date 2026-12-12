const router = require('express').Router();
const c = require('../controllers/couponController');
const { protectStaff, optionalAuth } = require('../middleware/authMiddleware');

router.post('/validate', optionalAuth, c.validateCoupon);
router.get('/public', c.getPublicCoupons);

router.use(protectStaff);
router.route('/').post(c.createCoupon).get(c.getCoupons);
router.route('/:id').get(c.getCoupon).put(c.updateCoupon).delete(c.deleteCoupon);

module.exports = router;
